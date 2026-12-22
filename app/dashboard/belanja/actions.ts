"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { periksaBelanja, type BelanjaInput } from "@/lib/belanja";
import { jumlahkan } from "@/lib/rencanaKas";
import { koreksiAnggaran, realisasiPerRekening } from "@/lib/realisasi";

type Hasil = { error?: string; tahun?: number };

const OPSI_TX = { timeout: 15000, maxWait: 10000 };

async function lingkup() {
    const session = await getSession();
    return session && ROLE_PENYETUJU.includes(session.role) ? lingkupSubKegiatan(session) : null;
}

/** Simpan belanja baru (id null) atau ubah yang ada; pagu terpakai dan riwayat ikut dikoreksi. */
export async function simpanBelanja(id: string | null, input: BelanjaInput): Promise<Hasil> {
    const boleh = await lingkup();
    if (!boleh) return { error: "Anda tidak punya akses untuk mencatat belanja." };
    const hasil = periksaBelanja(input);
    if (!hasil.data) return { error: hasil.error };
    const { data } = hasil;

    try {
        return await prisma.$transaction(async (tx): Promise<Hasil> => {
            // Kunci baris supaya dua penyimpanan bersamaan tidak sama-sama lolos dari sisa pagu
            if (id) await tx.$queryRaw`SELECT id FROM "Belanja" WHERE id = ${id} FOR UPDATE`;
            await tx.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE id = ${data.rekeningId} FOR UPDATE`;

            const [rekening, lama, realisasi] = await Promise.all([
                tx.rekeningBelanja.findFirst({ where: { id: data.rekeningId, subKegiatan: boleh }, include: { subKegiatan: { select: { tahun: true } } } }),
                id ? tx.belanja.findFirst({ where: { id, rekening: { subKegiatan: boleh } }, include: { rekening: { select: { subKegiatanId: true } } } }) : null,
                realisasiPerRekening(tx, { id: data.rekeningId }, id ?? undefined),
            ]);
            if (!rekening) return { error: "Rekening belanja tidak ditemukan." };
            if (id && !lama) return { error: "Belanja tidak ditemukan. Mungkin sudah dihapus." };

            const { tahun } = rekening.subKegiatan;
            if (data.tanggal.getUTCFullYear() !== tahun) return { error: `Tanggal harus di tahun anggaran ${tahun}.` };
            const sisa = Number(rekening.pagu) - (realisasi.get(rekening.id) ?? 0);
            if (data.jumlah > sisa) return { error: `Melebihi sisa rekening ${rekening.kode} (Rp ${sisa.toLocaleString("id-ID")}).` };

            if (data.pengadaanId) {
                const kontrak = await tx.pengadaan.findFirst({
                    where: { id: data.pengadaanId, rekeningId: rekening.id, nilai: { not: null } },
                    select: { nilai: true, belanja: { where: { id: { not: id ?? undefined } }, select: { jumlah: true } } },
                });
                if (!kontrak) return { error: "Kontrak tidak ditemukan di rekening ini." };
                const sisaKontrak = jumlahkan([Number(kontrak.nilai), ...kontrak.belanja.map((b) => -Number(b.jumlah))]);
                if (data.jumlah > sisaKontrak) return { error: `Melebihi sisa kontrak (Rp ${sisaKontrak.toLocaleString("id-ID")}).` };
            }

            if (id) await tx.belanja.update({ where: { id }, data });
            else await tx.belanja.create({ data });

            const ket = `${data.uraian} (${data.penerima})`;
            if (lama && lama.rekening.subKegiatanId !== rekening.subKegiatanId) {
                await koreksiAnggaran(tx, lama.rekening.subKegiatanId, null, -Number(lama.jumlah), `Pindah sub kegiatan (keluar): ${ket}`);
                await koreksiAnggaran(tx, rekening.subKegiatanId, null, data.jumlah, `Pindah sub kegiatan (masuk): ${ket}`);
            } else {
                await koreksiAnggaran(tx, rekening.subKegiatanId, null, data.jumlah - Number(lama?.jumlah ?? 0), `${lama ? "Koreksi belanja" : "Belanja"} ${rekening.kode}: ${ket}`);
            }
            revalidatePath("/dashboard/belanja");
            return { tahun };
        }, OPSI_TX);
    } catch (error) {
        console.error("SIMPAN_BELANJA_ERROR:", error);
        return { error: "Gagal menyimpan belanja. Coba lagi." };
    }
}

export async function hapusBelanja(id: string): Promise<Hasil> {
    const boleh = await lingkup();
    if (!boleh) return { error: "Anda tidak punya akses untuk menghapus belanja." };

    try {
        return await prisma.$transaction(async (tx): Promise<Hasil> => {
            await tx.$queryRaw`SELECT id FROM "Belanja" WHERE id = ${id} FOR UPDATE`;
            const lama = await tx.belanja.findFirst({
                where: { id, rekening: { subKegiatan: boleh } },
                include: { rekening: { include: { subKegiatan: { select: { tahun: true } } } } },
            });
            if (!lama) return { error: "Belanja tidak ditemukan. Mungkin sudah dihapus." };
            await tx.belanja.delete({ where: { id } });
            await koreksiAnggaran(tx, lama.rekening.subKegiatanId, null, -Number(lama.jumlah), `Hapus belanja ${lama.rekening.kode}: ${lama.uraian} (${lama.penerima})`);
            revalidatePath("/dashboard/belanja");
            return { tahun: lama.rekening.subKegiatan.tahun };
        }, OPSI_TX);
    } catch (error) {
        console.error("HAPUS_BELANJA_ERROR:", error);
        return { error: "Gagal menghapus belanja. Coba lagi." };
    }
}
