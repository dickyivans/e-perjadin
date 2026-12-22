import { crc32 } from "node:zlib";

/** Teks, angka rupiah, persen (1 = 100%), atau kosong */
export type Sel = string | number | { persen: number } | null;
export interface Baris {
    sel: Sel[];
    tebal?: boolean;
}

const teksXml = (s: string) =>
    // Karakter kontrol tidak sah di XML dan membuat Excel menolak berkasnya
    s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function selXml(sel: Sel, kolom: number, baris: number, tebal: boolean) {
    if (sel === null || sel === "") return "";
    const alamat = String.fromCharCode(65 + kolom) + baris;
    const gaya = (tebal ? 4 : 0) + (typeof sel === "string" ? 0 : typeof sel === "object" ? 1 : Number.isInteger(sel) ? 2 : 3);
    if (typeof sel === "string") return `<c r="${alamat}" s="${gaya}" t="inlineStr"><is><t xml:space="preserve">${teksXml(sel)}</t></is></c>`;
    return `<c r="${alamat}" s="${gaya}"><v>${typeof sel === "number" ? sel : sel.persen}</v></c>`;
}

/** Arsip ZIP tanpa kompresi; cukup untuk berkas laporan yang kecil. */
function zip(berkas: Record<string, string>) {
    const isi: Buffer[] = [], daftar: Buffer[] = [];
    let posisi = 0;
    for (const [nama, teks] of Object.entries(berkas)) {
        const n = Buffer.from(nama), data = Buffer.from(teks);
        const info = Buffer.alloc(26);
        info.writeUInt16LE(20, 0); // versi minimum
        info.writeUInt16LE(0x21, 8); // tanggal 1 Januari 1980
        info.writeUInt32LE(crc32(data), 10);
        info.writeUInt32LE(data.length, 14);
        info.writeUInt32LE(data.length, 18);
        info.writeUInt16LE(n.length, 22);
        const ekor = Buffer.alloc(14);
        ekor.writeUInt32LE(posisi, 10);
        isi.push(Buffer.from("PK\x03\x04"), info, n, data);
        daftar.push(Buffer.from("PK\x01\x02\x14\x00"), info, ekor, n);
        posisi += 30 + n.length + data.length;
    }
    const indeks = Buffer.concat(daftar), jumlah = Object.keys(berkas).length;
    const akhir = Buffer.alloc(22);
    akhir.write("PK\x05\x06", "latin1");
    akhir.writeUInt16LE(jumlah, 8);
    akhir.writeUInt16LE(jumlah, 10);
    akhir.writeUInt32LE(indeks.length, 12);
    akhir.writeUInt32LE(posisi, 16);
    return Buffer.concat([...isi, indeks, akhir]);
}

const KEPALA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = "http://schemas.openxmlformats.org";
const REL = `${NS}/officeDocument/2006/relationships`;
const PAKET = "application/vnd.openxmlformats-officedocument.spreadsheetml";

/** Buat berkas .xlsx satu lembar (paling banyak 26 kolom). lebar: lebar tiap kolom dalam jumlah huruf. */
export function buatXlsx(namaLembar: string, lebar: number[], baris: Baris[]) {
    // Format bawaan Excel: 10 = 0,00%; 3 = #.##0; 4 = #.##0,00
    const gaya = (huruf: number) => [0, 10, 3, 4].map((format) =>
        `<xf numFmtId="${format}" fontId="${huruf}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="top"${format ? "" : ' wrapText="1"'}/></xf>`).join("");
    return zip({
        "[Content_Types].xml": `${KEPALA}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${PAKET}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${PAKET}.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${PAKET}.worksheet+xml"/></Types>`,
        "_rels/.rels": `${KEPALA}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        "xl/workbook.xml": `${KEPALA}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets><sheet name="${teksXml(namaLembar)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
        "xl/_rels/workbook.xml.rels": `${KEPALA}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
        "xl/styles.xml": `${KEPALA}<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${gaya(0)}${gaya(1)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
        "xl/worksheets/sheet1.xml": `${KEPALA}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetFormatPr defaultRowHeight="15"/><cols>${lebar.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join("")}</cols><sheetData>${baris.map((b, i) => `<row r="${i + 1}">${b.sel.map((s, k) => selXml(s, k, i + 1, !!b.tebal)).join("")}</row>`).join("")}</sheetData><pageSetup paperSize="9" orientation="landscape"/></worksheet>`,
    });
}
