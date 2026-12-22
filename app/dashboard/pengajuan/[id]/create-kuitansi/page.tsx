import { prisma } from "@/lib/prisma";
import { kodeRekeningLengkap } from "@/lib/anggaran";
import { notFound } from "next/navigation";
import { isoValid, isoWib } from "@/lib/pejabat";
import { pejabatDinas } from "@/lib/pejabatDinas";
import { biayaPelaksana } from "@/lib/pencairan";
import KuitansiPreviewClient from "@/components/KuitansiPreviewClient";
import { KuitansiData } from "@/components/KuitansiPDFTemplate";
import { TARIF_PENGINAPAN_PER_MALAM, PERSEN_TANPA_HOTEL } from "@/lib/penginapan";

interface PageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ tanggal?: string }>;
}

export default async function CreateKuitansiPage({ params, searchParams }: PageProps) {
    const { id } = await params;

    const rawData = await prisma.pengajuan.findUnique({
        where: { id: id },
        include: {
            perangkatDaerah: true,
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
            penginapan: true,
            biayaPegawai: true,
            tujuan: true,
            pptk: true, // Include the stored PPTK relation
            rekening: true,
            penerima: true,
        }
    });

    if (!rawData) notFound();
    rawData.pegawai.sort((a, b) => a.urutan - b.urutan); // urutan sesuai pilihan di form

    // Bulan kuitansi dan pejabatnya mengikuti tanggal laporan biaya dikirim, kecuali tanggal lain dipilih
    const { tanggal: dipilih } = await searchParams;
    const dikirim = await prisma.logAnggaran.findFirst({ where: { pengajuanId: id }, orderBy: { createdAt: "asc" } });
    const tanggal = isoValid(dipilih) ? dipilih : isoWib(dikirim?.createdAt);
    const [bendahara, kepala] = await Promise.all([
        pejabatDinas(rawData.perangkatDaerahId, "BENDAHARA_DINAS", tanggal),
        pejabatDinas(rawData.perangkatDaerahId, "ADMIN_DINAS", tanggal),
    ]);

    // Use stored PPTK from submission, fallback to ADMIN_BIDANG if not set (legacy data)
    const pptkData = rawData.pptk ?? await prisma.pegawai.findFirst({
        where: {
            perangkatDaerahId: rawData.perangkatDaerahId,
            role: "ADMIN_BIDANG"
        }
    });

    // Penerima kuitansi total: pilihan di form, kosong = PPTK
    const penerimaTotal = rawData.penerima ?? pptkData;

    const kodeBidang = rawData.subKegiatan?.bidang?.kodeSurat || "";
    const fullNomor = `/${kodeBidang}`;

    // Common Data
    const tujuanList = rawData.tujuan?.map(t => t.namaKota).join(", ") || "................................";
    const tglMulai = rawData.tglMulai.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const tglSelesai = rawData.tglSelesai.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const tanggalPerjadin = tglMulai === tglSelesai ? tglMulai : `${tglMulai} s.d. ${tglSelesai}`;
    const bulanTahun = new Date(tanggal).toLocaleDateString('id-ID', {
        timeZone: 'UTC',
        month: 'long',
        year: 'numeric'
    });
    const formattedDate = `\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0 ${bulanTahun}`;

    // Determine the correct "jenis biaya perjalanan dinas" label
    // - Dalam Provinsi + all destinations within Kabupaten Sanggau → "Dalam Daerah"
    // - Dalam Provinsi + any destination outside Kabupaten Sanggau → "Biasa"
    // - Luar Provinsi → keep as-is
    const tujuanNames = rawData.tujuan?.map(t => t.namaKota) || [];
    const isWithinSanggau = tujuanNames.length > 0 &&
        tujuanNames.every(nama => nama.toLowerCase().includes("sanggau"));
    const jenisBiaya = rawData.jenisPerjadin === "Dalam Provinsi"
        ? (isWithinSanggau ? "Dalam Daerah" : "Biasa")
        : rawData.jenisPerjadin;


    // Helper to calculate cost details
    const kuitansiList: KuitansiData[] = rawData.pegawai.map((p, index) => {
        const peg = p.pegawai;
        const nip = peg.nip;

        // 1. Transport
        const vehicles = rawData.kendaraan.filter(k => k.pegawaiNip === nip);
        const totalTransport = vehicles.reduce((sum, v) => sum + Number(v.harga), 0);
        const distinctPrices = Array.from(new Set(vehicles.map(v => Number(v.harga))));
        let transportLabel = "Paket";
        let transportQty = 1;
        let transportRate = totalTransport;

        if (vehicles.length > 0 && distinctPrices.length === 1) {
            transportLabel = "Kali";
            transportQty = vehicles.length;
            transportRate = distinctPrices[0];
        }

        // 2. Penginapan (hotel) + baris terpisah untuk malam tanpa hotel (30%)
        const allHotels = rawData.penginapan.filter(h => h.pegawaiNip === nip);
        const tanpaHotel = allHotels.filter(h => h.namaHotel === "Tanpa Hotel");
        const hotels = allHotels.filter(h => h.namaHotel !== "Tanpa Hotel");
        const totalHotel = hotels.reduce((sum, h) => sum + Number(h.totalHarga), 0);
        const total30 = tanpaHotel.reduce((sum, h) => sum + Number(h.totalHarga), 0);

        let hotelLabel = "Malam";
        const totalNights = hotels.reduce((sum, h) => sum + h.jumlahMalam, 0);
        let hotelQty = totalNights;
        let hotelRate = totalNights > 0 ? totalHotel / totalNights : 0;

        const distinctHotelRates = Array.from(new Set(hotels.map(h => Number(h.hargaPerMalam))));
        if (hotels.length > 0 && distinctHotelRates.length === 1) {
            hotelRate = distinctHotelRates[0];
        } else if (hotels.length > 0) {
            hotelLabel = "Paket";
            hotelQty = 1;
            hotelRate = totalHotel;
        }

        const penginapan30 = {
            jml: tanpaHotel.reduce((sum, h) => sum + h.jumlahMalam, 0),
            satuan: "Malam",
            // tarif yang tersimpan saat laporan (500rb Pontianak / 350rb kecamatan / lainnya)
            harga: Number(tanpaHotel[0]?.hargaPerMalam ?? TARIF_PENGINAPAN_PER_MALAM),
            persen: PERSEN_TANPA_HOTEL,
            total: total30,
        };

        // 3. Uang Harian
        const costs = rawData.biayaPegawai.filter(b => b.pegawaiNip === nip);
        const totalBiayaLain = costs.reduce((sum, c) => sum + Number(c.jumlah), 0);

        const days = rawData.jumlahHari;
        const dailyRate = days > 0 ? totalBiayaLain / days : 0;

        const grandTotal = biayaPelaksana(rawData, nip);

        return {
            nomor: fullNomor,
            tahunAnggaran: rawData.subKegiatan.tahun.toString(),
            kodeRekening: kodeRekeningLengkap(rawData.subKegiatan.kodeKegiatan, rawData.rekening?.kode),
            sudahTerimaDari: `PENGGUNA ANGGARAN ${rawData.perangkatDaerah.nama.toUpperCase()} KAB.SANGGAU`,
            uangSejumlah: grandTotal,
            untukPembayaran: `Biaya Perjalanan Dinas ${jenisBiaya} a.n. ${peg.nama} ke ${tujuanList} sesuai ST No : ${rawData.noSuratTugas} dan SPPD No : 000.1.2.3/${rawData.noSPPD}, Tanggal ${tanggalPerjadin}`,
            tempat: "Sanggau",
            tanggal: formattedDate,

            rincian: {
                biayaTambahanList: costs.map(c => ({
                    label: c.keterangan || "Biaya Tambahan",
                    jml: days,
                    satuan: "Hari",
                    harga: days > 0 ? Number(c.jumlah) / days : 0,
                    total: Number(c.jumlah)
                })),
                penginapan: {
                    jml: hotelQty,
                    satuan: hotelLabel,
                    harga: hotelRate,
                    total: totalHotel
                },
                penginapan30,
                transport: {
                    jml: transportQty,
                    satuan: transportLabel,
                    harga: transportRate,
                    total: totalTransport
                }
            },

            bendahara: {
                nama: bendahara?.nama || "................................",
                pangkatGol: bendahara?.pangkatGol || "................................",
                nip: bendahara?.nip || "................................",
                jabatan: "Bendahara Pengeluaran"
            },
            kepala: {
                nama: kepala?.nama || "................................",
                pangkatGol: kepala?.pangkatGol || "................................",
                nip: kepala?.nip || "................................",
            },
            penerima: {
                nama: peg.nama,
                nip: peg.nip,
                pangkatGol: peg.pangkatGol,
                jabatan: peg.jabatan
            },
            pptK: {
                nama: pptkData?.nama || "................................",
                nip: pptkData?.nip || "................................",
                pangkatGol: pptkData?.pangkatGol || "................................",
                jabatan: pptkData?.jabatan || "PPTK"
            }
        };
    });

    // --- Aggregate Receipt Data ---
    const globalTransport = rawData.kendaraan.reduce((acc, curr) => acc + Number(curr.harga), 0);
    const globalHotel = rawData.penginapan.reduce((acc, curr) => acc + Number(curr.totalHarga), 0);
    const globalBiayaPegawai = rawData.biayaPegawai.reduce((acc, curr) => acc + Number(curr.jumlah), 0);
    const globalGrandTotal = globalTransport + globalHotel + globalBiayaPegawai;

    // Aggregate additional costs by description (keterangan)
    const aggregateBiayaMap = new Map<string, number>();
    rawData.biayaPegawai.forEach(b => {
        const key = b.keterangan || "Biaya Tambahan";
        const current = aggregateBiayaMap.get(key) || 0;
        aggregateBiayaMap.set(key, current + Number(b.jumlah));
    });

    const aggregateBiayaList = Array.from(aggregateBiayaMap.entries()).map(([label, total]) => ({
        label,
        jml: rawData.jumlahHari, // Assuming same duration for everyone
        satuan: "Hari",
        harga: rawData.jumlahHari > 0 ? total / rawData.jumlahHari : 0,
        total
    }));

    const penerimaUtama = rawData.pegawai[0]?.pegawai;
    const jumlahPegawai = rawData.pegawai.length;
    const namaPenerimaPembayaran = jumlahPegawai > 1
        ? `${penerimaUtama?.nama || "................................"} CS`
        : (penerimaUtama?.nama || "................................");

    // Aggregate Item — recipient is penerimaTotal
    const aggregateData: KuitansiData = {
        nomor: fullNomor,
        tahunAnggaran: rawData.subKegiatan.tahun.toString(),
        kodeRekening: kodeRekeningLengkap(rawData.subKegiatan.kodeKegiatan, rawData.rekening?.kode),
        sudahTerimaDari: `PENGGUNA ANGGARAN ${rawData.perangkatDaerah.nama.toUpperCase()} KAB.SANGGAU`,
        uangSejumlah: globalGrandTotal,
        untukPembayaran: `Biaya Perjalanan Dinas ${jenisBiaya} a.n. ${namaPenerimaPembayaran} ke ${tujuanList} sesuai ST No : ${rawData.noSuratTugas} dan SPPD No : 000.1.2.3/${rawData.noSPPD}, Tanggal ${tanggalPerjadin}`,
        tempat: "Sanggau",
        tanggal: formattedDate,
        rincian: {
            biayaTambahanList: aggregateBiayaList,
            penginapan: {
                jml: 1, // Global aggregate usually just shows total
                satuan: "Paket",
                harga: globalHotel,
                total: globalHotel
            },
            transport: {
                jml: 1,
                satuan: "Paket",
                harga: globalTransport,
                total: globalTransport
            }
        },
        bendahara: {
            nama: bendahara?.nama || "................................",
            pangkatGol: bendahara?.pangkatGol || "................................",
            nip: bendahara?.nip || "................................",
            jabatan: "Bendahara Pengeluaran"
        },
        kepala: {
            nama: kepala?.nama || "................................",
            pangkatGol: kepala?.pangkatGol || "................................",
            nip: kepala?.nip || "................................",
        },
        penerima: {
            nama: penerimaTotal?.nama || "................................",
            nip: penerimaTotal?.nip || "................................",
            pangkatGol: penerimaTotal?.pangkatGol || "................................",
            jabatan: penerimaTotal?.jabatan || "PPTK"
        },
        pptK: {
            nama: pptkData?.nama || "................................",
            nip: pptkData?.nip || "................................",
            pangkatGol: pptkData?.pangkatGol || "................................",
            jabatan: pptkData?.jabatan || "PPTK"
        },
        isAggregate: true
    };

    const kopData = rawData.perangkatDaerah;

    // Combine: Aggregate First, then Details
    const finalData = [aggregateData, ...kuitansiList];

    return <KuitansiPreviewClient data={finalData} kopData={kopData} tanggal={tanggal} />;
}