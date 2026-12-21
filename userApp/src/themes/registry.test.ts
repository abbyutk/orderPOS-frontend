import { localIsoDate, resolveThemeName, THEMES } from './registry';

describe('theme registry', () => {
  it('lets a forced theme win when it exists', () => {
    expect(resolveThemeName(THEMES, 'diwali', '2026-03-01')).toBe('diwali');
    expect(resolveThemeName(THEMES, 'unknown', '2026-03-01')).toBe('default');
  });

  it('matches recurring and one-off windows', () => {
    expect(resolveThemeName(THEMES, '', '2027-12-24')).toBe('christmas');
    expect(resolveThemeName(THEMES, '', '2026-11-08')).toBe('diwali');
    expect(resolveThemeName(THEMES, '', '2028-11-08')).toBe('default');
  });

  it('handles windows that wrap the new year', () => {
    const themes = [{ name: 'newyear', windows: [{ from: '12-30', to: '01-02' }] }];
    expect(resolveThemeName(themes, '', '2026-12-31')).toBe('newyear');
    expect(resolveThemeName(themes, '', '2027-01-02')).toBe('newyear');
    expect(resolveThemeName(themes, '', '2027-01-03')).toBe('default');
  });

  it('stays self-contained so _document can inline it', () => {
    const inlined = new Function(`return (${resolveThemeName.toString()})`)() as typeof resolveThemeName;
    expect(inlined(THEMES, '', '2026-12-21')).toBe('christmas');
  });

  it('formats the local date', () => {
    expect(localIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
