// dashboard/pengajuan/baru/action.ts
"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createPengajuan(data: {
    uraian: string;
    pdId: string;
    subKegiatanId: string;
    tglMulai: string;
    tglSelesai: string;
    tujuan: string[];
    jenisPerjadin: string;
    pegawai: string[];
    pptkNip?: string;
}) {
    const { uraian, pdId, subKegiatanId, tglMulai, tglSelesai, tujuan, jenisPerjadin, pegawai, pptkNip } = data;

    try {
        // Validasi input
        if (!uraian || !pdId || !subKegiatanId || !tglMulai || !tglSelesai || !jenisPerjadin) {
            return { error: "Semua field wajib diisi." };
        }

        if (!tujuan || tujuan.length === 0) {
            return { error: "Minimal satu lokasi tujuan harus diisi." };
        }

        if (!pegawai || pegawai.length === 0) {
            return { error: "Minimal satu pelaksana harus dipilih." };
        }

        // Parse tanggal
        const mulai = new Date(tglMulai);
        const selesai = new Date(tglSelesai);

        // Validasi tanggal
        if (isNaN(mulai.getTime()) || isNaN(selesai.getTime())) {
            return { error: "Format tanggal tidak valid." };
        }

        if (selesai < mulai) {
            return { error: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." };
        }

        // Hitung jumlah hari
        const diffTime = selesai.getTime() - mulai.getTime();
        const jumlahHari = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

        // Validasi perangkat daerah exists
        const pdExists = await prisma.perangkatDaerah.findUnique({
            where: { id: parseInt(pdId) }
        });
        if (!pdExists) {
            return { error: "Perangkat Daerah tidak ditemukan." };
        }

        // Validasi sub kegiatan exists
        const subKegExists = await prisma.subKegiatan.findUnique({
            where: { id: parseInt(subKegiatanId) }
        });
        if (!subKegExists) {
            return { error: "Sub Kegiatan tidak ditemukan." };
        }

        // Validasi pegawai exists
        const pegawaiExists = await prisma.pegawai.findMany({
            where: { nip: { in: pegawai } }
        });
        if (pegawaiExists.length !== pegawai.length) {
            return { error: "Beberapa pegawai tidak ditemukan di database." };
        }

        // Create pengajuan dengan transaksi
        const result = await prisma.pengajuan.create({
            data: {
                uraianKegiatan: uraian,
                perangkatDaerahId: parseInt(pdId),
                subKegiatanId: parseInt(subKegiatanId),
                tglMulai: mulai,
                tglSelesai: selesai,
                jumlahHari: jumlahHari,
                jenisPerjadin: jenisPerjadin,
                noSuratTugas: "-",
                noSPPD: "-",
                asal: "Sanggau",
                status: "PENGAJUAN",
                pptkNip: pptkNip || null,
                tujuan: {
                    create: tujuan.map((lokasi) => ({
                        namaKota: lokasi,
                    })),
                },
                pegawai: {
                    create: pegawai.map((nip) => ({
                        pegawai: { connect: { nip: nip } },
                    })),
                },
            },
            include: {
                tujuan: true,
                pegawai: true
            }
        });

        revalidatePath("/dashboard/pengajuan");

        // Return success instead of redirect
        return { success: true, id: result.id };
    } catch (error: unknown) {
        console.error("Database Error:", error);
        const err = error as { code?: string; message?: string };

        // Handle specific Prisma errors
        if (err.code === 'P2002') {
            return { error: "Terjadi kesalahan data unik pada database." };
        }
        if (err.code === 'P2003') {
            return { error: "Data relasi tidak ditemukan. Pastikan semua data referensi valid." };
        }
        if (err.code === 'P2025') {
            return { error: "Data yang direferensikan tidak ditemukan." };
        }

        return { error: `Gagal menyimpan: ${err.message ?? 'Unknown error'}` };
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
        console.error("Reject Error:", error);
        return { error: "Gagal menolak pengajuan." };
    }
}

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
            return { error: "File belum terunggah sempurna." };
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
        return { error: "Gagal memperbarui status pengajuan." };
    }
}

