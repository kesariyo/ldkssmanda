import { cn } from "@/lib/utils";

export function KelompokFilter({
  kelompok,
  value,
  onChange,
}: {
  kelompok: { id: string; nama: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  const opts = [{ id: "semua", nama: "Semua" }, ...kelompok];
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {opts.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            value === o.id
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card hover:bg-secondary",
          )}
        >
          {o.nama}
        </button>
      ))}
    </div>
  );
}
