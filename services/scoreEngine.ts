/**
 * Score de Rigueur Mécanique — fonctions pures, sans I/O.
 *
 * Deux lectures de la même histoire :
 * - globalScore : de la mise en circulation (ou de l'achat si elle est inconnue) à aujourd'hui ;
 * - currentOwnerScore : depuis la date et le km d'achat, interventions `ownerScope = current` seulement.
 *
 * Pondération nominale (100) :
 * - échéances 45, preuves 30, continuité 15, préventif / légal 10.
 * Un pilier sans matière est exclu, et le reste est ramené sur 100.
 * Le détail de chaque pilier reste disponible pour l'export PDF.
 *
 * Hypothèses V1, à calibrer avec le métier (ce ne sont pas des valeurs réglementaires) :
 * - l'usage et la sévérité raccourcissent l'intervalle nominal, plancher ×0,50 ;
 * - un entretien anticipé (même au-delà de -10 %) vaut 100 % : seule le retard est pénalisé ;
 * - un cycle échu sans intervention vaut 0 (manquant), distinct d'un retard majeur (30 %) ;
 * - un trou de continuité = plus de 24 mois ou plus de 30 000 km entre deux points,
 *   y compris entre l'achat / la mise en service et la première pièce, puis jusqu'à la date d'évaluation.
 */

import { isUsageAllowed } from '@/constants/market';
import type {
  Criticality,
  EvidenceLevel,
  Grade,
  Intervention,
  LegalDocumentKind,
  LegalRecord,
  Market,
  PillarScore,
  RigourScore,
  ScheduleItem,
  ScoreInput,
  ScoreView,
  SeverityModifier,
  UsageCondition,
  Vehicle,
} from '@/types/carnet';

export const EVIDENCE_WEIGHT: Record<EvidenceLevel, number> = {
  dealer_invoice: 1,
  independent_invoice: 0.9,
  diy_documented: 0.85,
  diy_parts: 0.75,
  declarative: 0.2,
};

export const PILLAR_WEIGHTS = {
  deadlines: 45,
  evidence: 30,
  continuity: 15,
  preventive: 10,
} as const;

const CRITICALITY_WEIGHT: Record<Criticality, number> = { A: 2, B: 2, C: 1 };

/** Part de l'intervalle en moins. 0,85 = échéance 15 % plus rapprochée. */
const USAGE_INTERVAL_FACTOR: Record<UsageCondition, number> = {
  standard: 1,
  urbain: 0.85,
  sportif: 0.75,
  hiver_rigoureux: 0.8,
};

const SEVERITY_INTERVAL_FACTOR: Record<SeverityModifier, number> = {
  trajets_courts_froid: 0.8,
  circuit_montagne: 0.75,
  routes_salees: 0.85,
};

const MIN_INTERVAL_FACTOR = 0.5;
const ON_TIME_MAX_RATIO = 0.1;
const MINOR_DELAY_MAX_RATIO = 0.25;
const CONTINUITY_GAP_MONTHS = 24;
const CONTINUITY_GAP_KM = 30_000;
const CT_FIRST_DUE_YEARS = 4;
const CT_VALIDITY_MONTHS = 24;
const INSPECTION_VALIDITY_MONTHS = 12;
const MAX_CYCLES = 80;

interface Window {
  startOn: string;
  startKm: number;
  endOn: string;
  endKm: number;
}

interface Cursor {
  date: string;
  km: number;
}

interface ScheduleCycleScore {
  criticality: Criticality;
  isPreventive: boolean;
  ratio: number | null;
  cycles: number;
}

export class ScoreInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScoreInputError';
  }
}

export function intervalFactor(usage: UsageCondition, modifiers: readonly SeverityModifier[]): number {
  const severity = modifiers.reduce((product, modifier) => product * SEVERITY_INTERVAL_FACTOR[modifier], 1);
  return Math.max(MIN_INTERVAL_FACTOR, USAGE_INTERVAL_FACTOR[usage] * severity);
}

/** 100 % jusqu'à +10 %, 70 % jusqu'à +25 %, 30 % au-delà. Un ratio négatif (anticipation) reste à 100 %. */
export function complianceForLateness(ratio: number): number {
  if (ratio <= ON_TIME_MAX_RATIO) return 1;
  if (ratio <= MINOR_DELAY_MAX_RATIO) return 0.7;
  return 0.3;
}

