import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ClipboardCheck, Gift, ScanLine, Trophy, Wallet } from "lucide-react";
import { PageHeader, usePanitia } from "@/components/AppShell";
import {
  kelompokQuery,
  nilaiIndividuQuery,
  panitiaQuery,
  pesertaQuery,
  saldoQuery,
  transaksiQuery,
} from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import { JENIS_TRANSAKSI, MAX_KUMULATIF, SALDO_AWAL, formatGC, formatNilai, hitungIndividu, rankBy } from "@/lib/ldks";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Beranda", "Ringkasan saldo kelompok dan peringkat peserta LDKS SMANDA."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(saldoQuery),
      context.queryClient.ensureQueryData(nilaiIndividuQuery),
      context.queryClient.ensureQueryData(transaksiQuery),
    ]),
  component: Dashboard,
});

const QUICK = [
  { to: "/belanja", label: "Scan QR Belanja", icon: ScanLine },
  { to: "/penilaian", label: "Input Nilai", icon: ClipboardCheck },
  { to: "/reward", label: "Beri Reward", icon: Gift },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
] as const;

function Dashboard() {
  const me = usePanitia();
  const { peserta, kelompokById } = useLookups();
  const { data: saldo } = useSuspenseQuery(saldoQuery);
  const { data: nilai } = useSuspenseQuery(nilaiIndividuQuery);
  const { data: transaksi } = useSuspenseQuery(transaksiQuery);

  const top = useMemo(
    () =>
      rankBy(
        peserta.map((p) => ({ p, r: hitungIndividu(p.id, nilai) })),
        (x) => x.r.kumulatif,
        (x) => x.p.nama,
      ).slice(0, 5),
    [peserta, nilai],
  );

  return (
    <div className="space-y-6">
      <PageHeader title={`Halo, ${me.nama.split(" ")[0]}!`} description="Ringkasan kegiatan LDKS SMANDA." />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {QUICK.map((q) => (
          <Link
            key={q.to}
            to={q.to}
            className="flex flex-col items-start gap-3 rounded-2xl bg-navy p-4 text-navy-foreground transition-transform hover:-translate-y-0.5"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-gold text-gold-foreground">
              <q.icon className="size-5" />
            </span>
            <span className="text-sm font-semibold">{q.label}</span>
          </Link>
        ))}
      </div>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <Wallet className="size-5" /> Saldo Gold Coin
        </h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {saldo.map((s) => {
            const pct = Math.max(0, Math.min(100, (s.saldo / Math.max(SALDO_AWAL, s.saldo)) * 100));
            return (
              <div key={s.id} className="rounded-2xl border bg-card p-4">
                <div className="text-sm text-muted-foreground">{s.nama}</div>
                <div className="mt-1 text-xl font-bold tabular sm:text-2xl">{formatGC(s.saldo)}</div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  Awal {formatGC(s.saldo_awal)}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Top 5 Peserta</h2>
            <Link to="/leaderboard" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Lihat semua
            </Link>
          </div>
          <ol className="space-y-2">
            {top.map(({ item: { p, r }, rank }) => (
              <li key={p.id} className="flex items-center gap-3 rounded-lg bg-muted px-3 py-2.5">
                <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {r.hariDinilai > 0 ? rank : "–"}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{p.nama}</div>
                  <div className="text-xs text-muted-foreground">{kelompokById.get(p.kelompok_id)?.nama}</div>
                </div>
                <span className="font-bold tabular">
                  {formatNilai(r.kumulatif)}
                  <span className="text-xs font-normal text-muted-foreground">/{MAX_KUMULATIF}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Transaksi Terbaru</h2>
            <Link to="/riwayat" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Riwayat
            </Link>
          </div>
          {transaksi.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Belum ada transaksi.</p>
          ) : (
            <ul className="space-y-2">
              {transaksi.slice(0, 6).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="font-semibold">{kelompokById.get(t.kelompok_id)?.nama}</div>
                    <div className="truncate text-xs text-muted-foreground">{t.keterangan ?? JENIS_TRANSAKSI[t.jenis] ?? "–"}</div>
                  </div>
                  <span className={`shrink-0 font-bold tabular ${t.jumlah > 0 ? "text-success" : "text-destructive"}`}>
                    {t.jumlah > 0 ? "+" : "−"}
                    {formatGC(Math.abs(t.jumlah))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
