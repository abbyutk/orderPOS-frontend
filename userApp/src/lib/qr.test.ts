import { parseTableQr } from './qr';

const TOKEN = '60d63c97f6b14a70e486269a3e4241ba6a7b46ed264509b5c56d265d54ea6805';

describe('parseTableQr', () => {
  it('accepts a raw token', () => {
    expect(parseTableQr(` ${TOKEN} `)).toBe(TOKEN);
  });

  it('extracts the token from app links', () => {
    expect(parseTableQr(`https://order.example.com/t/${TOKEN}`)).toBe(TOKEN);
    expect(parseTableQr(`https://order.example.com/t/${TOKEN}/menu?x=1`)).toBe(TOKEN);
    expect(parseTableQr(`https://order.example.com/scan?qr_token=${TOKEN}`)).toBe(TOKEN);
  });

  it('rejects unrelated codes', () => {
    expect(parseTableQr('https://example.com/promo')).toBeNull();
    expect(parseTableQr('hello world')).toBeNull();
    expect(parseTableQr('')).toBeNull();
  });
});