export function gradeFor(score: number | null): Grade | 'N/A' {
  if (score == null) return 'N/A';
  if (score >= 90) return 'A+';
  if (score >= 75) return 'A';
  if (score >= 60) return 'B';
  return 'C';
}

export function computeRigourScores(input: ScoreInput): RigourScore {
  const { vehicle, asOf } = input;
  assertVehicle(vehicle, asOf);

  const factor = intervalFactor(vehicle.usageCondition, vehicle.severityModifiers);
  const globalWindow: Window = {
    startOn: vehicle.inServiceOn ?? vehicle.purchasedOn,
    startKm: vehicle.inServiceOdometerKm ?? 0,
    endOn: asOf,
    endKm: vehicle.currentOdometerKm,
  };
  const ownerWindow: Window = {
    startOn: vehicle.purchasedOn,
    startKm: vehicle.purchaseOdometerKm,
    endOn: asOf,
    endKm: vehicle.currentOdometerKm,
  };

  const global = scoreWindow(input, globalWindow, factor, 'global');
  const currentOwner = scoreWindow(input, ownerWindow, factor, 'current');

  return {
    globalScore: global.score,
    globalGrade: global.grade,
    currentOwnerScore: currentOwner.score,
    currentOwnerGrade: currentOwner.grade,
    global,
    currentOwner,
  };
}

function assertVehicle(vehicle: Vehicle, asOf: string): void {
  parseIsoDate(asOf);
  parseIsoDate(vehicle.purchasedOn);
  if (vehicle.inServiceOn) parseIsoDate(vehicle.inServiceOn);
  if (!isUsageAllowed(vehicle.market, vehicle.usageCondition)) {
    throw new ScoreInputError(
      `Condition « ${vehicle.usageCondition} » incompatible avec le marché ${vehicle.market}.`,
    );
  }
  if (vehicle.currentOdometerKm < vehicle.purchaseOdometerKm) {
    throw new ScoreInputError('Le kilométrage actuel est inférieur au kilométrage d’achat.');
  }
  if (vehicle.purchasedOn > asOf) {
    throw new ScoreInputError('La date d’achat est postérieure à la date d’évaluation.');
  }
  if (vehicle.inServiceOn && vehicle.inServiceOn > vehicle.purchasedOn) {
    throw new ScoreInputError('La mise en circulation est postérieure à la date d’achat.');
  }
}

function scoreWindow(
  input: ScoreInput,
  window: Window,
  factor: number,
  scope: 'global' | 'current',
): ScoreView {
  const interventions = input.interventions.filter((item) => {
    if (item.vehicleId !== input.vehicle.id) return false;
    if (scope === 'current' && item.ownerScope !== 'current') return false;
    return item.performedOn >= window.startOn && item.performedOn <= window.endOn;
  });
  const schedules = input.schedules.filter((item) => item.vehicleId === input.vehicle.id);
  const cycleScores = schedules.map((schedule) => scoreSchedule(schedule, interventions, window, factor));

  const deadlines = deadlinePillar(cycleScores);
  const evidence = evidencePillar(interventions, deadlines.ratio);
  const continuity = continuityPillar(interventions, window);
  const preventive = preventivePillar(input, cycleScores, window.endOn);

  return assemble([deadlines, evidence, continuity, preventive]);
}

