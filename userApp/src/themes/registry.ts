/**
 * Festival themes. To add one:
 *   1. Create src/styles/themes/<name>.css overriding tokens under [data-theme='<name>'].
 *   2. Import it in src/pages/_app.tsx.
 *   3. Add an entry below. `windows` use 'MM-DD' (repeats yearly) or
 *      'YYYY-MM-DD' (one-off, for festivals whose date moves) and are inclusive.
 * NEXT_PUBLIC_THEME, when set, always wins over the schedule.
 */

export interface ThemeWindow {
  from: string;
  to: string;
}

export interface ThemeDefinition {
  name: string;
  label: string;
  windows: ThemeWindow[];
}

export const DEFAULT_THEME = 'default';

export const THEMES: ThemeDefinition[] = [
  { name: DEFAULT_THEME, label: 'Default', windows: [] },
  {
    name: 'diwali',
    label: 'Diwali',
    windows: [
      { from: '2026-11-06', to: '2026-11-12' },
      { from: '2027-10-27', to: '2027-11-02' },
    ],
  },
  { name: 'christmas', label: 'Christmas', windows: [{ from: '12-20', to: '12-26' }] },
];

/**
 * Pure and self-contained: it is also serialized into an inline script in
 * _document so the theme is applied before first paint. Do not reference
 * anything outside the function body.
 */
export function resolveThemeName(
  themes: { name: string; windows: { from: string; to: string }[] }[],
  forced: string,
  nowIso: string,
): string {
  const known = (name: string) => themes.some((theme) => theme.name === name);
  if (forced && known(forced)) return forced;

  const today = nowIso.slice(0, 10);
  const monthDay = today.slice(5);
  const inWindow = (from: string, to: string) => {
    if (from.length === 10 && to.length === 10) return today >= from && today <= to;
    if (from <= to) return monthDay >= from && monthDay <= to;
    return monthDay >= from || monthDay <= to;
  };

  for (const theme of themes) {
    if (theme.windows.some((window) => inWindow(window.from, window.to))) return theme.name;
  }
  return 'default';
}

/** Local calendar date as YYYY-MM-DD, used so festivals switch at local midnight. */
export function localIsoDate(date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
