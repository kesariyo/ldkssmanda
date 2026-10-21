import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Crown, Medal } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { KelompokFilter } from "@/components/KelompokFilter";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  kelompokQuery,
  nilaiIndividuQuery,
  nilaiKelompokQuery,
  panitiaQuery,
  pesertaQuery,
} from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import {
  ASPEK_KELOMPOK,
  HARI,
  MAX_KUMULATIF,
  formatNilai,
  hitungIndividu,
  hitungKelompok,
  rankBy,
} from "@/lib/ldks";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/leaderboard")({
  head: () => pageHead("Leaderboard", "Peringkat individu dan kelompok LDKS SMANDA secara langsung."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(nilaiIndividuQuery),
      context.queryClient.ensureQueryData(nilaiKelompokQuery),
    ]),
  component: LeaderboardPage,
});

function RankBadge({ rank }: { rank: number | null }) {
  if (rank == null) {
    return (
      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm text-muted-foreground">
        –
      </div>
    );
  }
  if (rank <= 3) {
    return (
      <div
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full font-bold",
          rank === 1 ? "bg-gold text-gold-foreground" : "bg-secondary text-secondary-foreground",
        )}
      >
        {rank === 1 ? <Crown className="size-4.5" /> : <Medal className="size-4.5" />}
      </div>
    );
  }
  return (
    <div className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold tabular text-muted-foreground">
      {rank}
    </div>
  );
}

function LeaderboardPage() {
  return (
    <div>
      <PageHeader
        title="Leaderboard"
        description="Peringkat diperbarui otomatis setiap ada nilai baru."
      />
      <Tabs defaultValue="individu">
        <TabsList className="mb-4 grid h-11 w-full grid-cols-2 sm:w-80">
          <TabsTrigger value="individu" className="h-9">
            Individu
          </TabsTrigger>
          <TabsTrigger value="kelompok" className="h-9">
            Kelompok
          </TabsTrigger>
        </TabsList>
        <TabsContent value="individu">
          <IndividuBoard />
        </TabsContent>
        <TabsContent value="kelompok">
          <KelompokBoard />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function IndividuBoard() {
  const { peserta, kelompok, kelompokById } = useLookups();
  const { data: nilai } = useSuspenseQuery(nilaiIndividuQuery);
  const [filter, setFilter] = useState("semua");

  const ranked = useMemo(() => {
    const results = peserta.map((p) => ({ p, r: hitungIndividu(p.id, nilai) }));
    return rankBy(
      results,
      (x) => x.r.kumulatif,
      (x) => x.p.nama,
    );
  }, [peserta, nilai]);

  const shown = ranked.filter((x) => filter === "semua" || x.item.p.kelompok_id === filter);
  const anySementara = ranked.some((x) => x.item.r.sementara);

  return (
    <div className="space-y-4">
      <KelompokFilter kelompok={kelompok} value={filter} onChange={setFilter} />
      {anySementara && (
        <p className="rounded-lg bg-warning px-3 py-2 text-sm text-warning-foreground">
          Status <strong>Sementara</strong>: masih ada hari/aspek yang belum lengkap dinilai. Nilai
          kumulatif = jumlah nilai harian (maks {MAX_KUMULATIF}).
        </p>
      )}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border bg-card md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-3">#</th>
              <th className="px-3 py-3">Peserta</th>
              {HARI.map((h) => (
                <th key={h.id} className="px-2 py-3 text-center">
                  {h.short}
                </th>
              ))}
              <th className="px-3 py-3 text-right">Kumulatif</th>
              <th className="px-3 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ item: { p, r }, rank }) => (
              <tr key={p.id} className="border-t">
                <td className="px-3 py-2.5">
                  <RankBadge rank={r.hariDinilai > 0 ? rank : null} />
                </td>
                <td className="px-3 py-2.5">
                  <div className="font-semibold">{p.nama}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.kelas} · {kelompokById.get(p.kelompok_id)?.nama}
                  </div>
                </td>
                {r.harian.map((h) => (
                  <td key={h.hari} className="px-2 py-2.5 text-center tabular">
                    <span className={cn(h.nilai != null && !h.lengkap && "text-warning-foreground underline decoration-dotted")}>
                      {formatNilai(h.nilai)}
                    </span>
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right">
                  <span className="text-lg font-bold tabular">{formatNilai(r.kumulatif)}</span>
                  <span className="text-xs text-muted-foreground"> /{MAX_KUMULATIF}</span>
                </td>
                <td className="px-3 py-2.5">
                  {r.sementara ? (
                    <Badge className="bg-warning text-warning-foreground hover:bg-warning">Sementara</Badge>
                  ) : (
                    <Badge className="bg-success text-success-foreground hover:bg-success">Final</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-2.5 md:hidden">
        {shown.map(({ item: { p, r }, rank }) => (
          <div key={p.id} className="rounded-xl border bg-card p-3.5">
            <div className="flex items-center gap-3">
              <RankBadge rank={r.hariDinilai > 0 ? rank : null} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{p.nama}</div>
                <div className="text-xs text-muted-foreground">
                  {p.kelas} · {kelompokById.get(p.kelompok_id)?.nama}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold tabular leading-none">{formatNilai(r.kumulatif)}</div>
                <div className="mt-1 text-[10px] text-muted-foreground">/{MAX_KUMULATIF}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1">
              {r.harian.map((h, i) => (
                <div key={h.hari} className="rounded-md bg-muted py-1 text-center">
                  <div className="text-[10px] text-muted-foreground">{HARI[i]?.short}</div>
                  <div className={cn("text-sm font-semibold tabular", h.nilai != null && !h.lengkap && "text-warning-foreground")}>
                    {formatNilai(h.nilai, 1)}
                  </div>
                </div>
              ))}
            </div>
            {r.sementara && (
              <Badge className="mt-2 bg-warning text-warning-foreground hover:bg-warning">Sementara</Badge>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function KelompokBoard() {
  const { kelompok } = useLookups();
  const { data: nilai } = useSuspenseQuery(nilaiKelompokQuery);
  const ranked = rankBy(
    kelompok.map((k) => ({ k, r: hitungKelompok(k.id, nilai) })),
    (x) => x.r.nilai ?? -1,
    (x) => x.k.nama,
  );
  const anyScore = ranked.some((x) => x.item.r.nilai != null);

  return (
    <div className="space-y-3">
      {!anyScore && (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          Penilaian kelompok diisi pada Hari Ketiga. Peringkat muncul setelah ada nilai.
        </p>
      )}
      {ranked.map(({ item: { k, r }, rank }) => (
        <div
          key={k.id}
          className={cn(
            "rounded-2xl border bg-card p-4 sm:p-5",
            rank === 1 && r.nilai != null && "border-gold ring-2 ring-gold/50",
          )}
        >
          <div className="flex items-center gap-3">
            {r.nilai != null ? <RankBadge rank={rank} /> : <div className="size-9" />}
            <div className="flex-1">
              <div className="text-lg font-bold">{k.nama}</div>
              <div className="text-xs text-muted-foreground">
                {r.jumlahPenilai} penilai {r.nilai != null && !r.lengkap && "· Sementara"}
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold tabular leading-none">{formatNilai(r.nilai)}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">/10</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ASPEK_KELOMPOK.map((a) => (
              <div key={a.id} className="rounded-lg bg-muted px-3 py-2">
                <div className="text-[11px] text-muted-foreground">{a.label}</div>
                <div className="font-semibold tabular">{formatNilai(r.aspek[a.id])}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