function scoreSchedule(
  schedule: ScheduleItem,
  interventions: readonly Intervention[],
  window: Window,
  factor: number,
): ScheduleCycleScore {
  const effKm = schedule.intervalKm != null ? schedule.intervalKm * factor : undefined;
  const effMonths = schedule.intervalMonths != null ? schedule.intervalMonths * factor : undefined;
  if ((effKm == null || effKm <= 0) && (effMonths == null || effMonths <= 0)) {
    return { criticality: schedule.criticality, isPreventive: schedule.isPreventive, ratio: null, cycles: 0 };
  }

  const linked = interventions
    .filter((item) => item.scheduleId === schedule.id)
    .slice()
    .sort(compareInterventions);

  let cursor = anchor(schedule, linked, window);
  const ratios: number[] = [];

  for (let index = 0; index < MAX_CYCLES; index += 1) {
    const due = nextDue(cursor, effKm, effMonths);
    const status = dueStatus(due, window, effKm != null, effMonths != null);
    if (status === 'after') break;

    const origin = status === 'before' ? { date: window.startOn, km: window.startKm } : due;
    const closing = linked.find((item) => isAfterCursor(item, cursor));
    const closingInWindow = closing != null && closing.performedOn <= window.endOn;

    if (!closingInWindow || closing == null) {
      const openRatio = deviationRatio({ date: window.endOn, km: window.endKm }, origin, effKm, effMonths);
      if (openRatio <= ON_TIME_MAX_RATIO) break;
      if (!pushMissed(ratios, cursor, origin, (next) => { cursor = next; })) break;
      continue;
    }

    const ratio = deviationRatio(
      { date: closing.performedOn, km: closing.odometerKm },
      origin,
      effKm,
      effMonths,
    );
    // Plus d'un intervalle complet de retard : le cycle est manquant,
    // l'intervention reste disponible pour le cycle suivant.
    if (ratio > 1) {
      if (!pushMissed(ratios, cursor, origin, (next) => { cursor = next; })) break;
      continue;
    }

    ratios.push(complianceForLateness(ratio));
    const nextCursor = { date: closing.performedOn, km: closing.odometerKm };
    if (nextCursor.date === cursor.date && nextCursor.km === cursor.km) break;
    cursor = nextCursor;
  }

  if (ratios.length === 0) {
    return { criticality: schedule.criticality, isPreventive: schedule.isPreventive, ratio: null, cycles: 0 };
  }
  const ratio = ratios.reduce((sum, value) => sum + value, 0) / ratios.length;
  return { criticality: schedule.criticality, isPreventive: schedule.isPreventive, ratio, cycles: ratios.length };
}

function anchor(schedule: ScheduleItem, linked: readonly Intervention[], window: Window): Cursor {
  const prior = [...linked].reverse().find((item) => item.performedOn < window.startOn);
  if (prior) return { date: prior.performedOn, km: prior.odometerKm };
  if (schedule.baselineOn || schedule.baselineOdometerKm != null) {
    return {
      date: schedule.baselineOn ?? window.startOn,
      km: schedule.baselineOdometerKm ?? window.startKm,
    };
  }
  return { date: window.startOn, km: window.startKm };
}

function nextDue(cursor: Cursor, effKm?: number, effMonths?: number): Cursor {
  return {
    date: effMonths != null && effMonths > 0 ? addMonths(cursor.date, effMonths) : cursor.date,
    km: effKm != null && effKm > 0 ? cursor.km + effKm : cursor.km,
  };
}

function pushMissed(
  ratios: number[],
  cursor: Cursor,
  origin: Cursor,
  assign: (cursor: Cursor) => void,
): boolean {
  // Le curseur avance jusqu'au point dû manqué. Le tour suivant calcule l'échéance d'après.
  if (origin.date === cursor.date && origin.km === cursor.km) return false;
  ratios.push(0);
  assign(origin);
  return true;
}

function dueStatus(
  due: Cursor,
  window: Window,
  hasKm: boolean,
  hasMonths: boolean,
): 'before' | 'inside' | 'after' {
  const dims: Array<'before' | 'inside' | 'after'> = [];
  if (hasMonths) {
    dims.push(due.date < window.startOn ? 'before' : due.date > window.endOn ? 'after' : 'inside');
  }
  if (hasKm) {
    dims.push(due.km < window.startKm ? 'before' : due.km > window.endKm ? 'after' : 'inside');
  }
  if (dims.length === 0 || dims.every((dim) => dim === 'after')) return 'after';
  if (dims.every((dim) => dim === 'before')) return 'before';
  return 'inside';
}

/**
 * Écart signé par rapport au point dû, en fraction d'intervalle.
 * Le critère le plus sévère (km ou mois) l'emporte.
 */
function deviationRatio(actual: Cursor, origin: Cursor, effKm?: number, effMonths?: number): number {
  const ratios: number[] = [];
  if (effMonths != null && effMonths > 0) {
    ratios.push(monthsBetween(origin.date, actual.date) / effMonths);
  }
  if (effKm != null && effKm > 0) {
    ratios.push((actual.km - origin.km) / effKm);
  }
  if (ratios.length === 0) return 0;
  return Math.max(...ratios);
}

