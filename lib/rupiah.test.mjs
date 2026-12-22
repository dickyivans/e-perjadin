import test from "node:test";
import assert from "node:assert/strict";
import { bacaRupiah, bacaTempelan, formatRupiah } from "./rupiah.ts";

test("isian dibaca dengan titik sebagai pemisah ribuan", () => {
    for (const [masuk, keluar] of [["", ""], ["Rp ", ""], ["1500000", "1500000"], ["Rp 1.500.000,5", "1500000.5"], ["Rp 1.50", "150"], ["007", "7"], ["0", "0"], [",", "0"], ["12,", "12"], ["1,239", "1.23"]])
        assert.equal(bacaRupiah(masuk), keluar, masuk);
});

test("tampilan rupiah", () => {
    for (const [masuk, keluar] of [["", ""], [0, "Rp 0"], [999, "Rp 999"], ["1000", "Rp 1.000"], [1500000.5, "Rp 1.500.000,5"], ["12345678901.25", "Rp 12.345.678.901,25"]])
        assert.equal(formatRupiah(masuk), keluar);
});

test("tempelan gaya Inggris tidak menjadi 100 kali lipat", () => {
    for (const [masuk, keluar] of [["1500000.50", "1500000.50"], ["1,500,000", "1500000"], ["1,500,000.50", "1500000.50"], ["Rp1.500.000,00", "1500000.00"], ["1.500", "1500"], ["1500,5", "1500.5"]])
        assert.equal(bacaTempelan(masuk), keluar, masuk);
});
