/** Jabatan yang menandatangani dokumen; nilainya sama dengan role pegawainya. */
export const JABATAN = { BENDAHARA_DINAS: "Bendahara Pengeluaran", ADMIN_DINAS: "Kepala Dinas (Pengguna Anggaran)" } as const;
export type Jabatan = keyof typeof JABATAN;
export const jabatanValid = (x: unknown): x is Jabatan => typeof x === "string" && Object.hasOwn(JABATAN, x);

/** Tanggal mulai untuk pejabat yang sudah ada sebelum masa jabatan dicatat */
export const AWAL_DATA = "2000-01-01";

/** Tanggal yyyy-mm-dd menurut WIB, karena server memakai UTC. */
export const isoWib = (d = new Date()) => new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

export const isoValid = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x);

/** Yang menjabat pada tanggal itu: mulai terakhir yang tidak melewatinya. Sebelum catatan pertama, dipakai catatan pertama. */
export function pejabatPada<T extends { mulai: Date }>(daftar: T[], iso: string): T | undefined {
    const urut = [...daftar].sort((a, b) => a.mulai.getTime() - b.mulai.getTime());
    return urut.findLast((x) => x.mulai.toISOString().slice(0, 10) <= iso) ?? urut[0];
}