interface DataPegawaiInput {
    pegawaiNip: string;
    isTanpaHotel: boolean;
    biayaTambahanList: {
        jumlah: number;
        keterangan: string;
    }[];
    kendaraan: {
        jenis: string;
        dari: string;
        tujuan: string;
        namaTravel?: string;
        harga: number;
        tiketUrl?: string; // URL sudah di-upload sebelumnya
    }[];
    penginapan: {
        namaHotel: string;
        kota: string;
        checkIn: string | Date;
        checkOut: string | Date;
        jumlahMalam: number;
        hargaPerMalam: number;
        bookingUrl?: string; // URL sudah di-upload sebelumnya
    }[];
}

export async function submitReporting(
    id: string,
    data: {
        urlLaporan: string; // URL sudah di-upload sebelumnya
        dataPegawai: DataPegawaiInput[];
    }
) {
    try {
        // VALIDASI: Semua URL harus sudah ada (sudah diupload di frontend)
        if (!data.urlLaporan) {
            return { error: "File laporan belum diunggah." };
        }

        // Mulai transaksi database (hanya operasi DB, tanpa upload file)
        await prisma.$transaction(async (tx) => {
            // 1. Ambil data pengajuan dasar
            const pengajuan = await tx.pengajuan.findUnique({
                where: { id },
                select: { subKegiatanId: true, noSPPD: true, jumlahHari: true }
            });
            if (!pengajuan) throw new Error("Data pengajuan tidak ditemukan");

            // 2. Bersihkan data lama
            // await tx.kendaraan.deleteMany({ where: { pengajuanId: id } });
            // await tx.penginapan.deleteMany({ where: { pengajuanId: id } });

            interface KendaraanCreateInput {
                pengajuanId: string;
                pegawaiNip: string;
                jenis: string;
                dari: string;
                tujuan: string;
                namaTravel?: string;
                tiketUrl?: string;
                harga: number;
            }
            interface PenginapanCreateInput {
                pengajuanId: string;
                pegawaiNip: string;
                namaHotel: string;
                kota: string;
                checkIn: Date;
                checkOut: Date;
                jumlahMalam: number;
                hargaPerMalam: number;
                totalHarga: number;
                bookingUrl?: string;
            }
            const allKendaraan: KendaraanCreateInput[] = [];
            const allPenginapan: PenginapanCreateInput[] = [];
            let totalBiayaSeluruhPegawai = 0;

            // Calculate opsi 30% penginapan dynamically
            const TARIF_PENGINAPAN_PER_HARI = 500000;
            const jumlahMalam = Math.max(pengajuan.jumlahHari - 1, 1);
            const opsi30Total = Math.round(jumlahMalam * TARIF_PENGINAPAN_PER_HARI * 0.3);

            // 3. Mapping data & perhitungan biaya
            for (const item of data.dataPegawai) {
                const totalK = item.kendaraan.reduce((sum, v) => sum + (Number(v.harga) || 0), 0);
                let totalP = 0;

                if (item.isTanpaHotel) {
                    totalP = opsi30Total;
                    allPenginapan.push({
                        pengajuanId: id,
                        pegawaiNip: item.pegawaiNip,
                        namaHotel: "Tanpa Hotel",
                        kota: "-",
                        checkIn: new Date(),
                        checkOut: new Date(),
                        jumlahMalam: jumlahMalam,
                        hargaPerMalam: TARIF_PENGINAPAN_PER_HARI,
                        totalHarga: opsi30Total,
                    });
                } else {
                    const validPenginapan = (item.penginapan || []).filter(p => {
                        const checkIn = p.checkIn ? new Date(p.checkIn) : null;
                        const checkOut = p.checkOut ? new Date(p.checkOut) : null;
                        const isValidDate = (d: Date | null) => d && !isNaN(d.getTime());
                        const hasValidDates = isValidDate(checkIn) && isValidDate(checkOut);
                        const hasHotelInfo = (p.namaHotel && String(p.namaHotel).trim()) || (p.jumlahMalam && Number(p.jumlahMalam) > 0);
                        return hasValidDates && hasHotelInfo;
                    });
                    validPenginapan.forEach(p => {
                        const checkIn = new Date(p.checkIn);
                        const checkOut = new Date(p.checkOut);
                        const jumlahMalam = Number(p.jumlahMalam) || 1;
                        const hargaPerMalam = Number(p.hargaPerMalam) || 0;
                        const subTotalP = hargaPerMalam * jumlahMalam;
                        totalP += subTotalP;
                        allPenginapan.push({
                            pengajuanId: id,
                            pegawaiNip: item.pegawaiNip,
                            namaHotel: (p.namaHotel && String(p.namaHotel).trim()) || "-",
                            kota: (p.kota && String(p.kota).trim()) || "-",
                            checkIn,
                            checkOut,
                            jumlahMalam,
                            hargaPerMalam,
                            totalHarga: subTotalP,
                            bookingUrl: p.bookingUrl || ""
                        });
                    });
                }

                (item.kendaraan || []).filter(v => (v.jenis && String(v.jenis).trim()) || (Number(v.harga) || 0) > 0).forEach(v => {
                    allKendaraan.push({
                        jenis: (v.jenis && String(v.jenis).trim()) || "-",
                        dari: (v.dari && String(v.dari).trim()) || "-",
                        tujuan: (v.tujuan && String(v.tujuan).trim()) || "-",
                        namaTravel: v.namaTravel || "",
                        tiketUrl: v.tiketUrl || "",
                        harga: Number(v.harga) || 0,
                        pengajuanId: id,
                        pegawaiNip: item.pegawaiNip
                    });
                });

                const totalBiayaTambahan = (item.biayaTambahanList || []).reduce((sum, b) => sum + (Number(b.jumlah) || 0), 0);
                totalBiayaSeluruhPegawai += (totalK + totalP + totalBiayaTambahan);
            }

            // 4. Batch Insert (parallel - reduces round-trips)
            await Promise.all([
                allPenginapan.length > 0 ? tx.penginapan.createMany({ data: allPenginapan }) : Promise.resolve(),
                allKendaraan.length > 0 ? tx.kendaraan.createMany({ data: allKendaraan }) : Promise.resolve(),
            ]);

            // 5. Create BiayaTambahanPegawai entries
            const biayaTambahanToCreate: { pengajuanId: string; pegawaiNip: string; jumlah: Prisma.Decimal; keterangan: string | null }[] = [];
            for (const item of data.dataPegawai) {
                if (item.biayaTambahanList && item.biayaTambahanList.length > 0) {
                    item.biayaTambahanList.forEach(biaya => {
                        if (Number(biaya.jumlah) > 0) {
                            biayaTambahanToCreate.push({
                                pengajuanId: id,
                                pegawaiNip: item.pegawaiNip,
                                jumlah: new Prisma.Decimal(biaya.jumlah),
                                keterangan: biaya.keterangan || null,
                            });
                        }
                    });
                }
            }
            if (biayaTambahanToCreate.length > 0) {
                await tx.biayaTambahanPegawai.createMany({
                    data: biayaTambahanToCreate,
                });
            }

            // 6. Update pengajuan, subKegiatan, logAnggaran (parallel - reduces round-trips)
            await Promise.all([
                tx.pengajuan.update({
                    where: { id },
                    data: {
                        status: "PENCAIRAN",
                        urlLaporan: data.urlLaporan,
                        totalBiayaRiil: totalBiayaSeluruhPegawai,
                    },
                }),
                tx.subKegiatan.update({
                    where: { id: pengajuan.subKegiatanId },
                    data: { paguTerpakai: { increment: totalBiayaSeluruhPegawai } }
                }),
                tx.logAnggaran.create({
                    data: {
                        subKegiatanId: pengajuan.subKegiatanId,
                        pengajuanId: id,
                        jumlah: totalBiayaSeluruhPegawai,
                        tipe: "PENGURANGAN",
                        keterangan: `Realisasi kolektif SPPD No: ${pengajuan.noSPPD}`
                    }
                }),
            ]);

        }, {
            timeout: 15000,
            maxWait: 10000
        });

        revalidatePath("/dashboard/pengajuan");
        revalidatePath(`/dashboard/pengajuan/${id}`);
        return { success: true };

    } catch (error: unknown) {
        console.error("Critical Error:", error);
        const err = error as { code?: string; message?: string };
        if (err.code === 'P2028') {
            return { error: "Transaksi database timeout. Silakan coba lagi." };
        }
        if (err.code === 'P6005') {
            return { error: "Transaksi terlalu lama. Coba kurangi jumlah data." };
        }
        return { error: `Gagal: ${err.message ?? 'Unknown error'}` };
    }
}