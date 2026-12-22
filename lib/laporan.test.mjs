// Jalankan: node --test lib/laporan.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { laporanKeuangan, PERIODE, terakhir } from "./laporan.ts";

const bulan = (isi) => Array.from({ length: 12 }, (_, i) => isi[i + 1] ?? 0);
const rekening = [
    { kode: "a", uraian: "ATK", pagu: 1000, rencana: bulan({ 1: 100, 4: 200, 7: 300 }), realisasi: bulan({ 3: 50, 4: 60.1, 6: 0.2, 7: 500 }) },
    { kode: "b", uraian: "Honor", pagu: 500, rencana: bulan({}), realisasi: bulan({}) },
];

test("periode bulan dan triwulan", () => {
    assert.equal(PERIODE.length, 16);
    const p = (k) => { const { awal, akhir } = PERIODE.find((x) => x.kode === k); return [awal, akhir]; };
    assert.deepEqual([p("tw1"), p("tw4"), p("1"), p("12")], [[1, 3], [10, 12], [1, 1], [12, 12]]);
});

test("triwulan II: lalu, periode ini, dan sisa", () => {
    const { baris, jumlah } = laporanKeuangan(rekening, bulan({}), 1500, 4, 6);
    assert.deepEqual(baris[0], { kode: "a", uraian: "ATK", pagu: 1000, rencana: 300, lalu: 50, kini: 60.3, total: 110.3, sisa: 889.7 });
    assert.equal(baris.length, 2);
    assert.deepEqual(jumlah, { pagu: 1500, rencana: 300, lalu: 50, kini: 60.3, total: 110.3, sisa: 1389.7 });
});

test("realisasi tanpa rekening ikut jumlah, hanya bila sudah terjadi", () => {
    const lepas = bulan({ 5: 40 });
    assert.equal(laporanKeuangan([], lepas, 100, 1, 1).baris.length, 0);
    const { baris, jumlah } = laporanKeuangan([], lepas, 100, 5, 5);
    assert.equal(baris.length, 1);
    assert.equal(jumlah.sisa, 60);
});

test("nilai terakhir dilaporkan, nol tetap dihitung", () => {
    const d = [{ bulan: 5, nilai: 30 }, { bulan: 2, nilai: 0 }, { bulan: 3, nilai: null }];
    assert.equal(terakhir(d, 1), null);
    assert.deepEqual(terakhir(d, 4), { bulan: 2, nilai: 0 });
    assert.deepEqual(terakhir(d, 12), { bulan: 5, nilai: 30 });
});
