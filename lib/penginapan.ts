// Tarif dasar penginapan untuk malam tanpa hotel (dibayar 30%)
export const TARIF_PENGINAPAN_PER_MALAM = 500000;
export const PERSEN_TANPA_HOTEL = 30;

/** Malam tanpa hotel = total malam perjadin dikurangi malam yang sudah ditanggung hotel. */
export function hitungOpsi30(jumlahHari: number, malamHotel: number) {
    const totalMalam = Math.max(jumlahHari - 1, 1);
    const malam = Math.max(totalMalam - malamHotel, 0);
    const total = Math.round(malam * TARIF_PENGINAPAN_PER_MALAM * PERSEN_TANPA_HOTEL / 100);
    return { totalMalam, malam, total };
}
