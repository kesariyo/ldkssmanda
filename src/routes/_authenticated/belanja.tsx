import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, Loader2, Minus, Plus, RotateCcw, ScanLine, Wallet } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/AppShell";
import { QrScanner } from "@/components/QrScanner";
import { Button } from "@/components/ui/button";
import { barangQuery, kelompokQuery, panitiaQuery, pesertaQuery, saldoQuery } from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import { SATUAN_LABEL, formatGC, hitungTotalBelanja, parseQrPayload } from "@/lib/ldks";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/belanja")({
  head: () => pageHead("Belanja", "Scan QR kelompok dan proses pembelian dengan Gold Coin."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(barangQuery),
      context.queryClient.ensureQueryData(saldoQuery),
    ]),
  component: BelanjaPage,
});

type Step = { kind: "scan" } | { kind: "cart"; kelompokId: string } | { kind: "done"; kelompokId: string; total: number };

function BelanjaPage() {
  const qc = useQueryClient();
  const { kelompok } = useLookups();
  const { data: barang } = useSuspenseQuery(barangQuery);
  const { data: saldo } = useSuspenseQuery(saldoQuery);
  const [step, setStep] = useState<Step>({ kind: "scan" });
  const [cart, setCart] = useState<Record<string, number>>({});
  const [manual, setManual] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function onScan(text: string) {
    const token = parseQrPayload(text);
    const k = token ? kelompok.find((x) => x.qr_token === token) : null;
    if (!k) {
      toast.error("QR tidak dikenali. Pastikan itu QR kelompok LDKS.");
      setStep({ kind: "scan" });
      setManual(false);
      return;
    }
    if (navigator.vibrate) navigator.vibrate(80);
    setCart({});
    setStep({ kind: "cart", kelompokId: k.id });
  }

  const reset = () => {
    setCart({});
    setManual(false);
    setStep({ kind: "scan" });
  };

  if (step.kind === "scan") {
    return (
      <div className="mx-auto max-w-md">
        <PageHeader title="Belanja" description="Arahkan kamera ke QR kelompok untuk mulai transaksi." />
        {!manual ? (
          <>
            <QrScanner onResult={onScan} />
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <ScanLine className="size-4" /> Menunggu QR kelompok…
            </div>
            <Button variant="outline" className="mt-4 h-11 w-full" onClick={() => setManual(true)}>
              Kamera bermasalah? Pilih kelompok manual
            </Button>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Gunakan hanya jika QR tidak bisa dipindai. Pastikan kelompoknya benar.
            </p>
            {kelompok.map((k) => (
              <Button
                key={k.id}
                variant="outline"
                className="h-14 w-full justify-between text-base"
                onClick={() => {
                  setCart({});
                  setStep({ kind: "cart", kelompokId: k.id });
                }}
              >
                {k.nama}
                <span className="text-sm text-muted-foreground">
                  {formatGC(saldo.find((s) => s.id === k.id)?.saldo ?? 0)}
                </span>
              </Button>
            ))}
            <Button variant="ghost" className="w-full" onClick={() => setManual(false)}>
              Kembali ke scan QR
            </Button>
          </div>
        )}
      </div>
    );
  }

  const k = kelompok.find((x) => x.id === step.kelompokId)!;
  const currentSaldo = saldo.find((s) => s.id === step.kelompokId)?.saldo ?? 0;

  if (step.kind === "done") {
    return (
      <div className="mx-auto max-w-md pt-6 text-center">
        <CheckCircle2 className="mx-auto size-16 text-success" />
        <h1 className="mt-4 text-2xl font-bold">Pembayaran berhasil</h1>
        <p className="mt-1 text-muted-foreground">
          Kelompok {k.nama} membayar <strong>{formatGC(step.total)}</strong>
        </p>
        <div className="mt-4 rounded-xl bg-card p-4 shadow-sm">
          <div className="text-sm text-muted-foreground">Sisa saldo</div>
          <div className="text-3xl font-bold tabular">{formatGC(currentSaldo)}</div>
        </div>
        <div className="mt-6 grid gap-2">
          <Button className="h-12 text-base" onClick={reset}>
            <ScanLine /> Scan transaksi berikutnya
          </Button>
          <Button variant="outline" asChild className="h-11">
            <Link to="/riwayat">Lihat riwayat</Link>
          </Button>
        </div>
      </div>
    );
  }

  const total = hitungTotalBelanja(cart, barang);
  const sisa = currentSaldo - total;
  const kurang = sisa < 0;

  async function submit() {
    if (step.kind !== "cart" || total <= 0 || kurang) return;
    setSubmitting(true);
    const items = Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([barang_id, qty]) => ({ barang_id, qty }));
    const { error } = await supabase.rpc("buat_belanja", {
      p_kelompok_id: step.kelompokId,
      p_items: items,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message.includes("Saldo") ? error.message : "Transaksi gagal, coba lagi.");
      return;
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["saldo"] }),
      qc.invalidateQueries({ queryKey: ["transaksi"] }),
    ]);
    setStep({ kind: "done", kelompokId: step.kelompokId, total });
  }

  return (
    <div className="mx-auto max-w-2xl pb-40 lg:pb-0">
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-navy p-4 text-navy-foreground">
        <div>
          <div className="text-xs opacity-75">Kelompok</div>
          <div className="text-xl font-bold">{k.nama}</div>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1 text-xs opacity-75">
            <Wallet className="size-3.5" /> Saldo
          </div>
          <div className="text-xl font-bold tabular text-gold">{formatGC(currentSaldo)}</div>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Pilih barang</h2>
        <Button variant="ghost" size="sm" onClick={reset}>
          <RotateCcw /> Ganti kelompok
        </Button>
      </div>

      <div className="space-y-2">
        {barang.map((b) => {
          const qty = cart[b.id] ?? 0;
          return (
            <div
              key={b.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-card p-3",
                qty > 0 && "border-primary ring-1 ring-primary",
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{b.nama}</div>
                <div className="text-sm text-muted-foreground tabular">
                  {formatGC(b.harga)}
                  {SATUAN_LABEL[b.satuan]}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="icon"
                  variant="outline"
                  className="size-10"
                  disabled={qty === 0}
                  onClick={() => setCart((c) => ({ ...c, [b.id]: Math.max(0, qty - 1) }))}
                  aria-label={`Kurangi ${b.nama}`}
                >
                  <Minus />
                </Button>
                <div className="w-8 text-center text-lg font-bold tabular">{qty}</div>
                <Button
                  size="icon"
                  className="size-10"
                  onClick={() => setCart((c) => ({ ...c, [b.id]: Math.min(100, qty + 1) }))}
                  aria-label={`Tambah ${b.nama}`}
                >
                  <Plus />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-16 z-20 border-t bg-card p-4 shadow-[0_-8px_24px_-12px] shadow-foreground/20 lg:static lg:mt-5 lg:rounded-2xl lg:border">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-2xl font-bold tabular">{formatGC(total)}</span>
          </div>
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground">Sisa saldo setelah bayar</span>
            <span className={cn("font-semibold tabular", kurang && "text-destructive")}>
              {formatGC(sisa)}
            </span>
          </div>
          {kurang && <p className="mt-1 text-sm text-destructive">Saldo tidak cukup.</p>}
          <Button
            className="mt-3 h-12 w-full text-base"
            disabled={total <= 0 || kurang || submitting}
            onClick={submit}
          >
            {submitting && <Loader2 className="animate-spin" />}
            Bayar {total > 0 ? formatGC(total) : ""}
          </Button>
        </div>
      </div>
    </div>
  );
}
