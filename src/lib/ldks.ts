// Pure LDKS rules: days, aspects, scoring and pricing. No I/O here so it stays testable.

export const HARI = [
  { id: 1, label: "Pra-LDKS", short: "Pra" },
  { id: 2, label: "Hari Pertama", short: "H1" },
  { id: 3, label: "Hari Kedua", short: "H2" },
  { id: 4, label: "Hari Ketiga", short: "H3" },
  { id: 5, label: "Pasca-LDKS", short: "Pasca" },
] as const;

export const ASPEK_INDIVIDU = [
  { id: "perilaku", label: "Perilaku" },
  { id: "kerapihan", label: "Kerapihan" },
  { id: "keaktifan", label: "Keaktifan" },
  { id: "kelengkapan", label: "Kelengkapan" },
] as const;

export const ASPEK_KELOMPOK = [
  { id: "kelengkapan", label: "Kelengkapan" },
  { id: "kerapihan", label: "Kerapihan" },
  { id: "kreativitas", label: "Kreativitas" },
  { id: "kekompakan", label: "Kekompakan" },
] as const;

export type AspekIndividu = (typeof ASPEK_INDIVIDU)[number]["id"];
export type AspekKelompok = (typeof ASPEK_KELOMPOK)[number]["id"];

export const NILAI_MIN = 1;
export const NILAI_MAX = 10;
export const MAX_KUMULATIF = HARI.length * NILAI_MAX; // 50
export const REWARD_AKTIF = 30;
export const REWARD_DEBAT = 100;
export const SALDO_AWAL = 9000;

const LOGIN_DOMAIN = "panitia.ldks-smanda.id";

export function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

export function usernameToEmail(username: string) {
  return `${normalizeUsername(username)}@${LOGIN_DOMAIN}`;
}

export function formatGC(n: number) {
  return `${new Intl.NumberFormat("id-ID").format(n)} GC`;
}

export function formatNilai(n: number | null | undefined, digits = 2) {
  if (n == null) return "–";
  return n.toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

function mean(values: number[]) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

// ---------- Individual scoring ----------

export type NilaiIndividuRow = {
  peserta_id: string;
  hari: number;
  aspek: string;
  nilai: number;
  penilai_id: string;
};

export type HarianResult = {
  hari: number;
  /** Average of the scored aspects (each aspect = average across penilai). null if nothing scored. */
  nilai: number | null;
  /** True when all 4 aspects have at least one score. */
  lengkap: boolean;
  aspek: Record<string, number | null>;
};

export type IndividuResult = {
  peserta_id: string;
  harian: HarianResult[];
  /** Sum of daily scores for days that have been scored (max 50). */
  kumulatif: number;
  hariDinilai: number;
  /** True while any of the 5 days is not fully scored. */
  sementara: boolean;
};

export function hitungHarian(rows: NilaiIndividuRow[], hari: number): HarianResult {
  const aspek: Record<string, number | null> = {};
  for (const a of ASPEK_INDIVIDU) {
    aspek[a.id] = mean(rows.filter((r) => r.hari === hari && r.aspek === a.id).map((r) => r.nilai));
  }
  const terisi = Object.values(aspek).filter((v): v is number => v != null);
  return {
    hari,
    nilai: mean(terisi),
    lengkap: terisi.length === ASPEK_INDIVIDU.length,
    aspek,
  };
}

export function hitungIndividu(pesertaId: string, allRows: NilaiIndividuRow[]): IndividuResult {
  const rows = allRows.filter((r) => r.peserta_id === pesertaId);
  const harian = HARI.map((h) => hitungHarian(rows, h.id));
  const dinilai = harian.filter((h) => h.nilai != null);
  return {
    peserta_id: pesertaId,
    harian,
    kumulatif: dinilai.reduce((s, h) => s + (h.nilai ?? 0), 0),
    hariDinilai: dinilai.length,
    sementara: harian.some((h) => !h.lengkap),
  };
}

export function rankBy<T>(items: T[], score: (t: T) => number, tie: (t: T) => string) {
  const sorted = [...items].sort((a, b) => score(b) - score(a) || tie(a).localeCompare(tie(b)));
  let lastScore: number | null = null;
  let lastRank = 0;
  return sorted.map((item, i) => {
    const s = Math.round(score(item) * 1000) / 1000;
    const rank = lastScore !== null && s === lastScore ? lastRank : i + 1;
    lastScore = s;
    lastRank = rank;
    return { item, rank };
  });
}

// ---------- Group scoring ----------

export type NilaiKelompokRow = {
  kelompok_id: string;
  aspek: string;
  nilai: number;
  penilai_id: string;
};

export type KelompokResult = {
  kelompok_id: string;
  aspek: Record<string, number | null>;
  /** Average of the 4 aspects (25% each). */
  nilai: number | null;
  lengkap: boolean;
  jumlahPenilai: number;
};

export function hitungKelompok(kelompokId: string, allRows: NilaiKelompokRow[]): KelompokResult {
  const rows = allRows.filter((r) => r.kelompok_id === kelompokId);
  const aspek: Record<string, number | null> = {};
  for (const a of ASPEK_KELOMPOK) {
    aspek[a.id] = mean(rows.filter((r) => r.aspek === a.id).map((r) => r.nilai));
  }
  const terisi = Object.values(aspek).filter((v): v is number => v != null);
  return {
    kelompok_id: kelompokId,
    aspek,
    nilai: mean(terisi),
    lengkap: terisi.length === ASPEK_KELOMPOK.length,
    jumlahPenilai: new Set(rows.map((r) => r.penilai_id)).size,
  };
}

// ---------- Shop ----------

export type Barang = { id: string; nama: string; harga: number; satuan: string };

export function hitungTotalBelanja(cart: Record<string, number>, barang: Barang[]) {
  return barang.reduce((sum, b) => sum + b.harga * Math.max(0, cart[b.id] ?? 0), 0);
}

export const SATUAN_LABEL: Record<string, string> = {
  pcs: "/pcs",
  kelompok: "/kelompok",
  orang: "/orang",
};

export const JENIS_TRANSAKSI: Record<string, string> = {
  belanja: "Belanja",
  reward_aktif: "Reward Peserta Aktif",
  reward_debat: "Reward Pemenang Debat",
  refund: "Refund Belanja",
  batal_reward: "Pembatalan Reward",
};

export const QR_PREFIX = "LDKS-SMANDA:";
export function parseQrPayload(text: string) {
  const t = text.trim();
  if (!t.startsWith(QR_PREFIX)) return null;
  const token = t.slice(QR_PREFIX.length);
  return /^[0-9a-f-]{36}$/i.test(token) ? token : null;
}
