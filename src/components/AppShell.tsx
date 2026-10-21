import {
  getRouteApi,
  Link,
  useNavigate,
  useRouterState,
  type LinkProps,
} from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  ClipboardCheck,
  Gift,
  History,
  Home,
  KeyRound,
  LogOut,
  Menu,
  QrCode,
  ScanLine,
  ShieldCheck,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/Brand";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const routeApi = getRouteApi("/_authenticated");

type NavItem = {
  to: NonNullable<LinkProps["to"]>;
  label: string;
  icon: LucideIcon;
  admin?: boolean;
};

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Beranda", icon: Home },
  { to: "/penilaian", label: "Nilai Individu", icon: ClipboardCheck },
  { to: "/penilaian-kelompok", label: "Nilai Kelompok", icon: Users },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/belanja", label: "Belanja (Scan QR)", icon: ScanLine },
  { to: "/reward", label: "Reward GC", icon: Gift },
  { to: "/riwayat", label: "Riwayat Transaksi", icon: History },
  { to: "/kelompok", label: "Kelompok & QR", icon: QrCode },
  { to: "/akun", label: "Kelola Akun", icon: ShieldCheck, admin: true },
  { to: "/ganti-password", label: "Ganti Password", icon: KeyRound },
];

const BOTTOM: NavItem[] = [
  { to: "/dashboard", label: "Beranda", icon: Home },
  { to: "/penilaian", label: "Nilai", icon: ClipboardCheck },
  { to: "/belanja", label: "Scan", icon: ScanLine },
  { to: "/leaderboard", label: "Peringkat", icon: Trophy },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { panitia } = routeApi.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const items = NAV.filter((n) => !n.admin || panitia.is_admin);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const navList = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname === item.to;
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4.5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const userBox = (
    <div className="rounded-xl bg-sidebar-accent p-3 text-sidebar-accent-foreground">
      <div className="truncate text-sm font-semibold">{panitia.nama}</div>
      <div className="truncate text-xs opacity-75">
        @{panitia.username}
        {panitia.is_admin && " · Admin"}
      </div>
      <button
        onClick={signOut}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-sidebar px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-border"
      >
        <LogOut className="size-4" /> Keluar
      </button>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-sidebar p-5 text-sidebar-foreground lg:flex">
        <Brand />
        <div className="flex-1">{navList()}</div>
        {userBox}
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-3 text-navy-foreground shadow-md lg:hidden">
        <Brand />
        <button
          onClick={() => setOpen(true)}
          className="grid size-10 place-items-center rounded-lg bg-navy-soft"
          aria-label="Buka menu"
        >
          <Menu className="size-5" />
        </button>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-72 flex-col gap-5 border-sidebar-border bg-sidebar p-5 text-sidebar-foreground">
          <SheetHeader className="p-0">
            <SheetTitle className="text-sidebar-foreground">Menu</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto">{navList(() => setOpen(false))}</div>
          {userBox}
        </SheetContent>
      </Sheet>

      <main className="min-w-0 flex-1 pb-24 lg:pb-10">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {BOTTOM.map((item) => {
            const active = pathname === item.to;
            const Icon = item.icon;
            const isScan = item.to === "/belanja";
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 text-[11px] font-medium",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid place-items-center rounded-full",
                    isScan ? "-mt-5 size-12 bg-gold text-gold-foreground shadow-lg" : "size-7",
                    active && !isScan && "bg-secondary",
                  )}
                >
                  <Icon className={isScan ? "size-6" : "size-5"} />
                </span>
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => setOpen(true)}
            className="flex flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground"
          >
            <span className="grid size-7 place-items-center">
              <Menu className="size-5" />
            </span>
            Lainnya
          </button>
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function usePanitia() {
  return routeApi.useRouteContext().panitia;
}
