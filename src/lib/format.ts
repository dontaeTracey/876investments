export const jmd = (n: number | null | undefined, digits = 2) =>
  n == null ? '—' : `${n < 0 ? '-' : ''}J$${Math.abs(n).toLocaleString('en-JM', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export const pct = (n: number | null | undefined, digits = 2) =>
  n == null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`;

export const signed = (n: number | null | undefined, digits = 2) =>
  n == null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(digits)}`;

export const compact = (n: number | null | undefined) =>
  n == null ? '—' : Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(n);

export const tone = (n: number | null | undefined) =>
  n == null || n === 0 ? 'text-zinc-400' : n > 0 ? 'text-up' : 'text-down';

export const shortDate = (iso: string) =>
  iso ? new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : '')).toLocaleDateString('en-JM', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/** Friendly display names; the JSE page titles are all caps. */
export function displayName(name: string): string {
  return name
    .replace(/\s*\([A-Z0-9.]+\)\s*$/, '')
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\b(Ltd|Limited)\b\.?/gi, (m) => (m.toLowerCase().startsWith('ltd') ? 'Ltd' : 'Limited'));
}
