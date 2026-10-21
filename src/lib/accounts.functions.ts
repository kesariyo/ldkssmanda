import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeUsername, usernameToEmail } from "@/lib/ldks";

const passwordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password terlalu panjang");

function safeEqual(a: string, b: string) {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const len = Math.max(x.length, y.length);
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** First-time activation: a registered panitia sets their own password using the event activation code. */
export const activateAccount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        username: z.string().min(3).max(64),
        code: z.string().min(1).max(200),
        password: passwordSchema,
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const expected = process.env["ACTIVATION_CODE"];
    if (!expected) return { ok: false as const, error: "Aktivasi belum disiapkan oleh admin." };
    if (!safeEqual(data.code.trim(), expected.trim())) {
      return { ok: false as const, error: "Kode aktivasi salah." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const username = normalizeUsername(data.username);
    const { data: panitia } = await supabaseAdmin
      .from("panitia")
      .select("id, user_id, is_admin, nama")
      .eq("username", username)
      .maybeSingle();
    if (!panitia) return { ok: false as const, error: "Username tidak terdaftar sebagai panitia." };
    if (panitia.user_id) {
      return {
        ok: false as const,
        error: "Akun ini sudah aktif. Jika lupa password, minta admin membuat password sementara.",
      };
    }
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: usernameToEmail(username),
      password: data.password,
      email_confirm: true,
      user_metadata: { username, nama: panitia.nama },
    });
    if (error || !created.user) {
      console.error("activateAccount createUser", error);
      const msg = /pwned|weak|leaked/i.test(error?.message ?? "")
        ? "Password terlalu umum/pernah bocor. Gunakan password lain."
        : "Gagal mengaktifkan akun. Hubungi admin.";
      return { ok: false as const, error: msg };
    }
    await supabaseAdmin
      .from("panitia")
      .update({ user_id: created.user.id, must_change_password: false })
      .eq("id", panitia.id);
    if (panitia.is_admin) {
      await supabaseAdmin.from("user_roles").insert({ user_id: created.user.id, role: "admin" });
    }
    return { ok: true as const };
  });

function generateTempPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}

/** Admin only: create or reset a panitia account with a one-time temporary password. */
export const setTemporaryPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ panitiaId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) return { ok: false as const, error: "Hanya admin yang bisa melakukan ini." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: panitia } = await supabaseAdmin
      .from("panitia")
      .select("id, user_id, username, nama, is_admin")
      .eq("id", data.panitiaId)
      .maybeSingle();
    if (!panitia) return { ok: false as const, error: "Panitia tidak ditemukan." };

    const tempPassword = generateTempPassword();
    let userId = panitia.user_id;
    if (userId) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: tempPassword,
      });
      if (error) {
        console.error("setTemporaryPassword update", error);
        return { ok: false as const, error: "Gagal mengatur password sementara." };
      }
    } else {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email: usernameToEmail(panitia.username),
        password: tempPassword,
        email_confirm: true,
        user_metadata: { username: panitia.username, nama: panitia.nama },
      });
      if (error || !created.user) {
        console.error("setTemporaryPassword create", error);
        return { ok: false as const, error: "Gagal membuat akun." };
      }
      userId = created.user.id;
      if (panitia.is_admin) {
        await supabaseAdmin.from("user_roles").insert({ user_id: userId, role: "admin" });
      }
    }
    await supabaseAdmin
      .from("panitia")
      .update({ user_id: userId, must_change_password: true })
      .eq("id", panitia.id);
    return { ok: true as const, username: panitia.username, tempPassword };
  });
