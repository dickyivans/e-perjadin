const xml = (s: string) => new DOMParser().parseFromString(s, "text/xml");

/** Membaca teks sel lembar pertama berkas .xlsx di browser. Kolom kosong menjadi "". */
export async function bacaXlsx(berkas: Blob): Promise<string[][]> {
    const buf = await berkas.arrayBuffer();
    const v = new DataView(buf);
    let akhir = buf.byteLength - 22;
    while (akhir >= 0 && v.getUint32(akhir, true) !== 0x06054b50) akhir--;
    if (akhir < 0) throw new Error("Bukan berkas .xlsx");

    const ambil = new Map<string, () => Promise<string>>();
    let p = v.getUint32(akhir + 16, true);
    for (let i = v.getUint16(akhir + 10, true); i > 0; i--) {
        const [metode, ukuran, nama, ekstra, komentar, awal] = [v.getUint16(p + 10, true), v.getUint32(p + 20, true), v.getUint16(p + 28, true), v.getUint16(p + 30, true), v.getUint16(p + 32, true), v.getUint32(p + 42, true)];
        ambil.set(new TextDecoder().decode(new Uint8Array(buf, p + 46, nama)), () => {
            const mulai = awal + 30 + v.getUint16(awal + 26, true) + v.getUint16(awal + 28, true);
            const isi = new Blob([new Uint8Array(buf, mulai, ukuran)]);
            return metode ? new Response(isi.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() : isi.text();
        });
        p += 46 + nama + ekstra + komentar;
    }
    const lembar = await ambil.get("xl/worksheets/sheet1.xml")?.();
    if (!lembar) throw new Error("Lembar pertama tidak ditemukan");
    const teks = [...xml((await ambil.get("xl/sharedStrings.xml")?.()) ?? "<sst/>").getElementsByTagName("si")].map((s) => s.textContent ?? "");
    return [...xml(lembar).getElementsByTagName("row")].map((r) => {
        const baris: string[] = [];
        for (const c of r.getElementsByTagName("c")) {
            const kolom = [...(c.getAttribute("r") ?? "A1").replace(/\d/g, "")].reduce((n, h) => n * 26 + h.charCodeAt(0) - 64, 0) - 1;
            const isi = c.textContent ?? "";
            baris[kolom] = c.getAttribute("t") === "s" ? teks[Number(isi)] ?? "" : isi;
        }
        return Array.from(baris, (s) => s ?? "");
    });
}
