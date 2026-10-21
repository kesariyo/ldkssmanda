import { useEffect, useId, useRef, useState } from "react";
import { CameraOff } from "lucide-react";

/** Camera QR scanner. The scanner library is loaded only in the browser. */
export function QrScanner({ onResult }: { onResult: (text: string) => void }) {
  const rawId = useId();
  const elementId = `qr-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);
  const cb = useRef(onResult);
  cb.current = onResult;

  useEffect(() => {
    let scanner: { stop: () => Promise<void>; clear: () => void; isScanning: boolean } | null = null;
    let cancelled = false;
    handled.current = false;

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const s = new Html5Qrcode(elementId, { verbose: false });
        scanner = s;
        await s.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: (w, h) => {
            const size = Math.floor(Math.min(w, h) * 0.75);
            return { width: size, height: size };
          } },
          (text) => {
            if (handled.current) return;
            handled.current = true;
            cb.current(text);
          },
          () => {},
        );
      } catch (e) {
        console.error(e);
        if (!cancelled) setError("Kamera tidak bisa dibuka. Izinkan akses kamera atau pilih kelompok manual.");
      }
    })();

    return () => {
      cancelled = true;
      const s = scanner;
      if (s?.isScanning) {
        s.stop()
          .then(() => s.clear())
          .catch(() => {});
      }
    };
  }, [elementId]);

  return (
    <div className="overflow-hidden rounded-2xl border-4 border-navy bg-navy">
      {error ? (
        <div className="flex aspect-square flex-col items-center justify-center gap-3 p-6 text-center text-navy-foreground">
          <CameraOff className="size-10 opacity-80" />
          <p className="text-sm">{error}</p>
        </div>
      ) : (
        <div id={elementId} className="aspect-square w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
      )}
    </div>
  );
}
