// Jalankan: node --test lib/belanja.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { periksaBelanja } from "./belanja.ts";

const benar = { rekeningId: "3", tanggal: "2027-02-10", uraian: "ATK", penerima: "Toko A", noBukti: "", metode: "GU", jumlah: "1110000", ppn: "110000", pph: "15000", pptkNip: "", urlBukti: "", pengadaanId: "" };

test("belanja benar", () => {
    const { data } = periksaBelanja(benar);
    assert.equal(data.jumlah, 1110000);
    assert.equal(data.noBukti, null);
    assert.equal(data.pengadaanId, null);
    assert.equal(data.tanggal.toISOString(), "2027-02-10T00:00:00.000Z");
});

test("belanja salah ditolak", () => {
    for (const x of [
        { rekeningId: "" }, { uraian: " " }, { penerima: "" }, { tanggal: "" }, { tanggal: "2027-13-01" }, { metode: "XX" }, { metode: "toString" },
        { jumlah: "" }, { jumlah: "0" }, { jumlah: "-5" }, { jumlah: "1e20" }, { ppn: "-1" }, { ppn: "1100000", pph: "10000" },
        { urlBukti: "javascript:alert(1)" }, { urlBukti: "https://jahat.com/.public.blob.vercel-storage.com/" },
    ]) assert.ok(periksaBelanja({ ...benar, ...x }).error, JSON.stringify(x));
});
