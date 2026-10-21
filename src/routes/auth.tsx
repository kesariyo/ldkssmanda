import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AuthLayout } from "@/components/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usernameToEmail } from "@/lib/ldks";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk Panitia — LDKS SMANDA" },
      { name: "description", content: "Masuk dengan akun panitia LDKS SMANDA." },
      { property: "og:title", content: "Masuk Panitia — LDKS SMANDA" },
      { property: "og:description", content: "Masuk dengan akun panitia LDKS SMANDA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username),
      password,
    });
    setLoading(false);
    if (error) {
      setError("Username atau password salah, atau akun belum diaktifkan.");
      return;
    }
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <AuthLayout
      title="Masuk Panitia"
      description="Gunakan username panitia yang terdaftar."
      footer={
        <>
          Belum pernah masuk?{" "}
          <Link to="/aktivasi" className="font-semibold text-gold underline-offset-4 hover:underline">
            Aktivasi akun
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="nama.panitia"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          Masuk
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Lupa password? Minta admin (Ketuplak / IT) membuatkan password sementara.
        </p>
      </form>
    </AuthLayout>
  );
}
