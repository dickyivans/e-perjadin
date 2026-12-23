// Jalankan: node --test lib/anggaran.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { hargaBaris, kodeRekeningLengkap, periksaRekening, pilihTahun, tahunValid, tolakLebih, volumeTerpakai } from "./anggaran.ts";

test("kode rekening lengkap", () => {
    assert.equal(kodeRekeningLengkap("2.20.01-5.1.02"), "2.20.01-5.1.02");
    assert.equal(kodeRekeningLengkap("2.20.01", "5.1.02"), "2.20.01-5.1.02");
    assert.equal(kodeRekeningLengkap("2.20.01-5.1.01", "5.1.02"), "2.20.01-5.1.02");
});

test("pilihan tahun hanya yang punya sub kegiatan", () => {
    assert.deepEqual(pilihTahun(undefined, [2027, 2027], 2026), { tahun: 2027, daftarTahun: [2027] });
    assert.deepEqual(pilihTahun("2026", [2027], 2026), { tahun: 2027, daftarTahun: [2027] });
    assert.deepEqual(pilihTahun("2026", [2028, 2026, 2027], 2027), { tahun: 2026, daftarTahun: [2026, 2027, 2028] });
    assert.equal(pilihTahun(undefined, [2026, 2027, 2028], 2027).tahun, 2027);
    assert.equal(pilihTahun(undefined, [2025, 2026], 2027).tahun, 2026);
    assert.deepEqual(pilihTahun(undefined, [], 2026), { tahun: 2026, daftarTahun: [2026] });
});

test("rincian DPA", () => {
    const b = (x) => ({ kode: "5.1", uraian: "ATK", pagu: 1000, ...x });
    assert.deepEqual(periksaRekening([b({ kode: " 5.1 ", pagu: "1000" })]), { baris: [{ id: undefined, kode: "5.1", uraian: "ATK", pagu: 1000, barang: [] }] });
    for (const salah of [null, [null], [b({ kode: "" })], [b({ pagu: "" })], [b({ pagu: -1 })], [b({ pagu: "x" })], [b(), b({ kode: "5.1 " })], [b({ id: 1 }), b({ id: 1, kode: "5.2" })]]) {
        assert.ok("error" in periksaRekening(salah), JSON.stringify(salah));
    }
});

test("tahun", () => {
    assert.ok(tahunValid("2027"));
    for (const t of ["", null, undefined, "20x", 1999, 2027.5]) assert.ok(!tahunValid(t));
});

test("biaya yang melebihi sisa rekening ditolak", () => {
    assert.equal(tolakLebih("5.1", 1000, 1000), null);
    assert.equal(tolakLebih("5.1", 0.3, 0.1 + 0.2), null);
    assert.match(tolakLebih("5.1", 1000, 1000.01), /melebihi sisa rekening 5\.1/);
    assert.ok(tolakLebih("5.1", -500, 1));
    assert.equal(tolakLebih("5.1", 1000, 600, 400), null);
    assert.match(tolakLebih("5.1", 1000, 601, 400), /pengajuan lain/);
});

test("rincian barang menurut contoh DPPA", () => {
    assert.deepEqual(hargaBaris({ volume: 3, harga: 27700, ppn: 11 }), { ppn: 9141, jumlah: 92241 });
    const amplop = { uraian: "Amplop", satuan: "Lembar", volume: "40", harga: "3000", ppn: "11" };
    const periksa = (...barang) => periksaRekening([{ kode: "5.1", uraian: "ATK", pagu: 1, barang }]);
    const { baris } = periksa(amplop, { ...amplop, id: "a", awal: { volume: 40, harga: 3000, ppn: 11 }, volume: 0 });
    assert.equal(baris[0].pagu, 133200);
    assert.ok(baris[0].barang[0].id && !("awal" in baris[0].barang[0]));
    for (const salah of [{ uraian: "" }, { satuan: "" }, { volume: 0 }, { volume: -1 }, { harga: "x" }, { ppn: 101 }, { id: "a b" }, { awal: { volume: -1 } }]) assert.ok("error" in periksa({ ...amplop, ...salah }), JSON.stringify(salah));
    assert.ok("error" in periksa({ ...amplop, id: "a" }, { ...amplop, id: "a" }));
    assert.ok("error" in periksaRekening([{ kode: "5.1", uraian: "ATK", pagu: 1, barang: "x" }]));
});

test("volume barang DPA yang sudah masuk paket", () => {
    assert.deepEqual([...volumeTerpakai([null, { barang: [{ dpaId: "a", volume: 10 }, { volume: 5 }] }, { barang: [{ dpaId: "a", volume: 2.5 }] }])], [["a", 12.5]]);
});
