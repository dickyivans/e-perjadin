// Jalankan: node --test lib/pejabat.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { isoValid, isoWib, jabatanValid, pejabatPada } from "./pejabat.ts";

const daftar = [{ nip: "baru", mulai: new Date("2027-03-01") }, { nip: "lama", mulai: new Date("2000-01-01") }];

test("pejabat dipilih menurut tanggal dokumen", () => {
    const pada = (iso) => pejabatPada(daftar, iso)?.nip;
    assert.deepEqual(["2027-01-15", "2027-02-28", "2027-03-01", "2028-01-01"].map(pada), ["lama", "lama", "baru", "baru"]);
    assert.equal(pejabatPada([daftar[0]], "2026-01-01").nip, "baru");
    assert.equal(pejabatPada([], "2026-01-01"), undefined);
});

test("tanggal WIB dan isian", () => {
    assert.equal(isoWib(new Date("2027-02-28T17:00:00Z")), "2027-03-01");
    assert.equal(isoWib(new Date("2027-02-28T16:59:00Z")), "2027-02-28");
    assert.deepEqual(["2027-02-28", "2027-02-30", "x", null].map(isoValid), [true, false, false, false]);
    assert.deepEqual(["ADMIN_DINAS", "USER", "toString", null].map(jabatanValid), [true, false, false, false]);
});
