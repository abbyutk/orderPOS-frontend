type Props = {
  subtitle?: string;
  compact?: boolean;
};

export function BrandMark({
  subtitle = "Kitchen & QR Order Portal",
  compact,
}: Props) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex items-center justify-center rounded-full bg-brand text-white ${
          compact ? "h-9 w-9" : "h-10 w-10"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="4" width="6" height="6" rx="1" />
          <rect x="14" y="4" width="6" height="6" rx="1" />
          <rect x="4" y="14" width="6" height="6" rx="1" />
          <path d="M14 14h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2z" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <div>
        <div className={`font-display font-semibold tracking-tight text-ink ${compact ? "text-base" : "text-lg"}`}>
          imagineFoodPOS
        </div>
        {!compact && (
          <div className="text-xs text-ink-soft">{subtitle}</div>
        )}
      </div>
    </div>
  );
}
