// Jalankan: node --test lib/pencairan.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { biayaPelaksana, gabungTujuan } from "./pencairan.ts";

test("biaya dihitung per pelaksana, bukan per SPPD", () => {
    const p = {
        kendaraan: [{ pegawaiNip: "1", harga: "350000.00" }, { pegawaiNip: "2", harga: 0 }],
        penginapan: [{ pegawaiNip: "1", totalHarga: "150000" }],
        biayaPegawai: [{ pegawaiNip: "1", jumlah: "1650000" }, { pegawaiNip: "2", jumlah: "1800000" }],
    };
    assert.deepEqual(["1", "2", "3"].map((n) => biayaPelaksana(p, n)), [2150000, 1800000, 0]);
});

test("tujuan digabung dengan dan", () => {
    assert.deepEqual([[], ["A"], ["A", "B"], ["A", "B", "C"]].map(gabungTujuan), ["-", "A", "A dan B", "A, B dan C"]);
});
