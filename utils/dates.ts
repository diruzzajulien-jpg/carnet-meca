export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function formatKm(value: number): string {
  return `${value.toLocaleString('fr-FR')} km`;
}

export function formatMoney(amountCents: number | undefined, currency: 'EUR' | 'CAD'): string {
  if (amountCents == null) return '—';
  const amount = amountCents / 100;
  return currency === 'EUR'
    ? `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`
    : `${amount.toLocaleString('fr-CA', { minimumFractionDigits: 2 })} $ CAD`;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
