/** Isian pengguna ("Rp 1.500.000,5") menjadi teks angka ("1500000.5"). Titik selalu pemisah ribuan. */
export function bacaRupiah(teks: string): string {
    const [bulat, ...pecahan] = teks.replace(/[^\d,]/g, "").split(",");
    const utuh = bulat.replace(/^0+(?=\d)/, "");
    const sen = pecahan.join("").slice(0, 2);
    return sen ? `${utuh || "0"}.${sen}` : utuh || (pecahan.length ? "0" : "");
}

/** Teks angka atau number ("1500000.5") menjadi tampilan "Rp 1.500.000,5". Kosong tetap kosong. */
export function formatRupiah(nilai: string | number): string {
    const [bulat, sen] = String(nilai).split(".");
    if (!bulat && !sen) return "";
    return `Rp ${(bulat || "0").replace(/\B(?=(\d{3})+$)/g, ".")}${sen ? `,${sen}` : ""}`;
}

/** Tempelan dari Excel atau situs lain: "1500000.50" dan "1,500,000.50" memakai titik sebagai desimal. */
export function bacaTempelan(teks: string): string {
    const t = teks.replace(/[^\d.,]/g, "");
    const gayaInggris = /^\d+\.\d{1,2}$/.test(t) || /^\d{1,3}(,\d{3})+\.\d+$/.test(t) || /^\d{1,3}(,\d{3})+$/.test(t);
    return bacaRupiah(gayaInggris ? t.replace(/,/g, "").replace(".", ",") : t);
}
