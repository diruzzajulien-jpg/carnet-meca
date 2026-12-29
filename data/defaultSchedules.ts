import type { Market, ScheduleItem } from '@/types/carnet';

/** Échéances génériques posées à la création d'un véhicule. Pas un barème constructeur. */
export function defaultSchedulesFor(vehicleId: string, market: Market): ScheduleItem[] {
  const common: ScheduleItem[] = [
    {
      id: `${vehicleId}-oil`,
      vehicleId,
      code: 'oil',
      label: 'Vidange / huile moteur',
      criticality: 'B',
      intervalKm: 15_000,
      intervalMonths: 12,
      isPreventive: true,
      isLegal: false,
      oemCode: null,
      oemMatchStatus: null,
    },
    {
      id: `${vehicleId}-brakes`,
      vehicleId,
      code: 'brakes',
      label: 'Freins (plaquettes / liquide)',
      criticality: 'A',
      intervalKm: 40_000,
      intervalMonths: 24,
      isPreventive: true,
      isLegal: false,
      oemCode: null,
      oemMatchStatus: null,
    },
    {
      id: `${vehicleId}-timing`,
      vehicleId,
      code: 'timing',
      label: 'Distribution',
      criticality: 'A',
      intervalKm: 120_000,
      intervalMonths: 72,
      isPreventive: true,
      isLegal: false,
      oemCode: null,
      oemMatchStatus: null,
    },
  ];

  if (market === 'FR_EU') {
    common.push({
      id: `${vehicleId}-ct`,
      vehicleId,
      code: 'ct',
      label: 'Contrôle technique',
      criticality: 'A',
      intervalMonths: 24,
      isPreventive: false,
      isLegal: true,
      legalKind: 'ct',
      oemCode: null,
      oemMatchStatus: null,
    });
  } else {
    common.push({
      id: `${vehicleId}-inspection`,
      vehicleId,
      code: 'inspection',
      label: 'Inspection mécanique',
      criticality: 'A',
      intervalMonths: 12,
      isPreventive: false,
      isLegal: true,
      legalKind: 'inspection',
      oemCode: null,
      oemMatchStatus: null,
    });
  }

  return common;
}
