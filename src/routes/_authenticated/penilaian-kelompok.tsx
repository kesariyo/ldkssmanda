import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, usePanitia } from "@/components/AppShell";
import { ScoreDialog, type ScoreValues } from "@/components/ScoreDialog";
import { Badge } from "@/components/ui/badge";
import { kelompokQuery, nilaiKelompokQuery, panitiaQuery, pesertaQuery } from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import { ASPEK_KELOMPOK, formatNilai, hitungKelompok } from "@/lib/ldks";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/penilaian-kelompok")({
  head: () => pageHead("Penilaian Kelompok", "Input nilai kelompok LDKS di hari ketiga."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(nilaiKelompokQuery),
    ]),
  component: PenilaianKelompokPage,
});

function PenilaianKelompokPage() {
  const me = usePanitia();
  const qc = useQueryClient();
  const { kelompok, peserta } = useLookups();
  const { data: nilai } = useSuspenseQuery(nilaiKelompokQuery);
  const [editing, setEditing] = useState<string | null>(null);

  const myInitial: ScoreValues = {};
  const averages: Record<string, { avg: number | null; count: number }> = {};
  if (editing) {
    for (const a of ASPEK_KELOMPOK) {
      const rows = nilai.filter((r) => r.kelompok_id === editing && r.aspek === a.id);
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
        kelompok_id: editing,
        aspek,
        nilai: v as number,
        penilai_id: me.id,
        updated_at: new Date().toISOString(),
      }));
    const removed = Object.entries(values)
      .filter(([, v]) => v == null)
      .map(([a]) => a);
    if (upserts.length) {
      const { error } = await supabase
        .from("penilaian_kelompok")
        .upsert(upserts, { onConflict: "kelompok_id,aspek,penilai_id" });
      if (error) {
        toast.error("Gagal menyimpan nilai");
        throw error;
      }
    }
    if (removed.length) {
      await supabase
        .from("penilaian_kelompok")
        .delete()
        .eq("kelompok_id", editing)
        .eq("penilai_id", me.id)
        .in("aspek", removed);
    }
    await qc.invalidateQueries({ queryKey: ["nilai-kelompok"] });
    toast.success("Nilai kelompok tersimpan");
  }

  return (
    <div>
      <PageHeader
        title="Penilaian Kelompok"
        description="Penilaian keseluruhan kegiatan, cukup diisi sekali."
      />
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-gold bg-warning p-4 text-warning-foreground">
        <CalendarDays className="mt-0.5 size-5 shrink-0" />
        <p className="text-sm">
          <strong>Diisi pada Hari Ketiga.</strong> Nilai mencakup seluruh hari kegiatan. Jika beberapa
          panitia menilai, yang dipakai adalah rata-ratanya.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {kelompok.map((k) => {
          const r = hitungKelompok(k.id, nilai);
          const mine = nilai.filter((n) => n.kelompok_id === k.id && n.penilai_id === me.id);
          const anggota = peserta.filter((p) => p.kelompok_id === k.id).length;
          return (
            <button
              key={k.id}
              onClick={() => setEditing(k.id)}
              className="rounded-2xl border bg-card p-5 text-left shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-bold">{k.nama}</div>
                  <div className="text-xs text-muted-foreground">
                    {anggota} anggota · {r.jumlahPenilai} penilai
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold tabular leading-none">{formatNilai(r.nilai)}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">rata-rata /10</div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ASPEK_KELOMPOK.map((a) => (
                  <div key={a.id} className="rounded-lg bg-muted px-2 py-2 text-center">
                    <div className="truncate text-[10px] uppercase tracking-wide text-muted-foreground">
                      {a.label}
                    </div>
                    <div className="font-semibold tabular">{formatNilai(r.aspek[a.id], 1)}</div>
                    <div className="text-[10px] text-muted-foreground">
                      kamu: {mine.find((m) => m.aspek === a.id)?.nilai ?? "–"}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                {mine.length === ASPEK_KELOMPOK.length ? (
                  <Badge className="bg-success text-success-foreground hover:bg-success">
                    Sudah kamu nilai
                  </Badge>
                ) : (
                  <Badge variant="outline">Ketuk untuk menilai</Badge>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <ScoreDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`Kelompok ${kelompok.find((k) => k.id === editing)?.nama ?? ""}`}
        description="Penilaian kelompok (Hari Ketiga)"
        aspects={ASPEK_KELOMPOK}
        initial={myInitial}
        averages={averages}
        onSave={save}
      />
    </div>
  );
}
