"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { periksaPengadaan, type PengadaanInput } from "@/lib/pengadaan";
import { jumlahkan } from "@/lib/rencanaKas";
import type { Tx } from "@/lib/realisasi";
import type { Prisma } from "@prisma/client";
import { volumeTerpakai, type BarangDpa } from "@/lib/anggaran";
import { periksaPenilaian, type Penilaian } from "@/lib/penilaian";
import { hitungPersiapan, periksaPersiapan, type Persiapan } from "@/lib/persiapan";

type Hasil = { error?: string; tahun?: number; sub?: number };
type Boleh = ReturnType<typeof lingkupSubKegiatan>;

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

async function ubahPengadaan(kerja: (tx: Tx, boleh: Boleh) => Promise<Hasil>): Promise<Hasil> {
    const session = await getSession();
    if (!session || !ROLE_PENYETUJU.includes(session.role)) return { error: "Anda tidak punya akses untuk mengubah pengadaan." };
    try {
        const hasil = await prisma.$transaction((tx) => kerja(tx, lingkupSubKegiatan(session)), { timeout: 15000, maxWait: 10000 });
        if (!hasil.error) revalidatePath("/dashboard/pengadaan", "layout");
        return hasil;
    } catch (error) {
        console.error("UBAH_PENGADAAN_ERROR:", error);
        return { error: "Gagal menyimpan. Coba lagi." };
    }
}

/** Simpan paket baru (id null) atau ubah yang ada. */
export async function simpanPengadaan(id: string | null, input: PengadaanInput): Promise<Hasil> {
    const hasil = periksaPengadaan(input);
    if (!hasil.data) return { error: hasil.error };
    const { data } = hasil;

    return ubahPengadaan(async (tx, boleh) => {
        // Kunci rekening lama dan baru; simpan belanja mengunci baris yang sama, jadi pembayaran tidak bisa menyelip
        await tx.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE id = ${data.rekeningId} OR id = (SELECT "rekeningId" FROM "Pengadaan" WHERE id = ${id}) ORDER BY id FOR UPDATE`;
        const [rekening, lama, kontrakLain] = await Promise.all([
            tx.rekeningBelanja.findFirst({ where: { id: data.rekeningId, subKegiatan: boleh }, include: { subKegiatan: { select: { id: true, tahun: true } } } }),
            id ? tx.pengadaan.findFirst({ where: { id, rekening: { subKegiatan: boleh } }, include: { belanja: { select: { jumlah: true } } } }) : null,
            tx.pengadaan.aggregate({ where: { rekeningId: data.rekeningId, id: { not: id ?? undefined } }, _sum: { nilai: true } }),
        ]);
        if (!rekening) return { error: "Rekening belanja tidak ditemukan." };
        if (id && !lama) return { error: "Paket tidak ditemukan. Mungkin sudah dihapus." };

        if (data.nilai) {
            const sisa = jumlahkan([Number(rekening.pagu), -Number(kontrakLain._sum.nilai ?? 0)]);
            if (data.nilai > sisa) return { error: `Nilai kontrak melebihi pagu rekening ${rekening.kode} yang belum terikat kontrak lain (${rupiah(sisa)}).` };
        }
        if (lama?.persiapan) {
            const { total } = hitungPersiapan(lama.persiapan as unknown as Persiapan);
            if (data.hps !== total) return { error: `HPS mengikuti rincian barang di persiapan e-purchasing (${rupiah(total)}). Ubah lewat halaman itu.` };
        }
        if (lama?.belanja.length) {
            const dibayar = jumlahkan(lama.belanja.map((b) => Number(b.jumlah)));
            if (lama.rekeningId !== data.rekeningId) return { error: "Rekening tidak bisa diganti karena kontrak ini sudah dibayar." };
            if ((data.nilai ?? 0) < dibayar) return { error: `Nilai kontrak tidak boleh kurang dari yang sudah dibayar (${rupiah(dibayar)}).` };
        }

        if (id) await tx.pengadaan.update({ where: { id }, data });
        else await tx.pengadaan.create({ data });
        return { tahun: rekening.subKegiatan.tahun, sub: rekening.subKegiatan.id };
    });
}

/** Simpan bahan surat e-purchasing; HPS paket mengikuti jumlah rincian barangnya. */
export async function simpanPersiapan(id: string, input: Persiapan): Promise<Hasil> {
    if (typeof id !== "string") return { error: "Paket tidak valid." };
    const hasil = periksaPersiapan(input);
    if (!hasil.data) return { error: hasil.error };
    const { data } = hasil;
    const { total } = hitungPersiapan(data);

    return ubahPengadaan(async (tx, boleh) => {
        await tx.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE id = (SELECT "rekeningId" FROM "Pengadaan" WHERE id = ${id}) FOR UPDATE`;
        const paket = await tx.pengadaan.findFirst({
            where: { id, rekening: { subKegiatan: boleh } },
            include: { rekening: { select: { pagu: true, barang: true, subKegiatan: { select: { id: true, tahun: true, bidang: { select: { perangkatDaerahId: true } } } } } } },
        });
        if (!paket) return { error: "Paket tidak ditemukan. Mungkin sudah dihapus." };
        const { pagu, subKegiatan } = paket.rekening;
        const lain = await tx.pengadaan.findMany({ where: { rekeningId: paket.rekeningId, id: { not: id } }, select: { persiapan: true } });
        const dipakai = volumeTerpakai([...lain.map((p) => p.persiapan), data]);
        for (const b of paket.rekening.barang as unknown as BarangDpa[]) {
            if ((dipakai.get(b.id) ?? 0) > b.volume) return { error: `${b.uraian}: volume semua paket (${dipakai.get(b.id)!.toLocaleString("id-ID")}) melebihi volume di DPA (${b.volume.toLocaleString("id-ID")} ${b.satuan}).` };
        }
        if (data.paguPaket > Number(pagu)) return { error: `Pagu paket melebihi pagu rekening (${rupiah(Number(pagu))}).` };
        if (Number(paket.nilai ?? 0) > total) return { error: `Jumlah rincian barang tidak boleh kurang dari nilai kontrak (${rupiah(Number(paket.nilai))}).` };
        const nip = [...new Set([data.pptkNip, data.paNip].filter(Boolean))];
        const ada = await tx.pegawai.count({ where: { nip: { in: nip }, perangkatDaerahId: subKegiatan.bidang.perangkatDaerahId } });
        if (ada !== nip.length) return { error: "PPTK atau Pengguna Anggaran bukan pegawai dinas ini." };

        await tx.pengadaan.update({ where: { id }, data: { hps: total, persiapan: data as unknown as Prisma.InputJsonValue } });
        return { tahun: subKegiatan.tahun, sub: subKegiatan.id };
    });
}

