import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { useLiveUpdates } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });

    const { data: panitia } = await supabase
      .from("panitia")
      .select("id, username, nama, is_admin, must_change_password")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (!panitia) {
      await supabase.auth.signOut();
      throw redirect({ to: "/auth" });
    }
    if (panitia.must_change_password && location.pathname !== "/ganti-password") {
      throw redirect({ to: "/ganti-password" });
    }
    return { panitia };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  useLiveUpdates();
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
