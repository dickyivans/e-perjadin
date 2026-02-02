"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";


interface KendaraanInput {
    jenis: string;
    dari: string;
    tujuan: string;
    namaTravel?: string;
    harga: number;
    tiketUrl?: string;
}

interface PenginapanInput {
    namaHotel: string;
    kota: string;
    checkIn: string | Date;
    checkOut: string | Date;
    jumlahMalam: number;
    hargaPerMalam: number;
    bookingUrl?: string;
}

/**
 * Menerima data pengajuan baru
 */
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
 * APPROVE: Menerima ID dan data file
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
        if (!formData.urlSuratTugas || !formData.urlSPPD) {
            return { error: "URL File tidak ditemukan. Upload gagal?" };
        }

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
        return { error: "Gagal memperbarui database untuk persetujuan." };
    }
}

/**
 * REJECT: Menolak pengajuan
 */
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

/**
 * SUBMIT REPORTING: Laporan setelah perjalanan selesai
 * Penggunaan 'any' telah diganti dengan interface KendaraanInput dan PenginapanInput
 */
export async function submitReporting(
    id: string,
    data: {
        urlLaporan: string;
        isTanpaHotel: boolean;
        biayaTambahan: number;
        keteranganTambahan: string;
        kendaraan: KendaraanInput[];
        penginapan: PenginapanInput[];
    }
) {
    try {
        await prisma.$transaction(async (tx) => {
            // 1. Kalkulasi Biaya Kendaraan
            const totalKendaraan = data.kendaraan.reduce((sum, v) => sum + (v.harga || 0), 0);

            // 2. Kalkulasi Biaya Penginapan
            let totalPenginapan = 0;
            if (data.isTanpaHotel) {
                totalPenginapan = 450000;
            } else {
                totalPenginapan = data.penginapan.reduce((sum, p) => sum + (p.hargaPerMalam * p.jumlahMalam), 0);
            }

            // 3. Total Biaya Akhir
            const totalBiayaRiil = totalKendaraan + totalPenginapan + (Number(data.biayaTambahan) || 0);

            // 4. Ambil data pengajuan
            const pengajuanLama = await tx.pengajuan.findUnique({
                where: { id },
                select: { subKegiatanId: true, noSPPD: true }
            });

            if (!pengajuanLama) throw new Error("Data pengajuan tidak ditemukan");

            // 5. Update Status Pengajuan
            await tx.pengajuan.update({
                where: { id },
                data: {
                    status: "PENCAIRAN",
                    urlLaporan: data.urlLaporan,
                    biayaTambahan: Number(data.biayaTambahan) || 0,
                    keteranganTambahan: data.keteranganTambahan,
                    totalBiayaRiil: totalBiayaRiil,
                },
            });

            // 6. Update Pagu Terpakai
            await tx.subKegiatan.update({
                where: { id: pengajuanLama.subKegiatanId },
                data: {
                    paguTerpakai: { increment: totalBiayaRiil }
                }
            });

            // 7. Catat Log Anggaran
            await tx.logAnggaran.create({
                data: {
                    subKegiatanId: pengajuanLama.subKegiatanId,
                    pengajuanId: id,
                    jumlah: totalBiayaRiil,
                    tipe: "PENGURANGAN",
                    keterangan: `Realisasi biaya SPPD No: ${pengajuanLama.noSPPD}`
                }
            });

            // 8. Kelola Relasi Kendaraan & Penginapan
            await tx.kendaraan.deleteMany({ where: { pengajuanId: id } });
            await tx.penginapan.deleteMany({ where: { pengajuanId: id } });

            if (data.kendaraan.length > 0) {
                await tx.kendaraan.createMany({
                    data: data.kendaraan.map((v) => ({
                        pengajuanId: id,
                        jenis: v.jenis,
                        dari: v.dari,
                        tujuan: v.tujuan,
                        namaTravel: v.namaTravel || "-",
                        harga: v.harga,
                        tiketUrl: v.tiketUrl || ""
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
                        bookingUrl: p.bookingUrl || ""
                    })),
                });
            }
        });

        revalidatePath(`/dashboard/pengajuan/${id}`);
        revalidatePath("/dashboard/pengajuan");
        revalidatePath("/dashboard/anggaran");
        return { success: true };
    } catch (error) {
        console.error("Reporting Error:", error);
        return { error: "Gagal memproses laporan." };
    }
}