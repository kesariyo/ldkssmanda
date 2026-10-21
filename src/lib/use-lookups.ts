import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { kelompokQuery, panitiaQuery, pesertaQuery } from "@/lib/queries";

export function useLookups() {
  const { data: peserta } = useSuspenseQuery(pesertaQuery);
  const { data: kelompok } = useSuspenseQuery(kelompokQuery);
  const { data: panitia } = useSuspenseQuery(panitiaQuery);
  return useMemo(
    () => ({
      peserta,
      kelompok,
      panitia,
      pesertaById: new Map(peserta.map((p) => [p.id, p])),
      kelompokById: new Map(kelompok.map((k) => [k.id, k])),
      panitiaById: new Map(panitia.map((p) => [p.id, p])),
    }),
    [peserta, kelompok, panitia],
  );
}
