import { prisma } from "@/lib/prisma";
import { kodeRekeningLengkap } from "@/lib/anggaran";
import { notFound } from "next/navigation";
import { isoWib } from "@/lib/pejabat";
import { pejabatDinas } from "@/lib/pejabatDinas";
import SPDPreviewClient from "@/components/SPDPreviewClient";

interface PageProps {
    params: Promise<{ id: string }>;
}

export default async function CreateSPPDPage({ params }: PageProps) {
    const { id } = await params;

    const rawData = await prisma.pengajuan.findUnique({
        where: { id: id },
        include: {
            perangkatDaerah: true,
            tujuan: true,
            subKegiatan: {
                include: {
                    bidang: true
                }
            },
            pegawai: {
                include: {
                    pegawai: true
                }
            },
            kendaraan: true,
            rekening: true,
        }
    });

    if (!rawData) notFound();
    rawData.pegawai.sort((a, b) => a.urutan - b.urutan); // urutan sesuai pilihan di form

    // 1. Pejabat penandatangan. SPPD terbit paling lambat di hari berangkat, jadi cetak ulang tidak memakai pejabat baru
    const hariIni = isoWib(), berangkat = isoWib(rawData.tglMulai);
    const tanggal = hariIni < berangkat ? hariIni : berangkat;
    const penandatangan = await pejabatDinas(rawData.perangkatDaerahId, "ADMIN_DINAS", tanggal);

    // 2. Logika Format Tujuan (Mempertahankan nama asli dan Aturan "dan")
    const formatTujuan = (tujuanList: { namaKota: string }[]) => {
        const cleanedTujuan = tujuanList.map(t => t.namaKota);

        if (cleanedTujuan.length === 0) return "-";
        if (cleanedTujuan.length === 1) return cleanedTujuan[0];

        if (cleanedTujuan.length === 2) {
            return `${cleanedTujuan[0]} dan ${cleanedTujuan[1]}`;
        }

        const lastTujuan = cleanedTujuan.pop();
        return `${cleanedTujuan.join(", ")} dan ${lastTujuan}`;
    };

    // 3. Logika Tanggal (7 Spasi Kosong + Bulan + Tahun)
    const bulanTahun = new Date(tanggal).toLocaleDateString('id-ID', {
        timeZone: 'UTC',
        month: 'long',
        year: 'numeric'
    });
    const formattedDate = `\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0 ${bulanTahun}`;

    const kodeBidang = rawData.subKegiatan?.bidang?.kodeSurat || "";
    const fullNomor = `/${kodeBidang}`;

    // 4. Logika untuk Halaman Kedua - Detail Perjalanan
    const detailPerjalanan = rawData.tujuan.map((tujuan, index) => {
        // Untuk tujuan pertama
        if (index === 0) {
            return {
                tiba: tujuan.namaKota,
                tanggalTiba: new Date(rawData.tglMulai).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                }),
                berangkatDari: tujuan.namaKota,
                berangkatKe: rawData.tujuan.length > 1
                    ? rawData.tujuan[1].namaKota
                    : rawData.asal, // Jika hanya satu tujuan, kembali ke asal
                tanggalBerangkat: rawData.tujuan.length > 1
                    ? new Date(rawData.tglMulai).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                    })
                    : new Date(rawData.tglSelesai).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                    })
            };
        }

        // Untuk tujuan kedua dan seterusnya
        const isLastDestination = index === rawData.tujuan.length - 1;
        return {
            tiba: tujuan.namaKota,
            tanggalTiba: new Date(rawData.tglSelesai).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }),
            berangkatDari: tujuan.namaKota,
            berangkatKe: isLastDestination
                ? rawData.asal
                : rawData.tujuan[index + 1].namaKota,
            tanggalBerangkat: new Date(rawData.tglSelesai).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            })
        };
    });

    const formattedData = {
        nomor: fullNomor,
        kodeSurat: kodeBidang,
        lembarKe: "1",
        pegawai: rawData.pegawai.map((p) => ({
            nama: p.pegawai.nama,
            nip: p.pegawai.nip,
            jabatan: p.pegawai.jabatan,
            pangkatGol: p.pegawai.pangkatGol,
            tingkatBiaya: ""
        })),
        tujuan: formatTujuan(rawData.tujuan),
        tempatBerangkat: rawData.asal,
        tanggalBerangkat: new Date(rawData.tglMulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        tanggalKembali: new Date(rawData.tglSelesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        lamanya: `${rawData.jumlahHari} Hari`,
        maksud: rawData.uraianKegiatan,
        alatAngkut: rawData.kendaraan?.[0]?.jenis || "Angkutan Umum",
        instansi: rawData.perangkatDaerah.nama,
        akun: kodeRekeningLengkap(rawData.subKegiatan.kodeKegiatan, rawData.rekening?.kode),
        tanggalDikeluarkan: formattedDate,
        penandatangan: {
            nama: penandatangan?.nama || "................................",
            nip: penandatangan?.nip || "................................",
            jabatan: penandatangan?.jabatan || "Kepala Perangkat Daerah",
            pangkatGol: penandatangan?.pangkatGol || "Pembina Utama Muda (IV/c)"
        },
        detailPerjalanan: detailPerjalanan
    };

    const kopData = rawData.perangkatDaerah;

    return <SPDPreviewClient data={formattedData} kopData={kopData} />;
}