import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AuthLayout } from "@/components/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { activateAccount } from "@/lib/accounts.functions";
import { usernameToEmail } from "@/lib/ldks";

export const Route = createFileRoute("/aktivasi")({
  head: () => ({
    meta: [
      { title: "Aktivasi Akun Panitia — LDKS SMANDA" },
      { name: "description", content: "Aktifkan akun panitia LDKS SMANDA dan buat password sendiri." },
      { property: "og:title", content: "Aktivasi Akun Panitia — LDKS SMANDA" },
      {
        property: "og:description",
        content: "Aktifkan akun panitia LDKS SMANDA dan buat password sendiri.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ActivationPage,
});

function ActivationPage() {
  const navigate = useNavigate();
  const activate = useServerFn(activateAccount);
  const [form, setForm] = useState({ username: "", code: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8) return setError("Password minimal 8 karakter.");
    if (form.password !== form.confirm) return setError("Konfirmasi password tidak sama.");
    setLoading(true);
    try {
      const res = await activate({
        data: { username: form.username, code: form.code, password: form.password },
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: usernameToEmail(form.username),
        password: form.password,
      });
      if (error) {
        setError("Akun aktif, silakan masuk dari halaman login.");
        return;
      }
      navigate({ to: "/dashboard", replace: true });
    } catch {
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Aktivasi Akun"
      description="Masukkan username panitia, kode aktivasi dari admin, lalu buat password milikmu sendiri."
      footer={
        <>
          Sudah aktif?{" "}
          <Link to="/auth" className="font-semibold text-gold underline-offset-4 hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username">Username panitia</Label>
          <Input
            id="username"
            autoCapitalize="none"
            autoComplete="username"
            placeholder="nama.panitia"
            value={form.username}
            onChange={set("username")}
            required
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="code">Kode aktivasi</Label>
          <Input
            id="code"
            autoComplete="off"
            value={form.code}
            onChange={set("code")}
            required
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password baru</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
            required
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">Minimal 8 karakter, jangan pakai password umum.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Ulangi password</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={set("confirm")}
            required
            className="h-11"
          />
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="h-11 w-full text-base" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          Aktifkan & Masuk
        </Button>
      </form>
    </AuthLayout>
  );
}