function deadlinePillar(cycles: readonly ScheduleCycleScore[]): PillarScore {
  let weighted = 0;
  let weight = 0;
  let scored = 0;
  for (const cycle of cycles) {
    if (cycle.ratio == null) continue;
    const criticalityWeight = CRITICALITY_WEIGHT[cycle.criticality];
    weighted += cycle.ratio * criticalityWeight;
    weight += criticalityWeight;
    scored += cycle.cycles;
  }
  if (weight === 0) {
    return pillar('deadlines', 'Respect des échéances', PILLAR_WEIGHTS.deadlines, null, 'Aucune échéance échue sur la fenêtre.');
  }
  const ratio = weighted / weight;
  return pillar(
    'deadlines',
    'Respect des échéances',
    PILLAR_WEIGHTS.deadlines,
    ratio,
    `${scored} cycle${scored > 1 ? 's' : ''} échu${scored > 1 ? 's' : ''}, catégories A et B pondérées ×2.`,
  );
}

function evidencePillar(interventions: readonly Intervention[], deadlineRatio: number | null): PillarScore {
  if (interventions.length === 0) {
    if (deadlineRatio == null) {
      return pillar('evidence', 'Qualité des preuves', PILLAR_WEIGHTS.evidence, null, 'Aucune intervention attendue pour l’instant.');
    }
    return pillar('evidence', 'Qualité des preuves', PILLAR_WEIGHTS.evidence, 0, 'Échéances échues sans aucune pièce justificative.');
  }
  const ratio = interventions.reduce((sum, item) => sum + EVIDENCE_WEIGHT[item.evidenceLevel], 0) / interventions.length;
  return pillar(
    'evidence',
    'Qualité des preuves',
    PILLAR_WEIGHTS.evidence,
    ratio,
    `Moyenne de ${interventions.length} intervention${interventions.length > 1 ? 's' : ''}.`,
  );
}

function continuityPillar(interventions: readonly Intervention[], window: Window): PillarScore {
  const monthSpan = monthsBetween(window.startOn, window.endOn);
  const kmSpan = window.endKm - window.startKm;
  const longEnough = monthSpan > CONTINUITY_GAP_MONTHS || kmSpan > CONTINUITY_GAP_KM || interventions.length >= 2;
  if (!longEnough) {
    return pillar('continuity', 'Régularité', PILLAR_WEIGHTS.continuity, null, 'Fenêtre trop courte pour juger la continuité.');
  }

  const points: Cursor[] = [
    { date: window.startOn, km: window.startKm },
    ...interventions.slice().sort(compareInterventions).map((item) => ({ date: item.performedOn, km: item.odometerKm })),
    { date: window.endOn, km: window.endKm },
  ];
  let holes = 0;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (!previous || !current || current.date < previous.date) continue;
    const monthGap = monthsBetween(previous.date, current.date);
    const kmGap = current.km - previous.km;
    if (monthGap > CONTINUITY_GAP_MONTHS || kmGap > CONTINUITY_GAP_KM) holes += 1;
  }
  const ratio = 0.5 ** holes;
  const detail = holes === 0
    ? 'Aucun trou supérieur à 24 mois ou 30 000 km.'
    : `${holes} trou${holes > 1 ? 's' : ''} supérieur${holes > 1 ? 's' : ''} à 24 mois ou 30 000 km.`;
  return pillar('continuity', 'Régularité', PILLAR_WEIGHTS.continuity, ratio, detail);
}

function preventivePillar(
  input: ScoreInput,
  cycles: readonly ScheduleCycleScore[],
  asOf: string,
): PillarScore {
  const legalRatio = legalCompliance(input.vehicle, input.legalRecords, asOf);
  const preventiveCycles = cycles.filter((cycle) => cycle.isPreventive && cycle.ratio != null);
  const preventiveRatio = preventiveCycles.length === 0
    ? null
    : preventiveCycles.reduce((sum, cycle) => sum + (cycle.ratio ?? 0), 0) / preventiveCycles.length;

  if (legalRatio == null && preventiveRatio == null) {
    return pillar('preventive', 'Préventif / conformité', PILLAR_WEIGHTS.preventive, null, 'Aucun contrôle légal ni échéance préventive applicable.');
  }
  const ratio = averageDefined(legalRatio, preventiveRatio);
  const parts = [
    legalRatio == null ? null : `légal ${Math.round(legalRatio * 100)} %`,
    preventiveRatio == null ? null : `préventif ${Math.round(preventiveRatio * 100)} %`,
  ].filter((part): part is string => part != null);
  return pillar('preventive', 'Préventif / conformité', PILLAR_WEIGHTS.preventive, ratio, parts.join(' · '));
}

