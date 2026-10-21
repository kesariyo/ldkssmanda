import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid size-10 place-items-center rounded-xl bg-gold font-extrabold text-gold-foreground shadow-sm",
        className,
      )}
      aria-hidden
    >
      L2
    </div>
  );
}

export function Brand({ subtitle = "Web Master Panitia" }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <BrandMark />
      <div className="leading-tight">
        <div className="text-base font-extrabold tracking-tight">LDKS SMANDA</div>
        <div className="text-xs opacity-75">{subtitle}</div>
      </div>
    </div>
  );
}
