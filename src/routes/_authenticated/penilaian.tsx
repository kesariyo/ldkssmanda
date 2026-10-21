import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, usePanitia } from "@/components/AppShell";
import { KelompokFilter } from "@/components/KelompokFilter";
import { ScoreDialog, type ScoreValues } from "@/components/ScoreDialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  kelompokQuery,
  nilaiIndividuQuery,
  panitiaQuery,
  pesertaQuery,
} from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import { ASPEK_INDIVIDU, HARI, formatNilai, hitungHarian } from "@/lib/ldks";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/penilaian")({
  head: () => pageHead("Penilaian Individu", "Input nilai harian peserta LDKS per aspek."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(nilaiIndividuQuery),
    ]),
  component: PenilaianPage,
});

function PenilaianPage() {
  const me = usePanitia();
  const qc = useQueryClient();
  const { peserta, kelompok, kelompokById } = useLookups();
  const { data: nilai } = useSuspenseQuery(nilaiIndividuQuery);
  const [hari, setHari] = useState<number>(1);
  const [filter, setFilter] = useState("semua");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  const list = useMemo(
    () =>
      peserta.filter(
        (p) =>
          (filter === "semua" || p.kelompok_id === filter) &&
          p.nama.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [peserta, filter, q],
  );

  const hariRows = useMemo(() => nilai.filter((n) => n.hari === hari), [nilai, hari]);

  const editingPeserta = editing ? peserta.find((p) => p.id === editing) : null;
  const myInitial: ScoreValues = {};
  const averages: Record<string, { avg: number | null; count: number }> = {};
  if (editing) {
    for (const a of ASPEK_INDIVIDU) {
      const rows = hariRows.filter((r) => r.peserta_id === editing && r.aspek === a.id);
      myInitial[a.id] = rows.find((r) => r.penilai_id === me.id)?.nilai ?? null;
      averages[a.id] = {
        avg: rows.length ? rows.reduce((s, r) => s + r.nilai, 0) / rows.length : null,
        count: rows.length,
      };
    }
  }

  async function save(values: ScoreValues) {
    if (!editing) return;
    const upserts = Object.entries(values)
      .filter(([, v]) => v != null)
      .map(([aspek, v]) => ({
        peserta_id: editing,
        hari,
        aspek,
        nilai: v as number,
        penilai_id: me.id,
        updated_at: new Date().toISOString(),
      }));
    const removed = Object.entries(values)
      .filter(([, v]) => v == null)
      .map(([aspek]) => aspek);
    if (upserts.length) {
      const { error } = await supabase
        .from("penilaian_individu")
        .upsert(upserts, { onConflict: "peserta_id,hari,aspek,penilai_id" });
      if (error) {
        toast.error("Gagal menyimpan nilai");
        throw error;
      }
    }
    if (removed.length) {
      await supabase
        .from("penilaian_individu")
        .delete()
        .eq("peserta_id", editing)
        .eq("hari", hari)
        .eq("penilai_id", me.id)
        .in("aspek", removed);
    }
    await qc.invalidateQueries({ queryKey: ["nilai-individu"] });
    toast.success("Nilai tersimpan");
  }

  const hariLabel = HARI.find((h) => h.id === hari)?.label ?? "";

  return (
    <div>
      <PageHeader
        title="Penilaian Individu"
        description="Pilih hari, lalu ketuk nama peserta untuk memberi nilai 1–10 pada 4 aspek."
      />

      <div className="mb-4 grid grid-cols-5 gap-1 rounded-xl bg-secondary p-1">
        {HARI.map((h) => (
          <button
            key={h.id}
            onClick={() => setHari(h.id)}
            className={cn(
              "rounded-lg px-1 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
              hari === h.id ? "bg-primary text-primary-foreground shadow" : "text-secondary-foreground",
            )}
          >
            <span className="sm:hidden">{h.short}</span>
            <span className="hidden sm:inline">{h.label}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama peserta…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-11 pl-9"
          />
        </div>
        <KelompokFilter kelompok={kelompok} value={filter} onChange={setFilter} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => {
          const rows = hariRows.filter((r) => r.peserta_id === p.id);
          const h = hitungHarian(rows, hari);
          const mine = rows.filter((r) => r.penilai_id === me.id);
          const doneByMe = mine.length === ASPEK_INDIVIDU.length;
          return (
            <button
              key={p.id}
              onClick={() => setEditing(p.id)}
              className="rounded-xl border bg-card p-4 text-left shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{p.nama}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {p.kelas} · Sekbid {p.sekbid} · {kelompokById.get(p.kelompok_id)?.nama}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold tabular leading-none">{formatNilai(h.nilai)}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">nilai hari ini</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {ASPEK_INDIVIDU.map((a) => {
                  const my = mine.find((r) => r.aspek === a.id)?.nilai;
                  return (
                    <div key={a.id} className="rounded-lg bg-muted px-2 py-1.5 text-center">
                      <div className="truncate text-[10px] uppercase tracking-wide text-muted-foreground">
                        {a.label}
                      </div>
                      <div className="text-sm font-semibold tabular">
                        {formatNilai(h.aspek[a.id], 1)}
                      </div>
                      <div className="text-[10px] text-muted-foreground">kamu: {my ?? "–"}</div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-2">
                {doneByMe ? (
                  <Badge className="gap-1 bg-success text-success-foreground hover:bg-success">
                    <Check className="size-3" /> Sudah kamu nilai
                  </Badge>
                ) : (
                  <Badge variant="outline">Belum lengkap darimu</Badge>
                )}
                {!h.lengkap && h.nilai != null && (
                  <Badge className="bg-warning text-warning-foreground hover:bg-warning">Sementara</Badge>
                )}
              </div>
            </button>
          );
        })}
        {list.length === 0 && (
          <p className="col-span-full py-10 text-center text-muted-foreground">Peserta tidak ditemukan.</p>
        )}
      </div>

      <ScoreDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editingPeserta?.nama ?? ""}
        description={`${hariLabel} · nilai darimu akan dirata-rata dengan penilai lain`}
        aspects={ASPEK_INDIVIDU}
        initial={myInitial}
        averages={averages}
        onSave={save}
      />
    </div>
  );
}
