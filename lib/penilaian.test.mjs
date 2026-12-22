// Jalankan: node --test lib/penilaian.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { ASPEK, hitungPenilaian, periksaPenilaian } from "./penilaian.ts";

test("nilai kinerja mengikuti bobot dan batas predikat", () => {
    assert.equal(ASPEK.reduce((a, b) => a + b.bobot, 0), 100);
    // Sama dengan lembar contoh dinas: semua Baik = 0,60 0,40 0,60 0,40, jumlah 2,00
    assert.deepEqual(hitungPenilaian([2, 2, 2, 2]), { nilai: [0.6, 0.4, 0.6, 0.4], total: 2, predikat: "Baik" });
    assert.equal(hitungPenilaian([2, 1, 2, 2]).predikat, "Cukup");
    assert.deepEqual([hitungPenilaian([3, 3, 2, 3]).total, hitungPenilaian([3, 3, 2, 3]).predikat], [2.7, "Baik"]);
    assert.equal(hitungPenilaian([3, 3, 3, 3]).predikat, "Sangat Baik");
});

test("skor wajib lengkap dan tanggal harus sah", () => {
    const isi = { nomor: " 1 ", tanggal: "", alamat: "", skor: ["2", 2, 2, 3] };
    assert.deepEqual(periksaPenilaian(isi).data, { nomor: "1", tanggal: "", alamat: "", skor: [2, 2, 2, 3] });
    for (const skor of [[2, 2, 2], [2, 2, 2, 4], [2, 2, 2, 0], null]) assert.ok(periksaPenilaian({ ...isi, skor }).error);
    assert.ok(periksaPenilaian({ ...isi, tanggal: "2027-02-30" }).error);
    assert.ok(periksaPenilaian(null).error);
});
