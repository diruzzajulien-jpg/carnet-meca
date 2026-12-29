import type { Currency, EvidenceLevel } from '@/types/carnet';

/**
 * Contrat du futur service de lecture de facture.
 * Aucun appel d'API d'IA côté client.
 * Branche prévue : upload Storage → Edge Function Supabase → ce résultat.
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

/**
 * Simulation locale tant que l'Edge Function n'est pas branchée.
 * `imageUri` est conservé pour coller au contrat réel, sans lecture réseau.
 */
export const simulatedInvoiceScan: InvoiceScanService = {
  async scanInvoice(imageUri: string): Promise<InvoiceScanResult> {
    await wait(450);
    const stamp = imageUri.length;
    return {
      vendorName: 'Atelier des Tilleuls',
      performedOn: '2026-11-18',
      odometerKm: 120_000 + (stamp % 900),
      amountCents: 24_900,
      currency: 'EUR',
      lines: [
        { label: 'Vidange huile 5W30', amountCents: 8_900 },
        { label: 'Filtre à huile', amountCents: 2_400 },
        { label: 'Main-d’œuvre', amountCents: 13_600 },
      ],
      suggestedEvidenceLevel: 'independent_invoice',
      confidence: 0.74,
    };
  },
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