function legalCompliance(vehicle: Vehicle, records: readonly LegalRecord[], asOf: string): number | null {
  const required = requiredLegalKinds(vehicle, asOf);
  if (required.length === 0) return null;
  const owned = records.filter((record) => record.vehicleId === vehicle.id);
  const scores = required.map((kind) => bestLegalScore(kind, owned, asOf));
  return scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

function requiredLegalKinds(vehicle: Vehicle, asOf: string): LegalDocumentKind[] {
  if (vehicle.market === 'QC_CA') return ['carfax', 'inspection'];
  const kinds: LegalDocumentKind[] = ['critair', 'histovec'];
  if (vehicleAgeYears(vehicle, asOf) >= CT_FIRST_DUE_YEARS) kinds.unshift('ct');
  return kinds;
}

function bestLegalScore(kind: LegalDocumentKind, records: readonly LegalRecord[], asOf: string): number {
  const matching = records.filter((record) => record.kind === kind && isLegalRecordValid(kind, record, asOf));
  if (matching.length === 0) return 0;
  return Math.max(...matching.map((record) => EVIDENCE_WEIGHT[record.evidenceLevel]));
}

function isLegalRecordValid(kind: LegalDocumentKind, record: LegalRecord, asOf: string): boolean {
  if (record.validUntil) return record.validUntil >= asOf;
  if (kind === 'ct') {
    return record.issuedOn != null && addMonths(record.issuedOn, CT_VALIDITY_MONTHS) >= asOf;
  }
  if (kind === 'inspection') {
    return record.issuedOn == null || addMonths(record.issuedOn, INSPECTION_VALIDITY_MONTHS) >= asOf;
  }
  return true;
}

function vehicleAgeYears(vehicle: Vehicle, asOf: string): number {
  const origin = vehicle.inServiceOn ?? `${vehicle.year}-07-01`;
  return monthsBetween(origin, asOf) / 12;
}

function assemble(pillars: PillarScore[]): ScoreView {
  const applicable = pillars.filter((item) => item.ratio != null && item.points != null);
  const applicableWeight = applicable.reduce((sum, item) => sum + item.weight, 0);
  if (applicableWeight === 0) {
    return { score: null, grade: 'N/A', applicableWeight: 0, pillars };
  }
  const earned = applicable.reduce((sum, item) => sum + (item.points ?? 0), 0);
  const score = roundScore((earned / applicableWeight) * 100);
  return { score, grade: gradeFor(score), applicableWeight, pillars };
}

function pillar(
  key: PillarScore['key'],
  label: string,
  weight: number,
  ratio: number | null,
  detail: string,
): PillarScore {
  return {
    key,
    label,
    weight,
    ratio,
    points: ratio == null ? null : roundScore(weight * ratio),
    detail,
  };
}

function averageDefined(left: number | null, right: number | null): number | null {
  if (left == null && right == null) return null;
  if (left == null) return right;
  if (right == null) return left;
  return (left + right) / 2;
}

function compareInterventions(left: Intervention, right: Intervention): number {
  const byDate = left.performedOn.localeCompare(right.performedOn);
  return byDate !== 0 ? byDate : left.odometerKm - right.odometerKm;
}

function isAfterCursor(intervention: Intervention, cursor: Cursor): boolean {
  if (intervention.performedOn > cursor.date) return true;
  return intervention.performedOn === cursor.date && intervention.odometerKm > cursor.km;
}

function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}

export function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new ScoreInputError(`Date ISO attendue (AAAA-MM-JJ), reçu « ${iso} ».`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new ScoreInputError(`Date calendaire invalide : ${iso}.`);
  }
  return date;
}

export function monthsBetween(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  const whole = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  return whole + (to.getUTCDate() - from.getUTCDate()) / 30.4375;
}

export function addMonths(iso: string, months: number): string {
  const date = parseIsoDate(iso);
  const whole = Math.trunc(months);
  const extraDays = Math.round((months - whole) * 30.4375);
  date.setUTCMonth(date.getUTCMonth() + whole);
  date.setUTCDate(date.getUTCDate() + extraDays);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function currencyForMarket(market: Market): 'EUR' | 'CAD' {
  return market === 'FR_EU' ? 'EUR' : 'CAD';
}
