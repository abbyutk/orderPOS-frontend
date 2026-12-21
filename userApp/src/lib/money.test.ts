import { estimateTaxCents, formatCents, formatTaxRate, resolveCurrency, resolveTaxBps, toCents } from './money';

describe('money', () => {
  it('converts major units without float drift', () => {
    expect(toCents(16.5)).toBe(1650);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it('truncates tax like the backend', () => {
    expect(estimateTaxCents(2700, 800)).toBe(216);
    expect(estimateTaxCents(999, 825)).toBe(82);
  });

  it('formats tax rates', () => {
    expect(formatTaxRate(800)).toBe('8%');
    expect(formatTaxRate(825)).toBe('8.25%');
  });

  it('falls back for missing tax rates and bad currencies', () => {
    expect(resolveTaxBps(undefined)).toBe(0);
    expect(resolveTaxBps(-1)).toBe(0);
    expect(resolveTaxBps(825)).toBe(825);
    expect(resolveCurrency('usd')).toBe('USD');
    expect(resolveCurrency('dollars')).toBe('USD');
  });

  it('formats currency amounts', () => {
    expect(formatCents(6858, 'USD')).toContain('68.58');
    expect(formatCents(100, 'INR')).toContain('1.00');
  });
});
