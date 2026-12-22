// Jalankan: node --test lib/persiapan.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { catatanPersiapan, hitungPersiapan, periksaPersiapan, VERIFIKASI, verifikasiLolos } from "./persiapan.ts";

const barang = [
    { uraian: "Makanan Rapat", satuan: "Porsi", volume: 60, harga: 45000, ppn: 0, hargaTayang: [45000, 51000, 54000] },
    { uraian: "Snack Rapat", satuan: "Porsi", volume: 60, harga: 15000, ppn: 0, hargaTayang: [15000, 17500, 20000] },
];
const isi = { paguPaket: 3600000, barang, penyedia: ["A", "B", "C"], terpilih: 0 };

test("total mengikuti contoh berita acara", () => {
    const { data } = periksaPersiapan(isi);
    const h = hitungPersiapan(data);
    assert.deepEqual([h.total, h.penyedia, h.termurah], [3600000, [3600000, 4110000, 4440000], 0]);
    assert.deepEqual(hitungPersiapan({ barang: [{ volume: 40, harga: 3000, ppn: 11, hargaTayang: [] }], penyedia: [] }).barang[0], { ppn: 13200, jumlah: 133200 });
});

test("penyedia yang barangnya tidak lengkap tidak ikut dibandingkan", () => {
    const { data } = periksaPersiapan({ ...isi, barang: [barang[0], { ...barang[1], hargaTayang: [0, 17500, 20000] }] });
    assert.deepEqual([hitungPersiapan(data).penyedia[0], hitungPersiapan(data).termurah], [null, 1]);
});

test("isian salah ditolak", () => {
    const ganti = (x) => ({ ...isi, barang: [{ ...barang[0], ...x }] });
    for (const x of [
        null, {}, { ...isi, barang: [] }, { ...isi, paguPaket: 3599999 }, { ...isi, paguPaket: "x" }, { ...isi, batasWaktu: "2026-02-30" }, { ...isi, surat: { ba: { tanggal: "kemarin" } } },
        ganti({ uraian: " " }), ganti({ satuan: "" }), ganti({ volume: 0 }), ganti({ harga: "abc" }), ganti({ ppn: -1 }), ganti({ tautan: "javascript:alert(1)" }), ganti({ hargaTayang: [-1] }),
    ]) assert.ok(periksaPersiapan(x).error, JSON.stringify(x));
});

test("jawaban di luar pilihan dikosongkan dan hasil tidak dianggap lolos", () => {
    const { data } = periksaPersiapan({ ...isi, terpilih: 9, verifikasi: ["Lulus"], kertasKerja: { spekLengkap: "Ya", asing: "x" } });
    assert.deepEqual([data.terpilih, data.verifikasi[0], data.kertasKerja.spekLengkap, data.kertasKerja.asing], [null, "", "", undefined]);
    assert.equal(verifikasiLolos(data), false);
    assert.equal(verifikasiLolos({ verifikasi: VERIFIKASI.map((_, i) => (i === 8 ? "-" : "Memenuhi")) }), true);
    assert.equal(verifikasiLolos({ verifikasi: VERIFIKASI.map((_, i) => (i === 8 ? "Tidak Memenuhi" : "Memenuhi")) }), false);
});

test("catatan sebelum cetak", () => {
    const { data } = periksaPersiapan({ ...isi, terpilih: 1, surat: { nota: { nomor: "1", tanggal: "2026-10-23" }, ba: { nomor: "2", tanggal: "2026-10-22" } } });
    const c = catatanPersiapan(data, { kodeRup: null }).join(" ");
    for (const t of ["kode RUP", "nomor Surat Permohonan", "bukan yang harganya terendah", "sebelum Nota Dinas"]) assert.ok(c.includes(t), t);
    assert.ok(!c.includes("nomor Spesifikasi"));
});
