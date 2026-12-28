import type { Market, SeverityModifier, UsageCondition } from '@/types/carnet';

export const MARKET_LABELS: Record<Market, string> = {
  FR_EU: 'France / Europe',
  QC_CA: 'Québec / Canada',
};

export const MARKET_HINTS: Record<Market, string> = {
  FR_EU: 'km · L · € · CT, Crit’Air, Histovec',
  QC_CA: 'km · L · $ CAD · Carfax, inspection',
};

export const USAGE_BY_MARKET: Record<Market, readonly UsageCondition[]> = {
  FR_EU: ['standard', 'urbain', 'sportif'],
  QC_CA: ['standard', 'hiver_rigoureux'],
};

export const USAGE_LABELS: Record<UsageCondition, string> = {
  standard: 'Standard',
  urbain: 'Urbain',
  sportif: 'Sportif',
  hiver_rigoureux: 'Hiver rigoureux',
};

export const SEVERITY_OPTIONS: readonly SeverityModifier[] = [
  'trajets_courts_froid',
  'circuit_montagne',
  'routes_salees',
];

export const SEVERITY_LABELS: Record<SeverityModifier, string> = {
  trajets_courts_froid: 'Trajets courts à froid',
  circuit_montagne: 'Circuit / montagne',
  routes_salees: 'Routes salées',
};

export function isUsageAllowed(market: Market, usage: UsageCondition): boolean {
  return USAGE_BY_MARKET[market].includes(usage);
}
