import type { Currency, EvidenceLevel } from '@/types/carnet';

/**
 * Contrat du futur service de lecture de facture.
 * Aucune implémentation réseau : l'app ne doit pas appeler d'API d'IA.
 * Branche prévue : upload Storage → Edge Function → ce résultat.
 */
export interface ScannedInvoiceLine {
  label: string;
  amountCents?: number;
}

export interface InvoiceScanResult {
  vendorName?: string;
  /** AAAA-MM-JJ */
  performedOn?: string;
  odometerKm?: number;
  amountCents?: number;
  currency?: Currency;
  lines: ScannedInvoiceLine[];
  suggestedEvidenceLevel?: EvidenceLevel;
  /** 0 à 1, confiance globale de l'extraction. */
  confidence: number;
}

export interface InvoiceScanService {
  scanInvoice(imageUri: string): Promise<InvoiceScanResult>;
}
