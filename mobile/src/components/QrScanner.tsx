import { useEffect, useRef, useState } from "react";

type Props = {
  onScan: (text: string) => void;
};

export function QrScanner({ onScan }: Props) {
  const regionId = "ifp-qr-reader";
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const handled = useRef(false);

  useEffect(() => {
    let scanner: { stop: () => Promise<void>; clear?: () => void } | null = null;
    let cancelled = false;

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const instance = new Html5Qrcode(regionId);
        scanner = instance;
        await instance.start(
          { facingMode: "environment" },
          { fps: 8, qrbox: { width: 220, height: 220 } },
          (decoded) => {
            if (handled.current) return;
            handled.current = true;
            onScan(decoded);
          },
          () => undefined
        );
        if (!cancelled) setReady(true);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Camera unavailable. Use a demo table QR below."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      if (scanner) {
        scanner
          .stop()
          .then(() => scanner?.clear?.())
          .catch(() => undefined);
      }
    };
  }, [onScan]);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#3a1c22] text-white">
      <div className="absolute left-3 top-3 z-10 rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-semibold tracking-wide">
        <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
        {ready ? "CAMERA LIVE" : "STARTING"}
      </div>
      <div id={regionId} className="min-h-[260px] w-full overflow-hidden" />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-44 w-44 rounded-xl border border-white/40" />
      </div>
      <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[11px]">
        Align QR in the frame
      </div>
      {error && (
        <div className="absolute inset-x-3 bottom-12 z-10 rounded-xl bg-black/70 px-3 py-2 text-center text-xs">
          {error}
        </div>
      )}
    </div>
  );
}
