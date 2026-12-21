const TOKEN_PATTERN = /^[A-Za-z0-9_-]{8,256}$/;

/**
 * Table QR codes contain either the raw token or a link to `/t/<token>`
 * (so the native camera app can open the app directly).
 */
export function parseTableQr(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const match = /\/t\/([^/?#]+)/.exec(url.pathname);
      const fromPath = match?.[1] ? decodeURIComponent(match[1]) : null;
      const fromQuery = url.searchParams.get('qr_token');
      const token = fromPath ?? fromQuery;
      return token && TOKEN_PATTERN.test(token) ? token : null;
    } catch {
      return null;
    }
  }

  return TOKEN_PATTERN.test(value) ? value : null;
}
