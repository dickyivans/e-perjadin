const UMUR_MS = 60_000; // samakan dengan staleTimes.dynamic di next.config.ts
const simpanan = new Map<string, { waktu: number; data: Promise<unknown> }>();
let versiTerakhir: number | undefined;

/** GET JSON dari browser; jawaban yang berhasil dipakai ulang selama 60 detik. */
export function ambil<T>(url: string): Promise<T> {
    const lama = simpanan.get(url);
    if (lama && Date.now() - lama.waktu < UMUR_MS) return lama.data as Promise<T>;

    const data = fetch(url).then((res) => {
        if (!res.ok) throw new Error(`${url} gagal (${res.status})`);
        return res.json();
    });
    const baru = { waktu: Date.now(), data };
    simpanan.set(url, baru);
    data.catch(() => { if (simpanan.get(url) === baru) simpanan.delete(url); });
    return data;
}

export function kosongkanCache() {
    simpanan.clear();
}

/** Layout dirender ulang server setiap ada data yang disimpan, jadi versi baru berarti cache ini basi. */
export function sesuaikanVersi(versi: number) {
    if (versiTerakhir !== undefined && versiTerakhir !== versi) kosongkanCache();
    versiTerakhir = versi;
}
