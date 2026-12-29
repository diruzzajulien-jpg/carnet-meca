/**
 * Modèle de domaine Carnet Méca (V2).
 * Les dates sont des chaînes ISO `AAAA-MM-JJ`. Les kilométrages sont en km
 * sur les deux marchés. Les montants sont en centimes (EUR ou CAD).
 *
 * `oemCode` / `oemMatchStatus` préparent le rapprochement constructeur (V2+).
 * Aucun comparateur OEM n'est exposé dans l'interface pour l'instant.
 */

export type Market = 'FR_EU' | 'QC_CA';

/** Conditions d'usage proposées selon le marché. Voir `isUsageAllowed`. */
export type UsageCondition = 'standard' | 'urbain' | 'sportif' | 'hiver_rigoureux';

/** Modificateurs optionnels, cumulables, identiques sur FR_EU et QC_CA. */
export type SeverityModifier =
  | 'trajets_courts_froid'
  | 'circuit_montagne'
  | 'routes_salees';

/**
 * Niveau de preuve d'une intervention.
 * `diy_documented` = factures de pièces ET photos du travail.
 * `diy_parts` = factures de pièces seules.
 * La classification est faite à l'enregistrement, pas dans le moteur de score.
 */
export type EvidenceLevel =
  | 'dealer_invoice'
  | 'independent_invoice'
  | 'diy_documented'
  | 'diy_parts'
  | 'declarative';

/** A et B sont critiques (poids ×2 dans le pilier échéances). C est courant. */
export type Criticality = 'A' | 'B' | 'C';

export type LegalDocumentKind = 'ct' | 'critair' | 'histovec' | 'carfax' | 'inspection';

export type Grade = 'A+' | 'A' | 'B' | 'C';

export type Currency = 'EUR' | 'CAD';

/** Statut de rapprochement d'un code constructeur. `null` tant que rien n'a été tenté. */
export type OemMatchStatus = 'unmatched' | 'suggested' | 'confirmed' | 'rejected';

export interface Vehicle {
  id: string;
  ownerId: string;
  market: Market;
  make: string;
  model: string;
  year: number;
  vin?: string;
  licensePlate?: string;
  fuel?: string;
  energy?: string;
  gearbox?: string;
  powertrainLabel?: string;
  /** Mise en circulation. Début de la fenêtre « score global » si connu. */
  inServiceOn?: string;
  inServiceOdometerKm?: number;
  purchasedOn: string;
  purchaseOdometerKm: number;
  currentOdometerKm: number;
  usageCondition: UsageCondition;
  severityModifiers: SeverityModifier[];
}

/** Saisie de l'écran de création, avant persistance. */
export interface NewVehicleInput {
  market: Market;
  make: string;
  model: string;
  year: number;
  vin?: string;
  fuel?: string;
  energy?: string;
  gearbox?: string;
  powertrainLabel?: string;
  purchasedOn: string;
  purchaseOdometerKm: number;
  currentOdometerKm: number;
  usageCondition: UsageCondition;
  severityModifiers: SeverityModifier[];
}

/** Échéance d'entretien ou de contrôle rattachée à un véhicule. */
export interface ScheduleItem {
  id: string;
  vehicleId: string;
  code: string;
  label: string;
  criticality: Criticality;
  intervalKm?: number;
  intervalMonths?: number;
  isPreventive: boolean;
  isLegal: boolean;
  legalKind?: LegalDocumentKind;
  /** Dernier point de référence connu (sinon : début de fenêtre). */
  baselineOn?: string;
  baselineOdometerKm?: number;
  /** Code constructeur optionnel, ex. INSPECTION_1, SERVICE_A. */
  oemCode?: string | null;
  oemMatchStatus?: OemMatchStatus | null;
}

export interface Intervention {
  id: string;
  vehicleId: string;
  scheduleId?: string;
  performedOn: string;
  odometerKm: number;
  evidenceLevel: EvidenceLevel;
  /** `previous` = historique antérieur à l'achat, exclu du score propriétaire. */
  ownerScope: 'current' | 'previous';
  isPreventive: boolean;
  title: string;
  notes?: string;
  amountCents?: number;
  currency?: Currency;
  oemCode?: string | null;
  oemMatchStatus?: OemMatchStatus | null;
}

export interface LegalRecord {
  id: string;
  vehicleId: string;
  kind: LegalDocumentKind;
  evidenceLevel: EvidenceLevel;
  issuedOn?: string;
  /** Pour le CT français et une inspection datée. */
  validUntil?: string;
  reference?: string;
}

export type PillarKey = 'deadlines' | 'evidence' | 'continuity' | 'preventive';

export interface PillarScore {
  key: PillarKey;
  label: string;
  /** Poids nominal sur 100, avant renormalisation. */
  weight: number;
  /** `null` : pilier exclu (pas assez de matière sur la fenêtre). */
  ratio: number | null;
  points: number | null;
  detail: string;
}

export interface ScoreView {
  /** Note ramenée sur 100 à partir des seuls piliers applicables. */
  score: number | null;
  grade: Grade | 'N/A';
  applicableWeight: number;
  pillars: PillarScore[];
}

export interface RigourScore {
  globalScore: number | null;
  globalGrade: Grade | 'N/A';
  currentOwnerScore: number | null;
  currentOwnerGrade: Grade | 'N/A';
  global: ScoreView;
  currentOwner: ScoreView;
}

export interface ScoreInput {
  vehicle: Vehicle;
  schedules: ScheduleItem[];
  interventions: Intervention[];
  legalRecords: LegalRecord[];
  /** Date d'évaluation, ISO. */
  asOf: string;
}
