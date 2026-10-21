import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { NILAI_MAX, NILAI_MIN } from "@/lib/ldks";
import { cn } from "@/lib/utils";

export type ScoreValues = Record<string, number | null>;

const NUMBERS = Array.from({ length: NILAI_MAX - NILAI_MIN + 1 }, (_, i) => NILAI_MIN + i);

export function ScoreDialog({
  open,
  onOpenChange,
  title,
  description,
  aspects,
  initial,
  averages,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  aspects: readonly { id: string; label: string }[];
  initial: ScoreValues;
  averages?: Record<string, { avg: number | null; count: number }>;
  onSave: (values: ScoreValues) => Promise<void>;
}) {
  const [values, setValues] = useState<ScoreValues>(initial);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setValues(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function save() {
    setSaving(true);
    try {
      await onSave(values);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-5">
          {aspects.map((a) => {
            const v = values[a.id] ?? null;
            const avg = averages?.[a.id];
            return (
              <div key={a.id}>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <div className="font-semibold">{a.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {avg && avg.count > 0
                      ? `Rata-rata ${avg.avg?.toFixed(2)} dari ${avg.count} penilai`
                      : "Belum ada nilai"}
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                  {NUMBERS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setValues((s) => ({ ...s, [a.id]: s[a.id] === n ? null : n }))}
                      className={cn(
                        "h-11 rounded-lg border text-base font-semibold tabular transition-colors",
                        v === n
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-card hover:bg-secondary",
                      )}
                      aria-pressed={v === n}
                      aria-label={`${a.label} ${n}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground">
            Ketuk angka yang sama lagi untuk menghapus nilaimu pada aspek itu.
          </p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            Simpan nilai
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
