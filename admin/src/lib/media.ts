const DEFAULT_FALLBACK =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400";

const ABSOLUTE_PROTOCOLS = new Set(["http:", "https:", "blob:", "data:"]);

function isAbsoluteMediaUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return ABSOLUTE_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function resolveMediaUrl(
  value?: string | null,
  fallback: string = DEFAULT_FALLBACK
): string {
  const raw = (value || "").trim();
  if (!raw) return fallback;
  if (isAbsoluteMediaUrl(raw)) return raw;

  const host = (process.env.NEXT_PUBLIC_IMAGE_HOST_URL || "").trim();
  if (!host) return raw;

  return `${host.replace(/\/$/, "")}/${raw.replace(/^\//, "")}`;
}
