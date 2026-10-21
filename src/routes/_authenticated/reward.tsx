import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Gift, Loader2, Mic, Search, Trophy } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/AppShell";
import { KelompokFilter } from "@/components/KelompokFilter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { kelompokQuery, panitiaQuery, pesertaQuery, transaksiQuery } from "@/lib/queries";
import { useLookups } from "@/lib/use-lookups";
import { REWARD_AKTIF, REWARD_DEBAT, formatGC } from "@/lib/ldks";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/reward")({
  head: () => pageHead("Reward Gold Coin", "Tambah GC untuk peserta aktif dan pemenang debat."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pesertaQuery),
      context.queryClient.ensureQueryData(kelompokQuery),
      context.queryClient.ensureQueryData(panitiaQuery),
      context.queryClient.ensureQueryData(transaksiQuery),
    ]),
  component: RewardPage,
});

const KETERANGAN_AKTIF = ["Bertanya saat materi", "Ikut materi", "Ikut senam", "Ikut debat"];

function RewardPage() {
  const qc = useQueryClient();
  const { peserta, kelompok, kelompokById } = useLookups();
  const { data: transaksi } = useSuspenseQuery(transaksiQuery);
  const [filter, setFilter] = useState("semua");
  const [q, setQ] = useState("");
  const [ket, setKet] = useState<string>("Bertanya saat materi");
  const [busy, setBusy] = useState<string | null>(null);

  const list = useMemo(
    () =>
      peserta.filter(
        (p) =>
          (filter === "semua" || p.kelompok_id === filter) &&
          p.nama.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [peserta, filter, q],
  );

  const countAktif = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of transaksi) {
      if (t.jenis === "reward_aktif" && !t.dibatalkan && t.peserta_id) {
        m.set(t.peserta_id, (m.get(t.peserta_id) ?? 0) + 1);
      }
    }
    return m;
  }, [transaksi]);

  async function give(jenis: "reward_aktif" | "reward_debat", target: string, label: string) {
    setBusy(target);
    const { error } = await supabase.rpc("beri_reward", {
      p_jenis: jenis,
      p_kelompok_id: jenis === "reward_debat" ? target : "",
      p_peserta_id: jenis === "reward_aktif" ? target : (null as unknown as string),
      p_keterangan: jenis === "reward_aktif" ? ket : "Pemenang debat",
    });
    setBusy(null);
    if (error) {
      toast.error("Gagal menambah reward");
      return;
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["saldo"] }),
      qc.invalidateQueries({ queryKey: ["transaksi"] }),
    ]);
    toast.success(
      `+${formatGC(jenis === "reward_aktif" ? REWARD_AKTIF : REWARD_DEBAT)} untuk ${label}`,
    );
  }

  return (
    <div>
      <PageHeader
        title="Reward Gold Coin"
        description="Tanpa scan QR. GC langsung masuk ke saldo kelompok."
      />
      <Tabs defaultValue="aktif">
        <TabsList className="mb-4 grid h-11 w-full grid-cols-2 sm:w-96">
          <TabsTrigger value="aktif" className="h-9">
            Peserta Aktif +{REWARD_AKTIF}
          </TabsTrigger>
          <TabsTrigger value="debat" className="h-9">
            Pemenang Debat +{REWARD_DEBAT}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="aktif" className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-medium">Alasan</div>
            <div className="flex flex-wrap gap-2">
              {KETERANGAN_AKTIF.map((k) => (
                <button
                  key={k}
                  onClick={() => setKet(k)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm",
                    ket === k ? "border-gold bg-gold text-gold-foreground" : "bg-card",
                  )}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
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
          <div className="grid gap-2 sm:grid-cols-2">
            {list.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{p.nama}</div>
                  <div className="text-xs text-muted-foreground">
                    {kelompokById.get(p.kelompok_id)?.nama} · aktif {countAktif.get(p.id) ?? 0}×
                  </div>
                </div>
                <Button
                  className="h-10 bg-gold text-gold-foreground hover:bg-gold/90"
                  disabled={busy === p.id}
                  onClick={() => give("reward_aktif", p.id, p.nama)}
                >
                  {busy === p.id ? <Loader2 className="animate-spin" /> : <Mic />}+{REWARD_AKTIF}
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="debat">
          <p className="mb-4 text-sm text-muted-foreground">
            Pilih kelompok pemenang debat. Setiap kemenangan menambah {formatGC(REWARD_DEBAT)}.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {kelompok.map((k) => {
              const wins = transaksi.filter(
                (t) => t.jenis === "reward_debat" && !t.dibatalkan && t.kelompok_id === k.id,
              ).length;
              return (
                <button
                  key={k.id}
                  disabled={busy === k.id}
                  onClick={() => give("reward_debat", k.id, `Kelompok ${k.nama}`)}
                  className="flex items-center gap-4 rounded-2xl border bg-card p-5 text-left shadow-sm transition-shadow hover:shadow-md disabled:opacity-60"
                >
                  <div className="grid size-12 place-items-center rounded-xl bg-gold text-gold-foreground">
                    {busy === k.id ? <Loader2 className="animate-spin" /> : <Trophy />}
                  </div>
                  <div className="flex-1">
                    <div className="text-lg font-bold">{k.nama}</div>
                    <div className="text-xs text-muted-foreground">Menang debat {wins}×</div>
                  </div>
                  <div className="flex items-center gap-1 font-bold text-primary">
                    <Gift className="size-4" />+{REWARD_DEBAT}
                  </div>
                </button>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
