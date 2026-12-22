// Jalankan: node --test lib/pengadaan.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { periksaPengadaan, statusPengadaan } from "./pengadaan.ts";

const rencana = { rekeningId: "3", nama: "Printer", metode: "E-purchasing", kodeRup: "", hps: "1000", penyedia: "", noKontrak: "", tglKontrak: "", tglSelesai: "", nilai: "", urlKontrak: "", noBast: "", tglBast: "", urlBast: "" };
const kontrak = { ...rencana, penyedia: "CV A", noKontrak: "1/SP", tglKontrak: "2027-03-01", tglSelesai: "2027-03-31", nilai: "900" };
const selesai = { ...kontrak, noBast: "2/BAST", tglBast: "2027-04-02" };

test("rencana, kontrak, dan selesai diterima", () => {
    assert.equal(periksaPengadaan(rencana).data.nilai, null);
    assert.equal(periksaPengadaan(kontrak).data.nilai, 900);
    assert.equal(periksaPengadaan(selesai).data.tglBast.toISOString().slice(0, 10), "2027-04-02");
    assert.ok(periksaPengadaan({ ...kontrak, hps: "" }).data);
});

test("isian salah ditolak", () => {
    for (const x of [
        null, { ...rencana, rekeningId: "" }, { ...rencana, nama: " " }, { ...rencana, metode: "X" }, { ...rencana, hps: "0" }, { ...rencana, hps: "abc" },
        { ...rencana, nilai: "5" }, { ...rencana, noBast: "1", tglBast: "2027-01-01" }, { ...kontrak, penyedia: "" }, { ...kontrak, nilai: "1001" },
        { ...kontrak, nilai: "-1" }, { ...kontrak, tglSelesai: "2027-02-28" }, { ...kontrak, tglKontrak: "2027-13-01" }, { ...kontrak, noBast: "1" },
        { ...selesai, tglBast: "2027-02-01" }, { ...kontrak, urlKontrak: "https://jahat.com/a.pdf" }, { ...kontrak, urlBast: "javascript:1" },
    ]) assert.ok(periksaPengadaan(x).error, JSON.stringify(x));
});

test("status menurut tanggal WIB", () => {
    const { data } = periksaPengadaan(kontrak);
    const s = (iso) => statusPengadaan(data, new Date(iso));
    assert.deepEqual([s("2027-03-10T00:00:00Z").label, s("2027-03-10T00:00:00Z").mendesak], ["Sisa 21 hari", false]);
    assert.equal(s("2027-03-17T01:00:00Z").mendesak, true);
    assert.equal(s("2027-03-31T16:59:00Z").label, "Jatuh tempo hari ini");
    assert.equal(s("2027-03-31T17:00:00Z").label, "Lewat 1 hari");
    assert.equal(statusPengadaan(periksaPengadaan(selesai).data).label, "Selesai, terlambat 2 hari");
    assert.equal(statusPengadaan(periksaPengadaan(rencana).data).label, "Belum berkontrak");
});
