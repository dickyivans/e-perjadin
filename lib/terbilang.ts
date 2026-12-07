export function terbilang(n: number): string {
    const angka = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
    let hasil = "";
    if (n < 12) {
        hasil = n ? " " + angka[n] : ""; // 0 tidak disebut (hindari spasi ganda)
    } else if (n < 20) {
        hasil = terbilang(n - 10) + " Belas";
    } else if (n < 100) {
        hasil = terbilang(Math.floor(n / 10)) + " Puluh" + terbilang(n % 10);
    } else if (n < 200) {
        hasil = " Seratus" + terbilang(n - 100);
    } else if (n < 1000) {
        hasil = terbilang(Math.floor(n / 100)) + " Ratus" + terbilang(n % 100);
    } else if (n < 2000) {
        hasil = " Seribu" + terbilang(n - 1000);
    } else if (n < 1000000) {
        hasil = terbilang(Math.floor(n / 1000)) + " Ribu" + terbilang(n % 1000);
    } else if (n < 1000000000) {
        hasil = terbilang(Math.floor(n / 1000000)) + " Juta" + terbilang(n % 1000000);
    } else if (n < 1000000000000) {
        hasil = terbilang(Math.floor(n / 1000000000)) + " Milyar" + terbilang(n % 1000000000);
    } else if (n < 1000000000000000) {
        hasil = terbilang(Math.floor(n / 1000000000000)) + " Trilyun" + terbilang(n % 1000000000000);
    }
    return hasil;
}