export async function simpanPenilaian(id: string, input: Penilaian): Promise<Hasil> {
    if (typeof id !== "string") return { error: "Paket tidak valid." };
    const { data, error } = periksaPenilaian(input);
    if (!data) return { error };
    return ubahPengadaan(async (tx, boleh) => {
        const { count } = await tx.pengadaan.updateMany({ where: { id, nilai: { not: null }, rekening: { subKegiatan: boleh } }, data: { penilaian: data as unknown as Prisma.InputJsonValue } });
        return count ? {} : { error: "Paket tidak ditemukan atau belum berkontrak." };
    });
}

export async function hapusPengadaan(id: string): Promise<Hasil> {
    if (typeof id !== "string") return { error: "Paket tidak valid." };
    return ubahPengadaan(async (tx, boleh) => {
        await tx.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE id = (SELECT "rekeningId" FROM "Pengadaan" WHERE id = ${id}) FOR UPDATE`;
        const lama = await tx.pengadaan.findFirst({
            where: { id, rekening: { subKegiatan: boleh } },
            include: { _count: { select: { belanja: true } }, rekening: { select: { subKegiatan: { select: { id: true, tahun: true } } } } },
        });
        if (!lama) return { error: "Paket tidak ditemukan. Mungkin sudah dihapus." };
        if (lama._count.belanja > 0) return { error: "Kontrak ini sudah punya pembayaran. Lepas atau hapus belanjanya dulu." };
        await tx.pengadaan.delete({ where: { id } });
        return { tahun: lama.rekening.subKegiatan.tahun, sub: lama.rekening.subKegiatan.id };
    });
}
