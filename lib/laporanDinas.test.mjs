import test from "node:test";
import assert from "node:assert/strict";
import { belumDiisi, laporanAwal, periksaLaporan, rentangTanggal, uraiButir, uraiTeks } from "./laporanDinas.ts";

const d = (s) => new Date(s);
const awal = () => laporanAwal({ uraianKegiatan: "Konsultasi", asal: "Sanggau", tujuan: ["Kota Pontianak"], noSuratTugas: "000/1", tglMulai: d("2026-12-01"), tglSelesai: d("2026-12-03") }, "2026-12-04");

test("teks diuraikan menjadi paragraf, daftar, subjudul, dan tabel", () => {
    assert.deepEqual(uraiTeks("Pengantar\n- satu\n2) dua\n\n- tiga\n# Sosialisasi\nNo.\tTepat\n1\tJalan\n\t\nA | B"), [
        { jenis: "paragraf", teks: "Pengantar" },
        { jenis: "daftar", butir: ["satu", "dua"] },
        { jenis: "daftar", butir: ["tiga"] },
        { jenis: "sub", teks: "Sosialisasi" },
        { jenis: "tabel", baris: [["No.", "Tepat"], ["1", "Jalan"]] },
        { jenis: "tabel", baris: [["A", "B"]] },
    ]);
    assert.deepEqual(uraiTeks("•\tdari Word"), [{ jenis: "daftar", butir: ["dari Word"] }]);
    assert.deepEqual(uraiTeks("No\tA\n1\t"), [{ jenis: "tabel", baris: [["No", "A"], ["1", ""]] }]);
    assert.deepEqual(uraiButir("a) satu\n\n• dua\n2026 tetap"), ["satu", "dua", "2026 tetap"]);
});

test("rentang tanggal", () => {
    assert.equal(rentangTanggal(d("2026-12-01"), d("2026-12-03")), "1 s.d. 3 Desember 2026");
    assert.equal(rentangTanggal(d("2026-11-30"), d("2026-12-01")), "30 November s.d. 1 Desember 2026");
    assert.equal(rentangTanggal(d("2026-12-31"), d("2027-01-01")), "31 Desember 2026 s.d. 1 Januari 2027");
    assert.equal(rentangTanggal(d("2026-12-01"), d("2026-12-01")), "1 Desember 2026");
});

test("isian awal diambil dari perjalanan", () => {
    const l = awal();
    assert.equal(l.judul, "Konsultasi di Kota Pontianak tanggal 1 s.d. 3 Desember 2026");
    assert.deepEqual(l.kegiatan.map((k) => k.tanggal), ["2026-12-01", "2026-12-02", "2026-12-03"]);
    assert.equal(l.kegiatan[2].uraian, "Perjalanan kembali dari Kota Pontianak menuju Sanggau.");
    assert.ok(belumDiisi(l).includes("Kesimpulan"));
    assert.deepEqual(periksaLaporan(l).data, l);
});

test("isian yang tidak valid ditolak", () => {
    for (const ubah of [{ judul: " " }, { tanggal: "2026-02-31" }, { kesimpulan: 5 }, { kegiatan: [{ tanggal: "", uraian: "" }] }, { hasil: [null] }, { foto: [{ url: "https://jahat.example/a.jpg", keterangan: "" }] }, { foto: [{ url: "javascript:alert(1)", keterangan: "" }] }])
        assert.ok(periksaLaporan({ ...awal(), ...ubah }).error, JSON.stringify(ubah));
    assert.ok(periksaLaporan(null).error);
});
