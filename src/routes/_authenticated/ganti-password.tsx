import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, usePanitia } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/ganti-password")({
  head: () => pageHead("Ganti Password", "Ganti password akun panitia LDKS SMANDA."),
  component: GantiPasswordPage,
});

function GantiPasswordPage() {
  const me = usePanitia();
  const router = useRouter();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError("Password baru minimal 8 karakter.");
    if (pw !== confirm) return setError("Konfirmasi password tidak sama.");
    if (pw === current) return setError("Password baru harus berbeda.");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: pw, current_password: current });
    if (error) {
      setLoading(false);
      setError(
        /current|invalid|incorrect/i.test(error.message)
          ? "Password saat ini salah."
          : /pwned|weak|leaked/i.test(error.message)
            ? "Password terlalu umum/pernah bocor. Pilih yang lain."
            : "Gagal mengganti password.",
      );
      return;
    }
    await supabase.rpc("clear_must_change_password");
    setLoading(false);
    toast.success("Password berhasil diganti");
    await router.invalidate();
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="mx-auto max-w-md">
      <PageHeader
        title="Ganti Password"
        description={
          me.must_change_password
            ? "Kamu masuk dengan password sementara. Buat password baru dulu untuk melanjutkan."
            : "Perbarui password akunmu."
        }
      />
      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border bg-card p-5">
        <div className="space-y-2">
          <Label htmlFor="current">
            {me.must_change_password ? "Password sementara" : "Password saat ini"}
          </Label>
          <Input
            id="current"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pw">Password baru</Label>
          <Input
            id="pw"
            type="password"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            required
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Ulangi password baru</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className="h-11"
          />
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="h-11 w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          Simpan password
        </Button>
      </form>
    </div>
  );
}
