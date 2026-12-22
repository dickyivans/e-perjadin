// Jalankan: node --test lib/rencanaKas.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { bagiRata, jumlahkan, periksaRencanaKas } from "./rencanaKas.ts";

const nol = Array(12).fill("");

test("bagi rata selalu berjumlah sama dengan pagu", () => {
    for (const pagu of [0, 5, 12, 100, 40000000, 1234567.89]) {
        const hasil = bagiRata(pagu);
        assert.equal(hasil.length, 12);
        assert.equal(jumlahkan(hasil), pagu);
    }
});

test("bulan kosong menjadi nol", () => {
    const { data } = periksaRencanaKas([{ rekeningId: 3, bulan: ["1000", ...nol.slice(1)] }]);
    assert.deepEqual(data, [{ rekeningId: 3, bulan: [1000, ...Array(11).fill(0)] }]);
});

test("rencana salah ditolak", () => {
    for (const x of [
        null, [], [null], [{ rekeningId: 0, bulan: nol }], [{ rekeningId: 3 }], [{ rekeningId: 3, bulan: nol.slice(1) }],
        [{ rekeningId: 3, bulan: ["-1", ...nol.slice(1)] }], [{ rekeningId: 3, bulan: ["abc", ...nol.slice(1)] }],
        [{ rekeningId: 3, bulan: ["1e20", ...nol.slice(1)] }], [{ rekeningId: 3, bulan: nol }, { rekeningId: 3, bulan: nol }],
    ]) assert.ok(periksaRencanaKas(x).error, JSON.stringify(x));
});
