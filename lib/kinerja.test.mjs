// Jalankan: node --test lib/kinerja.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { periksaKumulatif, periksaLaporan, periksaTarget } from "./kinerja.ts";

const kosong = Array(12).fill("");
const indikator = [{ nama: "Aplikasi dikelola", satuan: "aplikasi", target: "5" }];
const laporan = { bulan: 3, realisasiFisik: "25.5", kendala: " ", tindakLanjut: "", capaian: [{ indikatorId: 1, nilai: "" }, { indikatorId: 2, nilai: "0" }] };

test("persen kumulatif boleh kosong dan tetap, tidak boleh turun", () => {
    assert.equal(periksaKumulatif([null, 10, null, 10, 40]), null);
    assert.match(periksaKumulatif([20, null, 10]), /Maret \(10%\).*Januari \(20%\)/);
});

test("target benar", () => {
    const { data } = periksaTarget({ fisik: ["10", ...kosong.slice(1)], indikator });
    assert.deepEqual(data.fisik.slice(0, 2), [10, null]);
    assert.equal(data.indikator[0].target, 5);
});

test("target salah ditolak", () => {
    for (const x of [
        null, { fisik: kosong.slice(1), indikator }, { fisik: ["101", ...kosong.slice(1)], indikator }, { fisik: ["-1", ...kosong.slice(1)], indikator },
        { fisik: ["x", ...kosong.slice(1)], indikator }, { fisik: ["20", "10", ...kosong.slice(2)], indikator },
        { fisik: kosong, indikator: [{ ...indikator[0], nama: " " }] }, { fisik: kosong, indikator: [{ ...indikator[0], target: "0" }] },
        { fisik: kosong, indikator: [{ ...indikator[0], target: "" }] }, { fisik: kosong, indikator: [{ ...indikator[0], id: 1 }, { ...indikator[0], id: 1 }] },
    ]) assert.ok(periksaTarget(x).error, JSON.stringify(x));
});

test("laporan: kosong berbeda dari nol", () => {
    const { data } = periksaLaporan(laporan);
    assert.equal(data.realisasiFisik, 25.5);
    assert.equal(data.kendala, null);
    assert.deepEqual(data.capaian.map((c) => c.nilai), [null, 0]);
});

test("laporan salah ditolak", () => {
    for (const x of [{ bulan: 0 }, { bulan: 13 }, { realisasiFisik: "100.5" }, { capaian: null }, { capaian: [{ indikatorId: 1, nilai: "-1" }] }, { kendala: "a".repeat(2001) }])
        assert.ok(periksaLaporan({ ...laporan, ...x }).error, JSON.stringify(x).slice(0, 60));
});
