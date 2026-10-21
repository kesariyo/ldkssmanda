import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { kelompokQuery, panitiaQuery, pesertaQuery, saldoQuery } from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import { QR_PREFIX, formatGC } from "@/lib/ldks";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/kelompok")({
  head: () => pageHead("Kelompok & QR", "Anggota, saldo, dan QR pembayaran tiap kelompok."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(saldoQuery),
    ]),
  component: KelompokPage,
});

function useQrDataUrl(text: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(text, {
      width: 600,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#1b2453", light: "#ffffff" },
    }).then(setUrl);
  }, [text]);
  return url;
}

function QrCard({ nama, token }: { nama: string; token: string }) {
  const url = useQrDataUrl(`${QR_PREFIX}${token}`);
  return (
    <div className="flex flex-col items-center rounded-xl bg-card p-3 text-card-foreground">
      {url ? (
        <img src={url} alt={`QR kelompok ${nama}`} className="aspect-square w-full max-w-56" />
      ) : (
        <div className="aspect-square w-full max-w-56 animate-pulse rounded bg-muted" />
      )}
      {url && (
        <Button asChild variant="outline" size="sm" className="mt-2 print:hidden">
          <a href={url} download={`QR-${nama}.png`}>
            <Download /> Unduh QR
          </a>
        </Button>
      )}
    </div>
  );
}

function KelompokPage() {
  const { kelompok, peserta } = useLookups();
  const { data: saldo } = useSuspenseQuery(saldoQuery);

  return (
    <div>
      <PageHeader
        title="Kelompok & QR"
        description="Cetak QR untuk dipegang tiap kelompok. Panitia memindainya saat transaksi belanja."
        actions={
          <Button variant="outline" onClick={() => window.print()} className="print:hidden">
            <Printer /> Cetak semua QR
          </Button>
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        {kelompok.map((k) => {
          const anggota = peserta.filter((p) => p.kelompok_id === k.id);
          const s = saldo.find((x) => x.id === k.id);
          return (
            <div key={k.id} className="break-inside-avoid overflow-hidden rounded-2xl border bg-navy text-navy-foreground">
              <div className="flex items-center justify-between p-4">
                <div>
                  <div className="text-xs opacity-75">Kelompok</div>
                  <div className="text-2xl font-extrabold">{k.nama}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs opacity-75">Saldo</div>
                  <div className="text-xl font-bold tabular text-gold">{formatGC(s?.saldo ?? 0)}</div>
                </div>
              </div>
              <div className="grid gap-4 bg-navy-soft p-4 sm:grid-cols-2">
                <QrCard nama={k.nama} token={k.qr_token} />
                <div>
                  <div className="mb-2 text-sm font-semibold">{anggota.length} anggota</div>
                  <ol className="space-y-1 text-sm">
                    {anggota.map((p, i) => (
                      <li key={p.id} className="flex gap-2">
                        <span className="w-5 shrink-0 text-right opacity-60 tabular">{i + 1}.</span>
                        <span>
                          {p.nama} <span className="opacity-60">({p.kelas})</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
