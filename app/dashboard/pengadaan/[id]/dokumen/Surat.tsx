import Image from "next/image";
import type { ReactNode } from "react";
import { hitungPersiapan, KERTAS_KERJA, type KodeSurat, type Persiapan, VERIFIKASI, verifikasiLolos } from "@/lib/persiapan";
import { terbilang } from "@/lib/terbilang";
import type { dataPersiapan } from "../data";

type Bahan = Omit<Awaited<ReturnType<typeof dataPersiapan>>, "persiapan">;
type Pejabat = Pick<Bahan["pegawai"][number], "nip" | "nama" | "jabatan" | "pangkatGol"> | undefined;
export type BahanSurat = Bahan & { p: Persiapan; pptk: Pejabat; pa: Pejabat };

const KOSONG = "........................";
export const uang = (n: number) => `Rp${n.toLocaleString("id-ID", { minimumFractionDigits: 2 })}`;
const angka = (n: number) => n.toLocaleString("id-ID");
const kata = (n: number) => `${terbilang(Math.round(n)).trim()} Rupiah`;
export const tgl = (iso: string, pilihan: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
    iso ? new Date(iso).toLocaleDateString("id-ID", { ...pilihan, timeZone: "UTC" }) : KOSONG;
/** Kode program = 3 ruas pertama kode sub kegiatan, kegiatan = 5 ruas */
const ruas = (kode: string, n: number) => kode.split(".").slice(0, n).join(".");
const instansi = (b: BahanSurat) => `${b.dinas.nama} Kabupaten Sanggau`;
const hariIni = (iso: string) => {
    if (!iso) return `Pada hari ini, ${KOSONG}`;
    const [y, , d] = iso.split("-").map(Number);
    return `Pada hari ini, ${tgl(iso, { weekday: "long" })} tanggal ${terbilang(d).trim()} bulan ${tgl(iso, { month: "long" })} tahun ${terbilang(y).trim()}`;
};

/** Lembar A4 di layar dan cetakan */
export const KERTAS = "overflow-x-auto break-after-page rounded-lg bg-white p-5 font-[Cambria,'Times_New_Roman',serif] text-[11pt] leading-snug text-black last:break-after-auto lg:p-12 print:overflow-visible print:rounded-none print:p-0";
export const TABEL = "w-full border-collapse [&_td]:border [&_td]:border-black [&_td]:px-1.5 [&_td]:py-0.5 [&_td]:align-top [&_th]:border [&_th]:border-black [&_th]:px-1.5 [&_th]:py-0.5 [&_tr]:break-inside-avoid";
const KANAN = "whitespace-nowrap text-right";
const PITA = "break-after-avoid bg-slate-200 py-0.5 text-center font-bold uppercase [print-color-adjust:exact]";

export function Kop({ dinas }: Pick<BahanSurat, "dinas">) {
    return (
        <header className="mb-4 flex items-center gap-4 border-b-4 border-double border-black pb-2">
            <Image src="/logo-sgu.png" alt="" width={64} height={80} className="h-20 w-auto" loading="eager" />
            <div className="flex-1 pr-16 text-center">
                <p className="text-[13pt] font-bold">PEMERINTAH KABUPATEN SANGGAU</p>
                <p className="text-[14pt] font-bold uppercase">{dinas.nama}</p>
                <p className="text-[9pt]">{dinas.alamat}{dinas.kodepos && ` (${dinas.kodepos})`}</p>
                <p className="text-[9pt]">{[dinas.telp && `Telepon: ${dinas.telp}`, dinas.faks && `Faks: ${dinas.faks}`].filter(Boolean).join("  ")}</p>
                <p className="text-[9pt]">{[dinas.website && `Laman: ${dinas.website}`, dinas.email && `E-mail: ${dinas.email}`].filter(Boolean).join("  ")}</p>
            </div>
        </header>
    );
}

/** Pasangan label dan isi, sejajar di titik dua. */
export function Data({ isi }: { isi: [string, ReactNode][] }) {
    return (
        <dl className="my-2 grid grid-cols-[11rem_0.5rem_1fr] gap-x-2 gap-y-0.5">
            {isi.map(([label, nilai]) => <div key={label} className="contents"><dt>{label}</dt><span aria-hidden="true">:</span><dd>{nilai || KOSONG}</dd></div>)}
        </dl>
    );
}

export function TandaTangan({ atas, pejabat }: { atas: ReactNode; pejabat: Pejabat }) {
    return (
        <div className="mt-6 ml-auto w-72 break-inside-avoid">
            <div>{atas}</div>
            <p className="mt-20 font-bold underline">{pejabat?.nama ?? KOSONG}</p>
            <p>{pejabat?.pangkatGol}</p>
            <p>NIP {pejabat?.nip ?? KOSONG}</p>
        </div>
    );
}

function Nota(b: BahanSurat) {
    const { p, paket, rekening, subKegiatan, pptk, dinas } = b;
    const h = hitungPersiapan(p);
    return (
        <>
            <h2 className="mb-3 text-center text-[13pt] font-bold">NOTA DINAS</h2>
            <Data isi={[
                ["Yth.", `Kepala ${dinas.nama} selaku PA`],
                ["Dari", pptk && `${pptk.jabatan} selaku PPTK`],
                ["Tembusan", `Pejabat Pengadaan Barang dan Jasa ${dinas.nama}`],
                ["Tanggal", tgl(p.surat.nota.tanggal)],
                ["Nomor", p.surat.nota.nomor],
                ["Sifat", "Segera"],
                ["Hal", `Permohonan Pengajuan Kebutuhan Barang/Jasa Tahun Anggaran ${subKegiatan.tahun}`],
            ]} />
            <p className="border-t-2 border-black pt-3">Dengan hormat, berdasarkan Rencana Umum Pengadaan (RUP) {instansi(b)} untuk pelaksanaan:</p>
            <Data isi={[
                ["Program", p.program], ["Kegiatan", p.kegiatan], ["Sub Kegiatan", subKegiatan.nama], ["Pekerjaan", rekening.uraian],
                ["Pagu Anggaran", `${uang(p.paguPaket)} (${kata(p.paguPaket)})`], [p.nomorDpa.startsWith("DPPA") ? "DPPA PD" : "DPA PD", p.nomorDpa],
                ["Kode Rekening", `${subKegiatan.kodeKegiatan}.${rekening.kode}`], ["Kode RUP", paket.kodeRup], ["Tahun Anggaran", subKegiatan.tahun],
            ]} />
            <p className="mb-2">bersama dengan ini diajukan kebutuhan barang/jasa sebagai berikut:</p>
            <table className={TABEL}>
                <thead><tr><th>Uraian dan Spesifikasi Pekerjaan</th><th>Vol</th><th>Satuan</th><th>Harga</th><th>PPN</th><th>Jumlah Harga</th></tr></thead>
                <tbody>
                    {p.barang.map((x, i) => (
                        <tr key={i}>
                            <td>{x.uraian}{x.spesifikasi && <span className="block text-[10pt]">{x.spesifikasi}</span>}</td><td className={KANAN}>{angka(x.volume)}</td><td>{x.satuan}</td>
                            <td className={KANAN}>{uang(x.harga)}</td><td className={KANAN}>{h.barang[i].ppn ? uang(h.barang[i].ppn) : "-"}</td><td className={KANAN}>{uang(h.barang[i].jumlah)}</td>
                        </tr>
                    ))}
                    <tr className="font-bold"><td colSpan={5}>Jumlah Total</td><td className={KANAN}>{uang(h.total)}</td></tr>
                    <tr><td colSpan={6}>Terbilang: <strong>{kata(h.total)}</strong></td></tr>
                </tbody>
            </table>
            <p className="mt-3">Demikian disampaikan, atas perhatian dan kerja samanya diucapkan terima kasih.</p>
            <TandaTangan atas={`PPTK ${b.bidang.nama},`} pejabat={pptk} />
        </>
    );
}

function Permohonan(b: BahanSurat) {
    const { p, paket, rekening, subKegiatan } = b;
    const { total } = hitungPersiapan(p);
    const kode = subKegiatan.kodeKegiatan;
    return (
        <>
            <Kop {...b} />
            <p className="text-right">Sanggau, {tgl(p.surat.permohonan.tanggal)}</p>
            <Data isi={[["Nomor", p.surat.permohonan.nomor], ["Lampiran", "-"], ["Perihal", "Permohonan Proses Pelaksanaan Pengadaan E-Purchasing"]]} />
            <p className="mt-4 max-w-sm">Yth. Pejabat Pengadaan Barang/Jasa {instansi(b)}<br />di-<br /><span className="pl-6">Tempat</span></p>
            <p className="my-3 indent-10 text-justify">Sehubungan dengan pelaksanaan pengadaan barang/jasa secara e-purchasing, kami minta Saudara segera melaksanakan proses pengadaannya sesuai ketentuan peraturan perundangan yang berlaku dengan data sebagai berikut:</p>
            <table className={TABEL}>
                <tbody>
                    {[["Program", ruas(kode, 3), p.program], ["Kegiatan", ruas(kode, 5), p.kegiatan], ["Sub Kegiatan", kode, subKegiatan.nama], ["Pekerjaan", rekening.kode, rekening.uraian]].map(([label, k, nama]) => (
                        <tr key={label}><td className="w-32">{label}</td><td>{k} {nama || KOSONG}</td></tr>
                    ))}
                </tbody>
            </table>
            <p className="my-2">Adapun detail pekerjaan yang dilaksanakan sebagai berikut:</p>
            <table className={TABEL}>
                <thead><tr><th>No.</th><th>Uraian Kegiatan</th><th>Kode RUP</th><th>Vol</th><th>Satuan</th><th>Harga Satuan (Rp)</th><th>Total Harga (Rp)</th></tr></thead>
                <tbody>
                    <tr><td>1.</td><td>{paket.nama}</td><td>{paket.kodeRup || KOSONG}</td><td>1</td><td>Paket</td><td className={KANAN}>{angka(total)}</td><td className={KANAN}>{angka(total)}</td></tr>
                    <tr className="font-bold"><td colSpan={6} className="text-center">JUMLAH</td><td className={KANAN}>{angka(total)}</td></tr>
                    <tr><td colSpan={7}>Terbilang: <strong>{kata(total)}</strong></td></tr>
                </tbody>
            </table>
            <p className="mt-3 indent-10 text-justify">Demikian disampaikan, untuk dapat dilaksanakan sebagaimana mestinya. Atas perhatian dan kerja samanya diucapkan terima kasih.</p>
            <TandaTangan atas={<>Pengguna Anggaran<br />{instansi(b)},</>} pejabat={b.pa} />
        </>
    );
}

function Spesifikasi(b: BahanSurat) {
    const { p, paket, subKegiatan, pa } = b;
    const baris = (isi: [string, ReactNode][]) => (
        <table className={TABEL}><tbody>{isi.map(([label, nilai]) => <tr key={label}><td className="w-2/5">{label}</td><td>{nilai || "-"}</td></tr>)}</tbody></table>
    );
    return (
        <>
            <Kop {...b} />
            <h2 className="mb-3 text-center text-[13pt] font-bold">DOKUMEN SPESIFIKASI TEKNIS</h2>
            {baris([
                ["SUB KEGIATAN", subKegiatan.nama], ["PAKET PENGADAAN", paket.nama], ["PPK", pa?.nama ?? KOSONG], ["PAGU ANGGARAN", uang(p.paguPaket)], ["ID RUP", paket.kodeRup || KOSONG],
                ["SPESIFIKASI FUNGSI UMUM", <span key="f" className="block whitespace-pre-line text-justify">{p.fungsi || KOSONG}</span>],
            ])}
            <h3 className={`${PITA} mt-3`}>Spesifikasi mutu / kualitas</h3>
            <table className={TABEL}>
                <thead><tr><th>No</th><th>Uraian</th><th>Spesifikasi Pekerjaan</th><th>Link</th></tr></thead>
                <tbody>{p.barang.map((x, i) => <tr key={i}><td>{i + 1}</td><td>{x.uraian}</td><td>{x.spesifikasi || "-"}</td><td className="break-all">{x.tautan || "-"}</td></tr>)}</tbody>
            </table>
            <h3 className={`${PITA} mt-3`}>Spesifikasi jumlah</h3>
            <table className={TABEL}>
                <thead><tr><th>No</th><th>Uraian Barang / Komponen</th><th>Satuan</th><th>Jumlah</th></tr></thead>
                <tbody>{p.barang.map((x, i) => <tr key={i}><td>{i + 1}</td><td>{x.uraian}</td><td>{x.satuan}</td><td className={KANAN}>{angka(x.volume)}</td></tr>)}</tbody>
            </table>
            <h3 className={`${PITA} mt-3`}>Spesifikasi waktu</h3>
            {baris([["Waktu pelaksanaan", `Sampai dengan ${tgl(p.batasWaktu)}`], ["Kebutuhan waktu pelayanan", ""], ["Lokasi kedatangan barang", p.lokasi], ["Metode transportasi dan pengepakan (jika ditentukan)", p.pengiriman], ["Informasi lainnya terkait waktu", "Pengiriman pada jam kerja"]])}
            <h3 className={`${PITA} mt-3`}>Spesifikasi pelayanan</h3>
            {baris([["Tingkat pelayanan barang/jasa", "Barang pesanan dikirim sesuai lokasi yang ditentukan"], ["Pelatihan dan bantuan teknis dari penyedia barang/jasa (apabila diperlukan)", ""], ["Pemeliharaan", ""], ["Informasi lainnya terkait spesifikasi pelayanan (jika ada)", ""], ["Garansi", p.garansi]])}
            <h3 className={`${PITA} mt-3`}>Informasi lainnya</h3>
            <ol className="list-decimal space-y-0.5 border border-black py-1 pr-2 pl-7 text-justify">
                <li>Produk yang dipilih merupakan Produk Dalam Negeri (PDN) sesuai dengan urutan prioritas dan ketentuan yang berlaku.</li>
                <li>Produk yang dipilih merupakan produk dari penyedia usaha kecil serta koperasi sesuai ketentuan yang berlaku.</li>
                <li>Pembayaran prestasi pekerjaan diberikan dalam bentuk SEKALIGUS setelah dikurangi angsuran pengembalian uang muka, retensi, dan denda (apabila ada).</li>
                <li>Pembayaran prestasi hasil pekerjaan yang disepakati dilakukan oleh Pejabat Penandatangan/Pengesahan Tanda Bukti Perjanjian, dengan ketentuan:
                    <ol className="list-[lower-alpha] pl-5">
                        <li>Penyedia telah mengajukan tagihan;</li>
                        <li>Pembayaran menggunakan mata uang Rupiah;</li>
                        <li>Pembayaran dilakukan sesuai dengan jumlah tagihan yang diajukan penyedia dengan jumlah yang tidak melebihi SP;</li>
                        <li>Pembayaran harus dipotong denda (apabila ada) dan pajak;</li>
                        <li>Pembayaran terakhir hanya dilakukan setelah pekerjaan selesai 100% (seratus persen) dan bukti penyerahan pekerjaan diterbitkan.</li>
                    </ol>
                </li>
            </ol>
            <div className="break-inside-avoid">
                <Data isi={[["Ditetapkan di", "Sanggau"], ["Pada tanggal", tgl(p.surat.spesifikasi.tanggal)]]} />
                <table className={TABEL}>
                    <thead><tr><th>Nama</th><th>Jabatan</th><th className="w-1/3">Tanda tangan</th></tr></thead>
                    <tbody><tr className="h-24 text-center [&>td]:align-middle"><td>{pa?.nama ?? KOSONG}</td><td>Pengguna Anggaran (PA)</td><td /></tr></tbody>
                </table>
            </div>
        </>
    );
}

const KELOMPOK_HPS: [string, number, number][] = [
    ["Nilai HPS ≤ Rp15.000.000.000", 0, 15e9], ["Rp15.000.000.000 < nilai HPS ≤ Rp50.000.000.000", 15e9, 50e9], ["Rp50.000.000.000 < nilai HPS ≤ Rp100.000.000.000", 50e9, 100e9],
];

function BeritaAcara(b: BahanSurat) {
    const { p, paket, rekening, subKegiatan, pa } = b;
    const h = hitungPersiapan(p);
    const penyedia = p.penyedia.map((nama, i) => ({ nama, i })).filter((x) => x.nama);
    const lengkap = penyedia.filter((x) => h.penyedia[x.i] !== null);
    const terendah = lengkap.filter((x) => h.penyedia[x.i] === h.penyedia[h.termurah!]);
    const terpilih = p.terpilih !== null && verifikasiLolos(p) ? p.penyedia[p.terpilih] : KOSONG;
    const butir = "mt-3 mb-1 break-after-avoid";
    return (
        <>
            <Kop {...b} />
            <div className="mb-3 text-center font-bold">
                <h2 className="text-[13pt]">BERITA ACARA<br />PEMILIHAN CALON PENYEDIA BARANG DAN JASA MELALUI E-KATALOG</h2>
                <p>Nomor: {p.surat.ba.nomor || KOSONG}</p>
            </div>
            <Data isi={[["Paket Pekerjaan", paket.nama], ["Nama Paket RUP", paket.nama], ["Perangkat Daerah", instansi(b)], ["Pejabat Pembuat Komitmen", pa?.nama], ["Nilai Pagu", uang(p.paguPaket)]]} />
            <p className="text-justify">{hariIni(p.surat.ba.tanggal)} yang bertempat di Sanggau, bahwa Tim PPK {b.dinas.nama} telah melakukan evaluasi pengadaan {rekening.uraian} dengan uraian pembahasan sebagai berikut:</p>
            <h3 className={`${butir} font-bold`}>I. ACUAN/DASAR HUKUM</h3>
            <p>1. Nota Dinas Nomor: {p.surat.nota.nomor || KOSONG}</p>
            <h3 className={`${butir} font-bold`}>II. DATA UMUM KEGIATAN</h3>
            <Data isi={[
                ["1. Nama Pekerjaan", paket.nama], ["2. Lokasi Pekerjaan", instansi(b)], ["3. Nama PPK", pa?.nama], ["4. Nilai Pagu", uang(p.paguPaket)], ["5. Nilai HPS", uang(h.total)], ["6. Tahun Anggaran", subKegiatan.tahun], ["7. Kode RUP", paket.kodeRup],
                ["8. Kelompok Nilai HPS", KELOMPOK_HPS.find(([, bawah, atas]) => h.total > bawah && h.total <= atas)?.[0] ?? "Nilai HPS > Rp100.000.000.000"],
                ["9. Kualifikasi Usaha", p.kualifikasi], ["10. Waktu Pelaksanaan", `Sampai dengan ${tgl(p.batasWaktu)}`], ["11. Lingkup Pekerjaan", paket.nama],
            ]} />
            <p className={butir}>12. Item pekerjaan yang dibutuhkan (tercantum di HPS)</p>
            <table className={TABEL}>
                <thead><tr><th>No. Mata Pembayaran</th><th>Uraian</th><th>Satuan</th><th>Perkiraan Kuantitas</th><th>Harga</th></tr></thead>
                <tbody>{p.barang.map((x, i) => <tr key={i}><td>{subKegiatan.kodeKegiatan} {rekening.kode}</td><td>{x.uraian}</td><td>{x.satuan}</td><td className={KANAN}>{angka(x.volume)}</td><td className={KANAN}>{uang(x.harga)}</td></tr>)}</tbody>
            </table>
            <p className={butir}>13. Item pekerjaan yang tercantum pada E-Katalog (atribut produk)</p>
            <table className={TABEL}>
                <thead><tr><th>Kategori Level 1</th><th>Kategori Level 2</th><th>Kategori Level 3</th><th>Nama Produk</th><th>Satuan Pengukuran</th></tr></thead>
                <tbody>
                    {p.barang.map((x, i) => {
                        const level = x.kategori.split(">").map((k) => k.trim());
                        return <tr key={i}>{[0, 1, 2].map((l) => <td key={l}>{level[l] || "-"}</td>)}<td>{x.produk || x.uraian}</td><td>{x.satuan}</td></tr>;
                    })}
                </tbody>
            </table>
            <p className={butir}>14. Perbandingan total harga seluruh item pekerjaan dari seluruh penyedia yang tayang</p>
            <table className={`${TABEL} text-[9pt]`}>
                <thead>
                    <tr><th rowSpan={2}>Item Pekerjaan</th><th rowSpan={2}>Total HPS</th>{penyedia.map((x) => <th key={x.i} colSpan={2}>{x.nama}</th>)}</tr>
                    <tr>{penyedia.flatMap((x) => [<th key={`s${x.i}`}>Harga Satuan Tayang</th>, <th key={`t${x.i}`}>Total Harga</th>])}</tr>
                </thead>
                <tbody>
                    {p.barang.map((x, i) => (
                        <tr key={i}>
                            <td>{x.produk || x.uraian}</td><td className={KANAN}>{uang(h.barang[i].jumlah)}</td>
                            {penyedia.flatMap(({ i: k }) => [x.hargaTayang[k], x.volume * x.hargaTayang[k]].map((n, m) => <td key={`${k}${m}`} className={KANAN}>{n > 0 ? uang(n) : "-"}</td>))}
                        </tr>
                    ))}
                    <tr className="font-bold"><td>Jumlah</td><td className={KANAN}>{uang(h.total)}</td>{penyedia.map(({ i }) => <td key={i} colSpan={2} className={KANAN}>{h.penyedia[i] === null ? "Tidak lengkap" : uang(h.penyedia[i])}</td>)}</tr>
                </tbody>
            </table>
            <p className="mt-1 text-justify">Penyedia yang mencantumkan harga produk pada E-Katalog INAPROC dengan item pekerjaan lengkap sesuai kebutuhan dan spesifikasi paket ini berjumlah {lengkap.length || KOSONG} penyedia. Tangkapan layar harga satuan tayang masing-masing penyedia terlampir.</p>
            <p className={butir}>15. Penyedia dengan harga total terendah: {terendah.length ? `${terendah.map((x) => x.nama).join(", ")} dengan total ${uang(h.penyedia[h.termurah!]!)}` : KOSONG}.</p>
            <p className={butir}>16. Verifikasi penyedia {p.terpilih !== null && p.penyedia[p.terpilih]} (berdasarkan persyaratan penyedia yang tercantum pada dokumen pengumuman pendaftaran)</p>
            <table className={TABEL}>
                <thead><tr><th>No</th><th>Uraian</th><th className="w-40">Memenuhi / Tidak Memenuhi</th></tr></thead>
                <tbody>{VERIFIKASI.map((syarat, i) => <tr key={syarat}><td>{i + 1}</td><td>{syarat}</td><td>{p.verifikasi[i]}</td></tr>)}</tbody>
            </table>
            <p className={butir}>17. Memerlukan klarifikasi lapangan: {p.klarifikasi || KOSONG}</p>
            <p className={`${butir} text-justify`}>18. Dari hasil verifikasi, calon penyedia yang memiliki item pekerjaan lengkap sesuai kebutuhan, memiliki kualifikasi usaha yang sesuai, serta memenuhi persyaratan administrasi dan teknis adalah <strong>{terpilih}</strong>.</p>
            <p className="mt-3 text-justify">Selanjutnya apabila disetujui oleh PA/KPA, kami akan segera memproses transaksi pembelian pada sistem E-Katalog. Demikian Berita Acara Pemilihan Calon Penyedia ini dibuat untuk dapat digunakan sebagaimana mestinya.</p>
            <TandaTangan atas="Pengguna Anggaran" pejabat={pa} />
        </>
    );
}

function KertasKerja(b: BahanSurat) {
    const { p, paket, subKegiatan } = b;
    const h = hitungPersiapan(p);
    const penyedia = h.penyedia.filter((n) => n !== null).length;
    const otomatis = {
        metode: `${paket.metode} sesuai RUP`, sumberDana: p.sumberDana, nilai: uang(h.total), waktu: `Sampai ${tgl(p.batasWaktu)}`,
        jumlahPenyedia: penyedia ? `${penyedia} (${terbilang(penyedia).trim()}) penyedia` : "",
    };
    return (
        <>
            <Kop {...b} />
            <div className="mb-3 text-center font-bold">
                <h2 className="text-[13pt]">KERTAS KERJA DOKUMEN PERSIAPAN PENGADAAN E-PURCHASING</h2>
                <p>Nomor: {p.surat.kertas.nomor || KOSONG}</p>
            </div>
            <Data isi={[["Perangkat Daerah", instansi(b)], ["Untuk Pekerjaan", paket.nama], ["Program", p.program], ["Kegiatan", p.kegiatan], ["Sub Kegiatan", subKegiatan.nama]]} />
            <table className={TABEL}>
                <thead><tr><th className="w-10">No.</th><th>Kegiatan</th><th className="w-48">Hasil</th></tr></thead>
                {KERTAS_KERJA.map((k) => (
                    <tbody key={k.judul}>
                        <tr className="break-after-avoid font-bold"><td colSpan={3}>{k.judul}</td></tr>
                        {k.butir.map((x, i) => (
                            <tr key={x.teks}><td>{i + 1}</td><td>{x.teks}</td><td>{x.otomatis ? otomatis[x.otomatis] || KOSONG : (x.kunci && p.kertasKerja[x.kunci]) || x.pilihan?.join(" / ")}</td></tr>
                        ))}
                    </tbody>
                ))}
            </table>
            <TandaTangan atas={<>Sanggau, {tgl(p.surat.kertas.tanggal)}<br />Pengguna Anggaran</>} pejabat={b.pa} />
        </>
    );
}

export const DOKUMEN: Record<KodeSurat, (b: BahanSurat) => ReactNode> = { nota: Nota, permohonan: Permohonan, spesifikasi: Spesifikasi, ba: BeritaAcara, kertas: KertasKerja };
