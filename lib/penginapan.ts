// Tarif dasar penginapan untuk malam tanpa hotel (dibayar 30%)
export const TARIF_PENGINAPAN_PER_MALAM = 500000; // mis. ke Pontianak
export const TARIF_PENGINAPAN_KECAMATAN = 350000;
export const PERSEN_TANPA_HOTEL = 30;

/** Tarif awal (bisa diubah di form): tujuan kecamatan pakai tarif kecamatan. */
export function tarifDefaultPenginapan(tujuan: string[]) {
    // shortcut: dikenali dari nama tujuan "Kecamatan ..."/"Kec. ..."; tarif tetap bisa diubah manual di form
    const keKecamatan = tujuan.length > 0 && tujuan.every(t => /^\s*kec(amatan|\.|\s)/i.test(t));
    return keKecamatan ? TARIF_PENGINAPAN_KECAMATAN : TARIF_PENGINAPAN_PER_MALAM;
}

/** Malam tanpa hotel = total malam perjadin dikurangi malam yang sudah ditanggung hotel. */
export function hitungOpsi30(jumlahHari: number, malamHotel: number, tarif: number = TARIF_PENGINAPAN_PER_MALAM) {
    const totalMalam = Math.max(jumlahHari - 1, 1);
    const malam = Math.max(totalMalam - malamHotel, 0);
    const total = Math.round(malam * tarif * PERSEN_TANPA_HOTEL / 100);
    return { totalMalam, malam, total };
}
