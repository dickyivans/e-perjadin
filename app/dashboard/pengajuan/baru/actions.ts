"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createPengajuan(data: {
    uraian: string;
    pdId: string;
    subKegiatanId: string;
    tglMulai: string;
    tglSelesai: string;
    tujuan: string;
    jenisPerjadin: string;
    pegawai: string[];
}) {
    const { uraian, pdId, subKegiatanId, tglMulai, tglSelesai, tujuan, jenisPerjadin, pegawai } = data;

    try {
        const mulai = new Date(tglMulai);
        const selesai = new Date(tglSelesai);

        if (isNaN(mulai.getTime()) || isNaN(selesai.getTime())) {
            return { error: "Format tanggal tidak valid." };
        }

        const diffTime = selesai.getTime() - mulai.getTime();
        const jumlahHari = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

        if (jumlahHari <= 0) {
            return { error: "Tanggal selesai harus setelah tanggal mulai." };
        }

        if (pegawai.length === 0) {
            return { error: "Pilih minimal satu orang pelaksana." };
        }

        if (!subKegiatanId) {
            return { error: "Harap pilih sub kegiatan anggaran." };
        }

        await prisma.$transaction(async (tx) => {
            // 1. Simpan Header Pengajuan
            const pengajuan = await tx.pengajuan.create({
                data: {
                    uraianKegiatan: uraian,
                    perangkatDaerahId: parseInt(pdId),
                    subKegiatanId: parseInt(subKegiatanId),
                    tglMulai: mulai,
                    tglSelesai: selesai,
                    tujuan: tujuan,
                    jumlahHari: jumlahHari,
                    jenisPerjadin: jenisPerjadin,
                    noSuratTugas: "-",
                    noSPPD: "-",
                    asal: "Kabupaten Sanggau",
                    status: "PENGAJUAN",
                },
            });

            // 2. Hubungkan Pegawai (Pivot Table)
            const pegawaiData = pegawai.map((nip) => ({
                pengajuanId: pengajuan.id,
                pegawaiNip: nip,
            }));

            await tx.pegawaiOnPengajuan.createMany({
                data: pegawaiData,
            });
        });

    } catch (error) {
        console.error("Database Error:", error);
        return { error: "Gagal menyimpan data ke database." };
    }

    revalidatePath("/dashboard/pengajuan");
    redirect("/dashboard/pengajuan");
}

/**
 * Updated: Menerima nomor surat DAN URL file PDF
 */
export async function approvePengajuan(
    id: string,
    formData: {
        noSuratTugas: string;
        noSPPD: string;
        urlSuratTugas: string;
        urlSPPD: string
    }
) {
    try {
        await prisma.pengajuan.update({
            where: { id },
            data: {
                status: "PERJALANAN_DINAS",
                noSuratTugas: formData.noSuratTugas,
                noSPPD: formData.noSPPD,
                urlSuratTugas: formData.urlSuratTugas,
                urlSPPD: formData.urlSPPD,
            }
        });

        revalidatePath(`/dashboard/pengajuan/${id}`);
        revalidatePath("/dashboard/pengajuan");
        return { success: true };
    } catch (error) {
        console.error("Approve Error:", error);
        return { error: "Gagal menyetujui pengajuan." };
    }
}

export async function rejectPengajuan(id: string) {
    try {
        await prisma.pengajuan.update({
            where: { id },
            data: { status: "DITOLAK" }
        });
        revalidatePath(`/dashboard/pengajuan/${id}`);
        revalidatePath("/dashboard/pengajuan");
        return { success: true };
    } catch (error) {
        return { error: "Gagal menolak pengajuan." };
    }
}

