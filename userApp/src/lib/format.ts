/** 1 -> "01" */
export function padNumber(value: number, width = 2): string {
  return String(value).padStart(width, '0');
}

/** "T8" -> "T8", "8" -> "08" */
export function formatTableNumber(tableNumber: string): string {
  const trimmed = tableNumber.trim();
  return /^\d+$/.test(trimmed) ? padNumber(Number(trimmed)) : trimmed.toUpperCase();
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** First query value of a Next.js router param. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.trim() ? raw.trim() : undefined;
}
