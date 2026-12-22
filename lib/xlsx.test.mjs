// Jalankan: node --test lib/xlsx.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { crc32 } from "node:zlib";
import { buatXlsx } from "./xlsx.ts";

test("isi lembar aman dan arsip konsisten", () => {
    const b = buatXlsx("A&B", [10, 10], [{ sel: ["<x> & \u0001y", 1500.5], tebal: true }, { sel: [null, { persen: 0.25 }] }]);
    const teks = b.toString("utf8");
    assert.ok(teks.includes('<c r="A1" s="4" t="inlineStr"><is><t xml:space="preserve">&lt;x&gt; &amp; y</t></is></c><c r="B1" s="7"><v>1500.5</v></c>'));
    assert.ok(teks.includes('<row r="2"><c r="B2" s="1"><v>0.25</v></c></row>'));

    // Telusuri indeks ZIP: tiap entri menunjuk berkas dengan CRC yang benar
    const akhir = b.length - 22;
    let i = b.readUInt32LE(akhir + 16);
    for (let n = b.readUInt16LE(akhir + 10); n > 0; n--) {
        const nama = b.readUInt16LE(i + 28), panjang = b.readUInt32LE(i + 24), lokal = b.readUInt32LE(i + 42);
        assert.equal(b.readUInt32LE(lokal), 0x04034b50);
        assert.equal(crc32(b.subarray(lokal + 30 + nama, lokal + 30 + nama + panjang)), b.readUInt32LE(i + 16));
        i += 46 + nama;
    }
    assert.equal(i, akhir);
});
