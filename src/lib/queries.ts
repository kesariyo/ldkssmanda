import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

async function unwrap<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

export const pesertaQuery = queryOptions({
  queryKey: ["peserta"],
  queryFn: () =>
    unwrap(
      supabase.from("peserta").select("id, no, nama, kelas, sekbid, kelompok_id").order("no"),
    ),
  staleTime: 5 * 60_000,
});

export const kelompokQuery = queryOptions({
  queryKey: ["kelompok"],
  queryFn: () =>
    unwrap(supabase.from("kelompok").select("id, nama, urutan, saldo_awal, qr_token").order("urutan")),
  staleTime: 5 * 60_000,
});

export const saldoQuery = queryOptions({
  queryKey: ["saldo"],
  queryFn: async () => {
    const rows = await unwrap(
      supabase.from("kelompok_saldo").select("id, nama, urutan, saldo_awal, saldo").order("urutan"),
    );
    return rows.map((r) => ({
      id: r.id ?? "",
      nama: r.nama ?? "",
      urutan: r.urutan ?? 0,
      saldo_awal: r.saldo_awal ?? 0,
      saldo: r.saldo ?? 0,
    }));
  },
});

export const barangQuery = queryOptions({
  queryKey: ["barang"],
  queryFn: () =>
    unwrap(supabase.from("barang").select("id, nama, harga, satuan, urutan").order("urutan")),
  staleTime: 5 * 60_000,
});

export const panitiaQuery = queryOptions({
  queryKey: ["panitia"],
  queryFn: () =>
    unwrap(
      supabase
        .from("panitia")
        .select("id, no, username, nama, is_admin, user_id, must_change_password")
        .order("no"),
    ),
});

export const nilaiIndividuQuery = queryOptions({
  queryKey: ["nilai-individu"],
  queryFn: () =>
    unwrap(
      supabase
        .from("penilaian_individu")
        .select("id, peserta_id, hari, aspek, nilai, penilai_id")
        .range(0, 9999),
    ),
});

export const nilaiKelompokQuery = queryOptions({
  queryKey: ["nilai-kelompok"],
  queryFn: () =>
    unwrap(
      supabase.from("penilaian_kelompok").select("id, kelompok_id, aspek, nilai, penilai_id"),
    ),
});

export const transaksiQuery = queryOptions({
  queryKey: ["transaksi"],
  queryFn: () =>
    unwrap(
      supabase
        .from("transaksi")
        .select(
          "id, kelompok_id, jenis, jumlah, keterangan, peserta_id, ref_id, dibatalkan, dibuat_oleh, created_at, transaksi_item(id, nama_barang, harga, qty, subtotal)",
        )
        .order("created_at", { ascending: false })
        .range(0, 1999),
    ),
});

/** Live updates: refresh scores, balances and history whenever any panitia changes them. */
export function useLiveUpdates() {
  const qc = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel("ldks-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "penilaian_individu" }, () =>
        qc.invalidateQueries({ queryKey: ["nilai-individu"] }),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "penilaian_kelompok" }, () =>
        qc.invalidateQueries({ queryKey: ["nilai-kelompok"] }),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "transaksi" }, () => {
        qc.invalidateQueries({ queryKey: ["transaksi"] });
        qc.invalidateQueries({ queryKey: ["saldo"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);
}