export async function submitReporting(
    id: string,
    data: {
        urlLaporan: string;
        isTanpaHotel: boolean;
        biayaTambahan: number;
        keteranganTambahan: string;
        kendaraan: {
            jenis: string;
            dari: string;
            tujuan: string;
            namaTravel: string;
            harga: number;
            tiketUrl?: string | null;
        }[];
        penginapan: {
            namaHotel: string;
            kota: string;
            checkIn: string;
            checkOut: string;
            hargaPerMalam: number;
            jumlahMalam: number;
            bookingUrl?: string | null;
        }[];
    }
) {
    try {
        await prisma.$transaction(async (tx) => {
            // 1. Hitung Total Biaya Riil
            const totalKendaraan = data.kendaraan.reduce((sum, v) => sum + v.harga, 0);
            const totalPenginapan = data.isTanpaHotel
                ? 450000 // Nilai flat jika tanpa hotel
                : data.penginapan.reduce((sum, p) => sum + (p.hargaPerMalam * p.jumlahMalam), 0);

            const totalBiayaRiil = totalKendaraan + totalPenginapan + data.biayaTambahan;

            // 2. Ambil data pengajuan untuk mendapatkan subKegiatanId
            const pengajuanLama = await tx.pengajuan.findUnique({
                where: { id },
                select: { subKegiatanId: true }
            });

            if (!pengajuanLama) throw new Error("Data pengajuan tidak ditemukan");

            // 3. Update Status dan Laporan Utama
            await tx.pengajuan.update({
                where: { id },
                data: {
                    status: "PENCAIRAN",
                    urlLaporan: data.urlLaporan,
                    biayaTambahan: data.biayaTambahan,
                    keteranganTambahan: data.keteranganTambahan,
                    totalBiayaRiil: totalBiayaRiil, // Simpan total ke header
                },
            });

            // 4. Update Pagu Terpakai di SubKegiatan (LOGIK UTAMA)
            await tx.subKegiatan.update({
                where: { id: pengajuanLama.subKegiatanId },
                data: {
                    paguTerpakai: {
                        increment: totalBiayaRiil // Menambah nilai yang sudah ada
                    }
                }
            });

            // 5. Bersihkan dan Simpan Rincian (Kendaraan & Penginapan)
            await tx.kendaraan.deleteMany({ where: { pengajuanId: id } });
            await tx.penginapan.deleteMany({ where: { pengajuanId: id } });

            if (data.kendaraan.length > 0) {
                await tx.kendaraan.createMany({
                    data: data.kendaraan.map((v) => ({
                        pengajuanId: id,
                        jenis: v.jenis,
                        dari: v.dari,
                        tujuan: v.tujuan,
                        namaTravel: v.namaTravel,
                        harga: v.harga,
                        tiketUrl: v.tiketUrl
                    })),
                });
            }

            if (data.isTanpaHotel) {
                await tx.penginapan.create({
                    data: {
                        pengajuanId: id,
                        namaHotel: "Tanpa Hotel (Flat 30%)",
                        kota: "-",
                        checkIn: new Date(),
                        checkOut: new Date(),
                        jumlahMalam: 1,
                        hargaPerMalam: 450000,
                        totalHarga: 450000,
                    },
                });
            } else if (data.penginapan.length > 0) {
                await tx.penginapan.createMany({
                    data: data.penginapan.map((p) => ({
                        pengajuanId: id,
                        namaHotel: p.namaHotel,
                        kota: p.kota,
                        checkIn: new Date(p.checkIn),
                        checkOut: new Date(p.checkOut),
                        jumlahMalam: p.jumlahMalam,
                        hargaPerMalam: p.hargaPerMalam,
                        totalHarga: p.hargaPerMalam * p.jumlahMalam,
                        bookingUrl: p.bookingUrl
                    })),
                });
            }
        });

        revalidatePath(`/dashboard/pengajuan/${id}`);
        revalidatePath("/dashboard/pengajuan");
        revalidatePath("/dashboard/anggaran"); // Pastikan halaman pagu di-refresh
        return { success: true };
    } catch (error) {
        console.error("Reporting Error:", error);
        return { error: "Gagal memproses laporan dan memotong anggaran." };
    }
}