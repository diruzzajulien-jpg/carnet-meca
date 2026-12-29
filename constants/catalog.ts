import catalogJson from '@/constants/vehicleCatalog.json';

export interface CatalogPowertrain {
  id: string;
  label: string;
  energy: string;
  gearbox: string;
}

export interface CatalogModel {
  id: string;
  name: string;
  yearFrom: number;
  yearTo: number;
  powertrains: CatalogPowertrain[];
}

export interface CatalogBrand {
  id: string;
  name: string;
  models: CatalogModel[];
}

export interface VehicleCatalog {
  yearMin: number;
  yearMax: number;
  brands: CatalogBrand[];
}

export const vehicleCatalog = catalogJson as VehicleCatalog;

export const OTHER_OPTION_ID = '__other__';
export const OTHER_OPTION_LABEL = 'Autre / Saisie libre';

export function yearsForModel(model: CatalogModel | null): number[] {
  const from = model?.yearFrom ?? vehicleCatalog.yearMin;
  const to = model?.yearTo ?? vehicleCatalog.yearMax;
  const start = Math.max(vehicleCatalog.yearMin, from);
  const end = Math.min(vehicleCatalog.yearMax, to);
  const years: number[] = [];
  for (let year = end; year >= start; year -= 1) years.push(year);
  return years;
}
