// dashboard/pengajuan/baru/action.ts
"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession, ROLE_PENYETUJU } from "@/lib/auth";
import { cekPerkiraan, koreksiAnggaran, pastikanCukup, sisaRekening, type Tx } from "@/lib/realisasi";
import { STATUS_BISA_EDIT } from "@/lib/utils";
import { hitungOpsi30, TARIF_PENGINAPAN_PER_MALAM } from "@/lib/penginapan";

export type PengajuanInput = {
    uraian: string;
    pdId: string;
    subKegiatanId: string;
    rekeningId?: string; // wajib bila sub kegiatan punya rincian DPA
    perkiraanBiaya: string; // hanya boleh kosong saat mengedit pengajuan lama yang belum punya perkiraan
    tglMulai: string;
    tglSelesai: string;
    tujuan: string[];
    jenisPerjadin: string;
    pegawai: string[];
    pptkNip?: string;
    penerimaNip?: string; // penerima kuitansi total, kosong = PPTK
    noSuratTugas?: string; // kosong = menyusul, disimpan "-"
    noSPPD?: string;
};

type ActionResult = { error?: string; success?: boolean; id?: string };

// Validasi bersama untuk create & update
async function validatePengajuan(data: PengajuanInput) {
    const { uraian, pdId, subKegiatanId, rekeningId, tglMulai, tglSelesai, tujuan, jenisPerjadin, pegawai } = data;

    if (!uraian || !pdId || !subKegiatanId || !tglMulai || !tglSelesai || !jenisPerjadin) {
        return { error: "Semua field wajib diisi." } as const;
    }
    if (!tujuan || tujuan.length === 0) {
        return { error: "Minimal satu lokasi tujuan harus diisi." } as const;
    }
    if (!pegawai || pegawai.length === 0) {
        return { error: "Minimal satu pelaksana harus dipilih." } as const;
    }
    if (new Set(pegawai).size !== pegawai.length) {
        return { error: "Pelaksana tidak boleh dipilih lebih dari sekali." } as const;
    }

    const mulai = new Date(tglMulai);
    const selesai = new Date(tglSelesai);
    if (isNaN(mulai.getTime()) || isNaN(selesai.getTime())) {
        return { error: "Format tanggal tidak valid." } as const;
    }
    if (selesai < mulai) {
        return { error: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." } as const;
    }
    const jumlahHari = Math.ceil((selesai.getTime() - mulai.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const [pdExists, subKegExists, daftarRekening, pegawaiExists] = await Promise.all([
        prisma.perangkatDaerah.findUnique({ where: { id: parseInt(pdId) } }),
        prisma.subKegiatan.findUnique({ where: { id: parseInt(subKegiatanId) } }),
        prisma.rekeningBelanja.findMany({ where: { subKegiatanId: parseInt(subKegiatanId) }, select: { id: true } }),
        prisma.pegawai.findMany({ where: { nip: { in: pegawai } }, select: { nip: true } }),
    ]);
    if (!pdExists) return { error: "Perangkat Daerah tidak ditemukan." } as const;
    if (!subKegExists) return { error: "Sub Kegiatan tidak ditemukan." } as const;
    if (subKegExists.tahun !== mulai.getUTCFullYear()) {
        return { error: `Tanggal mulai harus di tahun anggaran sub kegiatan (${subKegExists.tahun}).` } as const;
    }
    const rekening = daftarRekening.find((r) => r.id === Number(rekeningId));
    if (daftarRekening.length > 0 && !rekening) return { error: "Rekening belanja wajib dipilih." } as const;
    if (pegawaiExists.length !== pegawai.length) {
        return { error: "Beberapa pegawai tidak ditemukan di database." } as const;
    }

    const perkiraan = data.perkiraanBiaya ? Number(data.perkiraanBiaya) : null;
    if (perkiraan !== null && !(perkiraan > 0 && perkiraan < 1e13)) return { error: "Perkiraan biaya harus lebih dari nol." } as const;

    return { mulai, selesai, jumlahHari, rekeningId: rekening?.id ?? null, perkiraan } as const;
}

/** Untuk pengajuan lama tanpa perkiraan biaya: yang bisa ditolak hanya rekening yang sudah habis. */
async function rekeningHabis(rekeningId: number | null) {
    if (!rekeningId) return null;
    const { kode, sisa } = await sisaRekening(prisma, rekeningId);
    return sisa > 0 ? null : `Sisa rekening ${kode} sudah habis. Pilih rekening lain atau minta pagunya ditambah di Rincian DPA.`;
}

function prismaErrorMessage(error: unknown) {
    console.error("Database Error:", error);
    const err = error as { code?: string; message?: string };
    if (err.code === 'P2002') return { error: "Terjadi kesalahan data unik pada database." };
    if (err.code === 'P2003') return { error: "Data relasi tidak ditemukan. Pastikan semua data referensi valid." };
    if (err.code === 'P2025') return { error: "Data yang direferensikan tidak ditemukan." };
    return { error: `Gagal menyimpan: ${err.message ?? 'Unknown error'}` };
}

export async function createPengajuan(data: PengajuanInput): Promise<ActionResult> {
    const { uraian, pdId, subKegiatanId, tujuan, jenisPerjadin, pegawai, pptkNip, penerimaNip } = data;

    try {
        const session = await getSession();
        if (!session) return { error: "Sesi berakhir, silakan login ulang." };
        if (!ROLE_PENYETUJU.includes(session.role)) return { error: "Hanya admin yang bisa membuat perjalanan dinas." };

        const v = await validatePengajuan(data);
        if ("error" in v) return { error: v.error as string };
        const { mulai, selesai, jumlahHari, rekeningId, perkiraan } = v;
        if (!perkiraan) return { error: "Perkiraan biaya wajib diisi." };

        // Create pengajuan dengan transaksi
        const result = await prisma.$transaction(async (tx) => {
            const pesan = await cekPerkiraan(tx, rekeningId, perkiraan);
            if (pesan) throw new Error(pesan);
            return tx.pengajuan.create({
                data: {
                    uraianKegiatan: uraian,
                    perangkatDaerahId: parseInt(pdId),
                    subKegiatanId: parseInt(subKegiatanId),
                    rekeningId,
                    perkiraanBiaya: perkiraan,
                    tglMulai: mulai,
                    tglSelesai: selesai,
                    jumlahHari: jumlahHari,
                    jenisPerjadin: jenisPerjadin,
                    noSuratTugas: data.noSuratTugas?.trim() || "-",
                    noSPPD: data.noSPPD?.trim() || "-",
                    asal: "Sanggau",
                    status: "PERJALANAN_DINAS", // tanpa tahap persetujuan; PENGAJUAN hanya ada di data lama
                    pptkNip: pptkNip || null,
                    penerimaNip: penerimaNip || null,
                    tujuan: {
                        create: tujuan.map((lokasi) => ({
                            namaKota: lokasi,
                        })),
                    },
                    pegawai: {
                        create: pegawai.map((nip, i) => ({
                            urutan: i,
                            pegawai: { connect: { nip: nip } },
                        })),
                    },
                },
                include: {
                    tujuan: true,
                    pegawai: true
                }
            });
        }, { timeout: 15000, maxWait: 10000 });

        revalidatePath("/dashboard/pengajuan");

        // Return success instead of redirect
        return { success: true, id: result.id };
    } catch (error: unknown) {
        return prismaErrorMessage(error);
    }
}

export async function updatePengajuan(id: string, data: PengajuanInput): Promise<ActionResult> {
    const { uraian, pdId, subKegiatanId, tujuan, jenisPerjadin, pegawai, pptkNip, penerimaNip } = data;

    try {
        const session = await getSession();
        if (!session) return { error: "Sesi berakhir, silakan login ulang." };

        const existing = await prisma.pengajuan.findUnique({
            where: { id },
            select: { status: true, subKegiatanId: true, rekeningId: true, perkiraanBiaya: true, totalBiayaRiil: true, noSPPD: true },
        });
        if (!existing) return { error: "Pengajuan tidak ditemukan." };
        if (!STATUS_BISA_EDIT.includes(existing.status)) {
            return { error: "Pengajuan yang ditolak atau dibatalkan tidak bisa diedit." };
        }

        const v = await validatePengajuan(data);
        if ("error" in v) return { error: v.error as string };
        const { mulai, selesai, jumlahHari, rekeningId, perkiraan } = v;
        const subBaru = parseInt(subKegiatanId);
        const pindahRekening = rekeningId !== existing.rekeningId;
        // Yang laporannya sudah dikirim diperiksa dengan biaya riilnya di bawah
        const belumLapor = existing.status !== "PENCAIRAN";
        if (!perkiraan && existing.perkiraanBiaya) return { error: "Perkiraan biaya wajib diisi." };
        const habis = pindahRekening && belumLapor && !perkiraan ? await rekeningHabis(rekeningId) : null;
        if (habis) return { error: habis };

        await prisma.$transaction(async (tx) => {
            if (belumLapor && perkiraan && (pindahRekening || perkiraan > Number(existing.perkiraanBiaya ?? 0))) {
                const pesan = await cekPerkiraan(tx, rekeningId, perkiraan, id);
                if (pesan) throw new Error(pesan);
            }
            await tx.tujuanPerjadin.deleteMany({ where: { pengajuanId: id } });
            await tx.pegawaiOnPengajuan.deleteMany({ where: { pengajuanId: id } });
            await tx.pengajuan.update({
                where: { id },
                data: {
                    uraianKegiatan: uraian,
                    perangkatDaerahId: parseInt(pdId),
                    subKegiatanId: subBaru,
                    rekeningId,
                    perkiraanBiaya: perkiraan,
                    tglMulai: mulai,
                    tglSelesai: selesai,
                    jumlahHari,
                    jenisPerjadin,
                    noSuratTugas: data.noSuratTugas?.trim() || "-",
                    noSPPD: data.noSPPD?.trim() || "-",
                    pptkNip: pptkNip || null,
                    penerimaNip: penerimaNip || null,
                    tujuan: { create: tujuan.map((namaKota) => ({ namaKota })) },
                    pegawai: {
                        create: pegawai.map((nip, i) => ({
                            urutan: i,
                            pegawai: { connect: { nip } },
                        })),
                    },
                },
            });

            // Laporan sudah dikirim: anggaran sudah terpotong, jadi ikut dikoreksi
            if (existing.status === "PENCAIRAN") {
                const lepas = { pengajuanId: id, pegawaiNip: { notIn: pegawai } };
                await Promise.all([
                    tx.kendaraan.deleteMany({ where: lepas }),
                    tx.penginapan.deleteMany({ where: lepas }),
                    tx.biayaTambahanPegawai.deleteMany({ where: lepas }),
                ]);
                const totalLama = Number(existing.totalBiayaRiil ?? 0);
                const totalBaru = await hitungTotalRiil(tx, id);
                if (pindahRekening) await pastikanCukup(tx, rekeningId, id, totalBaru);
                await tx.pengajuan.update({ where: { id }, data: { totalBiayaRiil: totalBaru } });

                const ket = `SPPD No: ${existing.noSPPD}`;
                if (subBaru !== existing.subKegiatanId) {
                    await koreksiAnggaran(tx, existing.subKegiatanId, id, -totalLama, `Pindah sub kegiatan (keluar) ${ket}`);
                    await koreksiAnggaran(tx, subBaru, id, totalBaru, `Pindah sub kegiatan (masuk) ${ket}`);
                } else {
                    await koreksiAnggaran(tx, subBaru, id, totalBaru - totalLama, `Koreksi pelaksana ${ket}`);
                }
            }
        }, { timeout: 15000, maxWait: 10000 });

        revalidatePath(`/dashboard/pengajuan/${id}`);
        revalidatePath("/dashboard/pengajuan");
        return { success: true, id };
    } catch (error: unknown) {
        return prismaErrorMessage(error);
    }
}

async function bolehMenyetujui() {
    const session = await getSession();
    return !!session && ROLE_PENYETUJU.includes(session.role);
}

const SUDAH_BERUBAH = "Status pengajuan sudah berubah. Muat ulang halaman.";

/** Batalkan perjalanan yang sudah disetujui; perkiraan biayanya tidak lagi mengurangi jatah pengajuan lain. */
export async function batalkanPengajuan(id: string): Promise<ActionResult> {
    try {
        if (!(await bolehMenyetujui())) return { error: "Anda tidak punya akses untuk membatalkan perjalanan." };

        const { count } = await prisma.pengajuan.updateMany({
            where: { id, status: { in: ["PERJALANAN_DINAS", "PELAPORAN"] } },
            data: { status: "DIBATALKAN" },
        });
        if (count === 0) return { error: SUDAH_BERUBAH };
        revalidatePath(`/dashboard/pengajuan/${id}`);
        revalidatePath("/dashboard/pengajuan");
        return { success: true };
    } catch (error) {
        console.error("Batalkan Error:", error);
        return { error: "Gagal membatalkan perjalanan." };
    }
}

export async function rejectPengajuan(id: string) {
    try {
        if (!(await bolehMenyetujui())) return { error: "Anda tidak punya akses untuk menolak pengajuan." };

        // Syarat status mencegah halaman yang sudah basi mengubah pengajuan yang sudah diproses
        const { count } = await prisma.pengajuan.updateMany({ where: { id, status: "PENGAJUAN" }, data: { status: "DITOLAK" } });
        if (count === 0) return { error: SUDAH_BERUBAH };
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
        urlSuratTugas?: string; // upload opsional
        urlSPPD?: string;
    }
) {
    try {
        if (!(await bolehMenyetujui())) return { error: "Anda tidak punya akses untuk menyetujui pengajuan." };

        if (!formData.noSuratTugas?.trim() || !formData.noSPPD?.trim()) {
            return { error: "Nomor Surat Tugas dan Nomor SPPD wajib diisi." };
        }

        // Sisa rekening bisa sudah berkurang sejak pengajuan dibuat
        const pengajuan = await prisma.pengajuan.findUnique({ where: { id }, select: { rekeningId: true, perkiraanBiaya: true } });
        const pesan = pengajuan?.perkiraanBiaya ? await cekPerkiraan(prisma, pengajuan.rekeningId, Number(pengajuan.perkiraanBiaya), id) : null;
        if (pesan) return { error: pesan };

        const { count } = await prisma.pengajuan.updateMany({
            where: { id, status: "PENGAJUAN" },
            data: {
                status: "PERJALANAN_DINAS",
                noSuratTugas: formData.noSuratTugas,
                noSPPD: formData.noSPPD,
                urlSuratTugas: formData.urlSuratTugas || null,
                urlSPPD: formData.urlSPPD || null,
            }
        });
        if (count === 0) return { error: SUDAH_BERUBAH };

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
    tarifTanpaHotel?: number; // tarif dasar per malam opsi 30% (default 500.000)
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

/** Total biaya riil dari rincian tersimpan (kendaraan + penginapan + biaya tambahan). */
async function hitungTotalRiil(tx: Tx, id: string) {
    const [k, p, b] = await Promise.all([
        tx.kendaraan.aggregate({ where: { pengajuanId: id }, _sum: { harga: true } }),
        tx.penginapan.aggregate({ where: { pengajuanId: id }, _sum: { totalHarga: true } }),
        tx.biayaTambahanPegawai.aggregate({ where: { pengajuanId: id }, _sum: { jumlah: true } }),
    ]);
    return Number(k._sum.harga ?? 0) + Number(p._sum.totalHarga ?? 0) + Number(b._sum.jumlah ?? 0);
}

/** Simpan kendaraan, penginapan & biaya tambahan; kembalikan total biaya riil seluruh pegawai. */
async function simpanRincianBiaya(tx: Tx, id: string, jumlahHari: number, dataPegawai: DataPegawaiInput[]) {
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

    // 3. Mapping data & perhitungan biaya
    for (const item of dataPegawai) {
        const totalK = item.kendaraan.reduce((sum, v) => sum + (Number(v.harga) || 0), 0);
        let totalP = 0;

        const validPenginapan = (item.penginapan || []).filter(p => {
            const checkIn = p.checkIn ? new Date(p.checkIn) : null;
            const checkOut = p.checkOut ? new Date(p.checkOut) : null;
            const isValidDate = (d: Date | null) => d && !isNaN(d.getTime());
            const hasValidDates = isValidDate(checkIn) && isValidDate(checkOut);
            const hasHotelInfo = (p.namaHotel && String(p.namaHotel).trim()) || (p.jumlahMalam && Number(p.jumlahMalam) > 0);
            return hasValidDates && hasHotelInfo;
        });
        let malamHotel = 0;
        validPenginapan.forEach(p => {
            const checkIn = new Date(p.checkIn);
            const checkOut = new Date(p.checkOut);
            const jumlahMalam = Number(p.jumlahMalam) || 1;
            const hargaPerMalam = Number(p.hargaPerMalam) || 0;
            const subTotalP = hargaPerMalam * jumlahMalam;
            malamHotel += jumlahMalam;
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

        // Opsi 30%: hanya untuk malam yang tidak ditanggung hotel
        if (item.isTanpaHotel) {
            const tarif = Number(item.tarifTanpaHotel) > 0 ? Number(item.tarifTanpaHotel) : TARIF_PENGINAPAN_PER_MALAM;
            const opsi30 = hitungOpsi30(jumlahHari, malamHotel, tarif);
            if (opsi30.malam > 0) {
                totalP += opsi30.total;
                allPenginapan.push({
                    pengajuanId: id,
                    pegawaiNip: item.pegawaiNip,
                    namaHotel: "Tanpa Hotel",
                    kota: "-",
                    checkIn: new Date(),
                    checkOut: new Date(),
                    jumlahMalam: opsi30.malam,
                    hargaPerMalam: tarif,
                    totalHarga: opsi30.total,
                });
            }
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
    for (const item of dataPegawai) {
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

    return totalBiayaSeluruhPegawai;
}

export async function submitReporting(
    id: string,
    data: {
        urlLaporan?: string; // opsional, URL sudah di-upload sebelumnya
        dataPegawai: DataPegawaiInput[];
    }
) {
    try {
        if (!(await getSession())) return { error: "Sesi berakhir, silakan login ulang." };

        // Mulai transaksi database (hanya operasi DB, tanpa upload file)
        await prisma.$transaction(async (tx) => {
            // 1. Ambil data pengajuan dasar; dikunci supaya klik ganda tidak mengirim laporan dua kali
            await tx.$queryRaw`SELECT id FROM "Pengajuan" WHERE id = ${id} FOR UPDATE`;
            const pengajuan = await tx.pengajuan.findUnique({
                where: { id },
                select: { status: true, subKegiatanId: true, rekeningId: true, noSPPD: true, jumlahHari: true }
            });
            if (!pengajuan) throw new Error("Data pengajuan tidak ditemukan");
            if (pengajuan.status === "PENCAIRAN") throw new Error("Laporan sudah dikirim. Gunakan Edit laporan.");
            if (!["PERJALANAN_DINAS", "PELAPORAN"].includes(pengajuan.status)) throw new Error("Laporan hanya bisa dikirim untuk perjalanan yang disetujui.");

            // 2. Bersihkan data lama
            // await tx.kendaraan.deleteMany({ where: { pengajuanId: id } });
            // await tx.penginapan.deleteMany({ where: { pengajuanId: id } });

            const totalBiayaSeluruhPegawai = await simpanRincianBiaya(tx, id, pengajuan.jumlahHari, data.dataPegawai);
            await pastikanCukup(tx, pengajuan.rekeningId, id, totalBiayaSeluruhPegawai);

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
/** Edit laporan biaya (hotel, kendaraan, biaya tambahan) setelah dikirim; anggaran dikoreksi sebesar selisihnya. */
export async function updateReporting(
    id: string,
    data: {
        urlLaporan?: string; // kosong = tetap pakai file laporan lama
        dataPegawai: DataPegawaiInput[];
    }
): Promise<ActionResult> {
    try {
        const session = await getSession();
        if (!session) return { error: "Sesi berakhir, silakan login ulang." };

        await prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM "Pengajuan" WHERE id = ${id} FOR UPDATE`;
            const pengajuan = await tx.pengajuan.findUnique({
                where: { id },
                select: { status: true, subKegiatanId: true, rekeningId: true, noSPPD: true, jumlahHari: true, totalBiayaRiil: true }
            });
            if (!pengajuan) throw new Error("Data pengajuan tidak ditemukan");
            if (pengajuan.status !== "PENCAIRAN") throw new Error("Laporan hanya bisa diedit saat status PENCAIRAN.");

            await Promise.all([
                tx.kendaraan.deleteMany({ where: { pengajuanId: id } }),
                tx.penginapan.deleteMany({ where: { pengajuanId: id } }),
                tx.biayaTambahanPegawai.deleteMany({ where: { pengajuanId: id } }),
            ]);

            const totalBaru = await simpanRincianBiaya(tx, id, pengajuan.jumlahHari, data.dataPegawai);
            const selisih = totalBaru - Number(pengajuan.totalBiayaRiil ?? 0);
            // Koreksi turun selalu boleh, termasuk untuk laporan lama yang terlanjur melebihi pagu
            if (selisih > 0) await pastikanCukup(tx, pengajuan.rekeningId, id, totalBaru);

            await tx.pengajuan.update({
                where: { id },
                data: {
                    totalBiayaRiil: totalBaru,
                    ...(data.urlLaporan ? { urlLaporan: data.urlLaporan } : {}),
                },
            });

            await koreksiAnggaran(tx, pengajuan.subKegiatanId, id, selisih, `Koreksi laporan SPPD No: ${pengajuan.noSPPD}`);
        }, { timeout: 15000, maxWait: 10000 });

        revalidatePath("/dashboard/pengajuan");
        revalidatePath(`/dashboard/pengajuan/${id}`);
        return { success: true };
    } catch (error: unknown) {
        console.error("Update Reporting Error:", error);
        const err = error as { message?: string };
        return { error: `Gagal: ${err.message ?? 'Unknown error'}` };
    }
}
