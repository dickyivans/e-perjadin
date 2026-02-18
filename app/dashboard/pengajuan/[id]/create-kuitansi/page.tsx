import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import KuitansiPreviewClient from "@/components/KuitansiPreviewClient";
import { KuitansiData } from "@/components/KuitansiPDFTemplate";

interface PageProps {
    params: Promise<{ id: string }>;
}

export default async function CreateKuitansiPage({ params }: PageProps) {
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
        }
    });

    if (!rawData) notFound();

    // Signatories
    const bendahara = await prisma.pegawai.findFirst({
        where: {
            perangkatDaerahId: rawData.perangkatDaerahId,
            role: "BENDAHARA_DINAS"
        }
    });

    const kepala = await prisma.pegawai.findFirst({
        where: {
            perangkatDaerahId: rawData.perangkatDaerahId,
            role: "ADMIN_DINAS"
        }
    });

    const pptk = await prisma.pegawai.findFirst({
        where: {
            perangkatDaerahId: rawData.perangkatDaerahId,
            role: "ADMIN_BIDANG"
        }
    });

    const kodeBidang = rawData.subKegiatan?.bidang?.kodeSurat || "";
    // Note: We might want a unique number per person, but usually one SPT has one numbering sequence. 
    // If we need unique numbers per receipt, we might need to append -1, -2 etc.
    // For now, using same number or maybe -Index. 
    // User image just shows "/DISKOMINFO-SP/ 2026", doesn't show index. 
    // I'll stick to the base number for now.
    const fullNomor = `/${kodeBidang}`;

    // Common Data
    const tujuanList = rawData.tujuan?.map(t => t.namaKota).join(", ") || "................................";
    const tglMulai = rawData.tglMulai.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const tglSelesai = rawData.tglSelesai.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const tanggalPerjadin = tglMulai === tglSelesai ? tglMulai : `${tglMulai} s.d. ${tglSelesai}`;
    const bulanTahun = new Date().toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric'
    });
    const formattedDate = `\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0 ${bulanTahun}`;

    // Helper to calculate cost details
    const kuitansiList: KuitansiData[] = rawData.pegawai.map((p, index) => {
        const peg = p.pegawai;
        const nip = peg.nip;

        // 1. Transport
        const vehicles = rawData.kendaraan.filter(k => k.pegawaiNip === nip);
        const totalTransport = vehicles.reduce((sum, v) => sum + Number(v.harga), 0);
        // Logic to determine "Kali" vs "Paket"
        // If all vehicles have same price, assume 'Kali'. Else 'Paket'.
        const distinctPrices = Array.from(new Set(vehicles.map(v => Number(v.harga))));
        let transportLabel = "Paket";
        let transportQty = 1;
        let transportRate = totalTransport;

        if (vehicles.length > 0 && distinctPrices.length === 1) {
            transportLabel = "Kali";
            transportQty = vehicles.length;
            transportRate = distinctPrices[0];
        }

        // 2. Penginapan
        const hotels = rawData.penginapan.filter(h => h.pegawaiNip === nip);
        const totalHotel = hotels.reduce((sum, h) => sum + Number(h.totalHarga), 0);

        let hotelLabel = "Malam";
        let hotelQty = 0;
        let hotelRate = 0;
        let hotelPersen = undefined;

        // Check for "Tanpa Hotel" (30% option)
        const isTanpaHotel = hotels.some(h => h.namaHotel === "Tanpa Hotel");

        if (isTanpaHotel) {
            // Logic: 30% of 500.000 per night
            // Duration is usually (Days - 1)
            hotelLabel = "Malam";
            hotelQty = Math.max(rawData.jumlahHari - 1, 1); // Ensure at least 1 for logic, though 0 nights is possible
            hotelRate = 500000; // Default max rate
            hotelPersen = 30;
            // Note: Total is taken from DB. If DB has 300k, and calc is 2 * 500k * 30% = 300k, it matches.
        } else {
            // Standard Logic
            const totalNights = hotels.reduce((sum, h) => sum + h.jumlahMalam, 0);
            hotelQty = totalNights;
            hotelRate = totalNights > 0 ? totalHotel / totalNights : 0;

            const distinctHotelRates = Array.from(new Set(hotels.map(h => Number(h.hargaPerMalam))));
            if (hotels.length > 0 && distinctHotelRates.length === 1) {
                hotelRate = distinctHotelRates[0];
            } else if (hotels.length > 0) {
                hotelLabel = "Paket";
                hotelQty = 1;
                hotelRate = totalHotel;
            }
        }

        // 3. Uang Harian (Biaya Lain/Pegawai)
        const costs = rawData.biayaPegawai.filter(b => b.pegawaiNip === nip);
        const totalBiayaLain = costs.reduce((sum, c) => sum + Number(c.jumlah), 0);

        // Reverse calc for daily rate
        const days = rawData.jumlahHari;
        const dailyRate = days > 0 ? totalBiayaLain / days : 0;

        const grandTotal = totalTransport + totalHotel + totalBiayaLain;

        return {
            nomor: fullNomor,
            tahunAnggaran: new Date().getFullYear().toString(),
            kodeRekening: rawData.subKegiatan?.kodeKegiatan || "-",
            sudahTerimaDari: `PENGGUNA ANGGARAN ${rawData.perangkatDaerah.nama.toUpperCase()} KAB.SANGGAU`,
            uangSejumlah: grandTotal,
            voorPembayaran: undefined,
            untukPembayaran: `Biaya Perjalanan Dinas ${rawData.jenisPerjadin} a.n. ${peg.nama} ke ${tujuanList} sesuai ST No : ${rawData.noSuratTugas} dan SPPD No : 000.1.2.3/${rawData.noSPPD}, Tanggal ${tanggalPerjadin}`,
            tempat: "Sanggau",
            tanggal: `Sanggau, ${bulanTahun}`,

            rincian: {
                uangHarian: {
                    jml: days,
                    satuan: "Hari",
                    harga: dailyRate,
                    total: totalBiayaLain
                },
                penginapan: {
                    jml: hotelQty,
                    satuan: hotelLabel,
                    harga: hotelRate,
                    persen: hotelPersen,
                    total: totalHotel
                },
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
                nama: pptk?.nama || "................................",
                nip: pptk?.nip || "................................",
                pangkatGol: pptk?.pangkatGol || "................................"
            }
        };
    });

    // --- Aggregate Receipt Data (Original Style) ---
    // Calculate Global Totals
    const globalTransport = rawData.kendaraan.reduce((acc, curr) => acc + Number(curr.harga), 0);
    const globalHotel = rawData.penginapan.reduce((acc, curr) => acc + Number(curr.totalHarga), 0);
    const globalBiayaPegawai = rawData.biayaPegawai.reduce((acc, curr) => acc + Number(curr.jumlah), 0);
    const globalGrandTotal = globalTransport + globalHotel + globalBiayaPegawai;

    const penerimaUtama = rawData.pegawai[0]?.pegawai;
    const jumlahPegawai = rawData.pegawai.length;
    const namaPenerimaPembayaran = jumlahPegawai > 1
        ? `${penerimaUtama?.nama || "................................"} CS`
        : (penerimaUtama?.nama || "................................");

    // Aggregate Item
    const aggregateData: KuitansiData = {
        nomor: fullNomor,
        tahunAnggaran: new Date().getFullYear().toString(),
        kodeRekening: rawData.subKegiatan?.kodeKegiatan || "-",
        sudahTerimaDari: `PENGGUNA ANGGARAN ${rawData.perangkatDaerah.nama.toUpperCase()} KAB.SANGGAU`,
        uangSejumlah: globalGrandTotal,
        untukPembayaran: `Biaya Perjalanan Dinas ${rawData.jenisPerjadin} a.n. ${namaPenerimaPembayaran} ke ${tujuanList} sesuai ST No : ${rawData.noSuratTugas} dan SPPD No : 000.1.2.3/${rawData.noSPPD}, Tanggal ${tanggalPerjadin}`,
        tempat: "Sanggau",
        tanggal: formattedDate,
        rincian: undefined as any, // No detailed rincian for the aggregate receipt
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
            nama: penerimaUtama?.nama || "................................",
            nip: penerimaUtama?.nip || "................................",
            pangkatGol: penerimaUtama?.pangkatGol || "................................",
            jabatan: penerimaUtama?.jabatan || "Pegawai"
        },
        pptK: {
            nama: pptk?.nama || "................................",
            nip: pptk?.nip || "................................",
            pangkatGol: pptk?.pangkatGol || "................................"
        }
    };

    const kopData = rawData.perangkatDaerah;

    // Combine: Aggregate First, then Details
    const finalData = [aggregateData, ...kuitansiList];

    return <KuitansiPreviewClient data={finalData} kopData={kopData} />;
}