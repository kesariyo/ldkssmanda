import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Copy, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { panitiaQuery } from "@/lib/queries";
import { setTemporaryPassword } from "@/lib/accounts.functions";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/akun")({
  head: () => pageHead("Kelola Akun Panitia", "Aktivasi dan reset password akun panitia LDKS."),
  beforeLoad: ({ context }) => {
    if (!context.panitia.is_admin) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(panitiaQuery),
  component: AkunPage,
});

function AkunPage() {
  const qc = useQueryClient();
  const { data: panitia } = useSuspenseQuery(panitiaQuery);
  const setTemp = useServerFn(setTemporaryPassword);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ username: string; tempPassword: string } | null>(null);

  async function generate(id: string) {
    setBusy(id);
    try {
      const res = await setTemp({ data: { panitiaId: id } });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setResult({ username: res.username, tempPassword: res.tempPassword });
      await qc.invalidateQueries({ queryKey: ["panitia"] });
    } catch {
      toast.error("Gagal membuat password sementara");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Kelola Akun Panitia"
        description="Panitia mengaktifkan akun sendiri dengan kode aktivasi. Jika lupa password, buatkan password sementara di sini."
      />
      <div className="overflow-hidden rounded-xl border bg-card">
        {panitia.map((p, i) => (
          <div
            key={p.id}
            className={`flex flex-wrap items-center gap-3 p-4 ${i > 0 ? "border-t" : ""}`}
          >
            <div className="min-w-0 flex-1">
              <div className="font-semibold">
                {p.nama} {p.is_admin && <Badge className="ml-1 bg-gold text-gold-foreground hover:bg-gold">Admin</Badge>}
              </div>
              <div className="text-sm text-muted-foreground">@{p.username}</div>
            </div>
            {p.user_id ? (
              p.must_change_password ? (
                <Badge className="bg-warning text-warning-foreground hover:bg-warning">
                  Menunggu ganti password
                </Badge>
              ) : (
                <Badge className="bg-success text-success-foreground hover:bg-success">Aktif</Badge>
              )
            ) : (
              <Badge variant="outline">Belum aktif</Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={busy === p.id}
              onClick={() => generate(p.id)}
            >
              {busy === p.id ? <Loader2 className="animate-spin" /> : <KeyRound />}
              Password sementara
            </Button>
          </div>
        ))}
      </div>

      <Dialog open={!!result} onOpenChange={(o) => !o && setResult(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Password sementara dibuat</DialogTitle>
            <DialogDescription>
              Berikan langsung ke @{result?.username}. Password ini hanya tampil sekali dan wajib
              diganti saat pertama masuk.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl bg-muted p-4 text-center font-mono text-2xl font-bold tracking-wider">
            {result?.tempPassword}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (result) navigator.clipboard.writeText(result.tempPassword);
                toast.success("Disalin");
              }}
            >
              <Copy /> Salin
            </Button>
            <Button onClick={() => setResult(null)}>Selesai</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
