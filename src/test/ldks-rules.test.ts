import { describe, expect, it } from "vitest";
import {
  MAX_KUMULATIF,
  REWARD_AKTIF,
  REWARD_DEBAT,
  SALDO_AWAL,
  hitungIndividu,
  hitungKelompok,
  hitungTotalBelanja,
  parseQrPayload,
  usernameToEmail,
  type NilaiIndividuRow,
} from "@/lib/ldks";

const aspek = ["perilaku", "kerapihan", "keaktifan", "kelengkapan"];
const fullDay = (hari: number, nilai: number, penilai = "a"): NilaiIndividuRow[] =>
  aspek.map((a) => ({ peserta_id: "p1", hari, aspek: a, nilai, penilai_id: penilai }));

describe("nilai individu", () => {
  it("averages conflicting scores from several panitia per aspect", () => {
    const rows: NilaiIndividuRow[] = [
      ...fullDay(1, 8, "a"),
      { peserta_id: "p1", hari: 1, aspek: "perilaku", nilai: 6, penilai_id: "b" },
    ];
    const r = hitungIndividu("p1", rows);
    // perilaku avg (8+6)/2 = 7, others 8 → daily (7+8+8+8)/4 = 7.75
    expect(r.harian[0]?.aspek["perilaku"]).toBe(7);
    expect(r.harian[0]?.nilai).toBe(7.75);
  });

  it("cumulative is the sum of daily scores, max 50 with five complete days", () => {
    const rows = [1, 2, 3, 4, 5].flatMap((h) => fullDay(h, 10));
    const r = hitungIndividu("p1", rows);
    expect(r.kumulatif).toBe(50);
    expect(MAX_KUMULATIF).toBe(50);
    expect(r.sementara).toBe(false);
  });

  it("is provisional (sementara) while a day is not fully scored", () => {
    const r = hitungIndividu("p1", [...fullDay(1, 8), ...fullDay(2, 6)]);
    expect(r.kumulatif).toBe(14);
    expect(r.hariDinilai).toBe(2);
    expect(r.sementara).toBe(true);
  });
});

describe("nilai kelompok", () => {
  it("weights the 4 aspects equally (25% each)", () => {
    const r = hitungKelompok("k", [
      { kelompok_id: "k", aspek: "kelengkapan", nilai: 10, penilai_id: "a" },
      { kelompok_id: "k", aspek: "kerapihan", nilai: 8, penilai_id: "a" },
      { kelompok_id: "k", aspek: "kreativitas", nilai: 6, penilai_id: "a" },
      { kelompok_id: "k", aspek: "kekompakan", nilai: 4, penilai_id: "a" },
    ]);
    expect(r.nilai).toBe(7);
    expect(r.lengkap).toBe(true);
  });
});

describe("gold coin", () => {
  const barang = [
    { id: "kipas", nama: "Kipas", harga: 500, satuan: "pcs" },
    { id: "makan", nama: "Makan 1 kali", harga: 700, satuan: "kelompok" },
    { id: "asuransi", nama: "Asuransi", harga: 350, satuan: "orang" },
    { id: "snack", nama: "Snack", harga: 80, satuan: "pcs" },
  ];

  it("totals the cart by price x quantity", () => {
    expect(hitungTotalBelanja({ kipas: 2, makan: 1, asuransi: 7, snack: 3 }, barang)).toBe(
      1000 + 700 + 2450 + 240,
    );
  });

  it("uses the agreed starting balance and rewards", () => {
    expect(SALDO_AWAL).toBe(9000);
    expect(REWARD_AKTIF).toBe(30);
    expect(REWARD_DEBAT).toBe(100);
  });

  it("only accepts LDKS group QR codes", () => {
    expect(parseQrPayload("LDKS-SMANDA:3f2b6c1e-0a4d-4c8e-9b7a-1d2e3f4a5b6c")).toBe(
      "3f2b6c1e-0a4d-4c8e-9b7a-1d2e3f4a5b6c",
    );
    expect(parseQrPayload("https://example.com")).toBeNull();
  });
});

describe("login", () => {
  it("maps a username to its login identity case-insensitively", () => {
    expect(usernameToEmail(" Raka.Aditya ")).toBe(usernameToEmail("raka.aditya"));
  });
});
