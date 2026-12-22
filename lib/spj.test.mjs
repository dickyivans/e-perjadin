// Jalankan: node --test lib/spj.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { susunBerkas, syaratBelanja, syaratPengadaan } from "./spj.ts";

const gu = { metode: "GU", ppn: 0, pph: 0, urlBukti: null };

test("syarat mengikuti cara bayar dan pajak", () => {
    assert.equal(syaratBelanja(gu).length, 2);
    assert.equal(syaratBelanja({ ...gu, metode: "LS" }).length, 4);
    assert.equal(syaratBelanja({ ...gu, pengadaan: { urlKontrak: "k", urlBast: null } })[2].url, "k");
    assert.equal(syaratBelanja({ ...gu, metode: "LS", ppn: "11", pph: "2" }).length, 6);
});

test("lengkap bila semua ada berkas atau ditandai tidak perlu", () => {
    const syarat = syaratBelanja({ ...gu, urlBukti: "a" });
    assert.deepEqual(susunBerkas(syarat, []).kurang, ["Kuitansi bertanda tangan"]);
    assert.ok(susunBerkas(syarat, [{ nama: "Kuitansi bertanda tangan", url: null, tidakPerlu: true }]).lengkap);
    assert.ok(susunBerkas(syarat, [{ nama: "Kuitansi bertanda tangan", url: "b", tidakPerlu: false }]).lengkap);
});

test("arsip paket memakai berkas kontrak dan BAST yang sudah diunggah", () => {
    const paket = { metode: "Tender", urlKontrak: "k", urlBast: null };
    assert.deepEqual(susunBerkas(syaratPengadaan(paket), []).kurang, ["Detail paket RUP", "DPA atau DPPA", "Berita acara serah terima", "Lembar penilaian penyedia"]);
    assert.equal(syaratPengadaan({ ...paket, metode: "E-purchasing" }).length, 11);
});

test("berkas tambahan ikut dihitung", () => {
    const hasil = susunBerkas([], [{ nama: "Daftar hadir", url: null, tidakPerlu: false }]);
    assert.deepEqual(hasil.kurang, ["Daftar hadir"]);
    assert.equal(hasil.item[0].tambahan, true);
});

test("berkas tersimpan didahulukan dari berkas halaman lain", () => {
    const { item } = susunBerkas([{ nama: "Surat tugas", url: "lama" }], [{ nama: "Surat tugas", url: "baru", tidakPerlu: false }]);
    assert.equal(item[0].url, "baru");
    assert.equal(item[0].dariHalamanLain, false);
});

test("syarat lama yang ditandai tidak perlu hilang saat tidak berlaku lagi", () => {
    assert.equal(susunBerkas([], [{ nama: "Berita acara serah terima", url: null, tidakPerlu: true }]).item.length, 0);
});
