import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Loader2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/AppShell";
import { KelompokFilter } from "@/components/KelompokFilter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { kelompokQuery, panitiaQuery, pesertaQuery, transaksiQuery } from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import { JENIS_TRANSAKSI, formatGC } from "@/lib/ldks";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/riwayat")({
  head: () => pageHead("Riwayat Transaksi", "Riwayat belanja, reward, dan refund Gold Coin."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(transaksiQuery),
    ]),
  component: RiwayatPage,
});

const JENIS_FILTER = [
  { id: "semua", label: "Semua" },
  { id: "belanja", label: "Belanja" },
  { id: "reward", label: "Reward" },
  { id: "pembatalan", label: "Refund/Batal" },
];

function RiwayatPage() {
  const qc = useQueryClient();
  const { kelompok, kelompokById, pesertaById, panitiaById } = useLookups();
  const { data: transaksi } = useSuspenseQuery(transaksiQuery);
  const [kf, setKf] = useState("semua");
  const [jf, setJf] = useState("semua");
  const [target, setTarget] = useState<(typeof transaksi)[number] | null>(null);
  const [alasan, setAlasan] = useState("");
  const [busy, setBusy] = useState(false);

  const shown = useMemo(
    () =>
      transaksi.filter((t) => {
        if (kf !== "semua" && t.kelompok_id !== kf) return false;
        if (jf === "belanja") return t.jenis === "belanja";
        if (jf === "reward") return t.jenis.startsWith("reward");
        if (jf === "pembatalan") return t.jenis === "refund" || t.jenis === "batal_reward";
        return true;
      }),
    [transaksi, kf, jf],
  );

  async function confirmCancel() {
    if (!target) return;
    setBusy(true);
    const { error } = await supabase.rpc("batalkan_transaksi", {
      p_id: target.id,
      p_alasan: alasan,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Gagal membatalkan");
      return;
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["saldo"] }),
      qc.invalidateQueries({ queryKey: ["transaksi"] }),
    ]);
    toast.success(target.jenis === "belanja" ? "Refund berhasil" : "Reward dibatalkan");
    setTarget(null);
    setAlasan("");
  }

  return (
    <div>
      <PageHeader title="Riwayat Transaksi" description="Semua transaksi Gold Coin kelompok." />
      <div className="mb-4 space-y-3">
        <KelompokFilter kelompok={kelompok} value={kf} onChange={setKf} />
        <div className="flex flex-wrap gap-2">
          {JENIS_FILTER.map((j) => (
            <button
              key={j.id}
              onClick={() => setJf(j.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm",
                jf === j.id ? "border-gold bg-gold text-gold-foreground" : "bg-card",
              )}
            >
              {j.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {shown.map((t) => {
          const positive = t.jumlah > 0;
          const canCancel = !t.dibatalkan && ["belanja", "reward_aktif", "reward_debat"].includes(t.jenis);
          return (
            <div
              key={t.id}
              className={cn("rounded-xl border bg-card p-4", t.dibatalkan && "opacity-60")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{kelompokById.get(t.kelompok_id)?.nama}</span>
                    <Badge variant="outline">{JENIS_TRANSAKSI[t.jenis] ?? t.jenis}</Badge>
                    {t.dibatalkan && (
                      <Badge variant="destructive">
                        {t.jenis === "belanja" ? "Sudah direfund" : "Dibatalkan"}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1 text-sm">
                    {t.peserta_id && (
                      <span className="font-medium">{pesertaById.get(t.peserta_id)?.nama} · </span>
                    )}
                    <span className="text-muted-foreground">{t.keterangan ?? JENIS_TRANSAKSI[t.jenis] ?? "–"}</span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {format(new Date(t.created_at), "EEEE, d MMM yyyy · HH:mm", { locale: localeId })}
                    {t.dibuat_oleh && ` · oleh ${panitiaById.get(t.dibuat_oleh)?.nama ?? "-"}`}
                  </div>
                </div>
                <div
                  className={cn(
                    "shrink-0 text-right text-lg font-bold tabular",
                    positive ? "text-success" : "text-destructive",
                  )}
                >
                  {positive ? "+" : "−"}
                  {formatGC(Math.abs(t.jumlah))}
                </div>
              </div>
              {t.transaksi_item.length > 0 && (
                <ul className="mt-3 space-y-1 rounded-lg bg-muted p-3 text-sm">
                  {t.transaksi_item.map((it) => (
                    <li key={it.id} className="flex justify-between gap-2">
                      <span>
                        {it.nama_barang} × {it.qty}
                      </span>
                      <span className="tabular text-muted-foreground">{formatGC(it.subtotal)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {canCancel && (
                <div className="mt-3 flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setTarget(t)}>
                    <Undo2 /> {t.jenis === "belanja" ? "Refund" : "Batalkan"}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
        {shown.length === 0 && (
          <p className="py-10 text-center text-muted-foreground">Belum ada transaksi.</p>
        )}
      </div>

      <AlertDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target?.jenis === "belanja" ? "Refund transaksi belanja?" : "Batalkan reward?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {target &&
                (target.jenis === "belanja"
                  ? `${formatGC(Math.abs(target.jumlah))} akan dikembalikan ke saldo kelompok ${kelompokById.get(target.kelompok_id)?.nama}.`
                  : `${formatGC(target.jumlah)} akan ditarik dari saldo kelompok ${kelompokById.get(target.kelompok_id)?.nama}.`)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            placeholder="Alasan (opsional)"
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Tidak</AlertDialogCancel>
            <Button onClick={confirmCancel} disabled={busy} variant="destructive">
              {busy && <Loader2 className="animate-spin" />}
              Ya, {target?.jenis === "belanja" ? "refund" : "batalkan"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
