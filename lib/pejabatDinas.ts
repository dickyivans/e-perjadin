import { prisma } from "@/lib/prisma";
import { isoWib, jabatanValid, pejabatPada, type Jabatan } from "@/lib/pejabat";

const PEGAWAI = { nama: true, nip: true, pangkatGol: true, jabatan: true } as const;

/** Pejabat dinas yang menjabat pada tanggal dokumen. Tanpa catatan masa jabatan, dipakai pemegang role sekarang. */
export async function pejabatDinas(perangkatDaerahId: number, jabatan: Jabatan, iso: string) {
    const daftar = await prisma.masaJabatan.findMany({ where: { perangkatDaerahId, jabatan }, select: { mulai: true, pegawai: { select: PEGAWAI } } });
    return pejabatPada(daftar, iso)?.pegawai ?? prisma.pegawai.findFirst({ where: { perangkatDaerahId, role: jabatan }, select: PEGAWAI });
}

/** Dipanggil saat role pegawai baru diberikan: mencatat awal jabatannya hari ini, kecuali pergantiannya sudah dicatat. */
export async function catatAwalJabatan(perangkatDaerahId: number, role: string, nip: string) {
    if (!jabatanValid(role)) return;
    const terakhir = await prisma.masaJabatan.findFirst({ where: { perangkatDaerahId, jabatan: role }, orderBy: { mulai: "desc" }, select: { nip: true } });
    if (terakhir?.nip === nip) return;
    const mulai = new Date(isoWib());
    await prisma.masaJabatan.upsert({
        where: { perangkatDaerahId_jabatan_mulai: { perangkatDaerahId, jabatan: role, mulai } },
        create: { perangkatDaerahId, jabatan: role, nip, mulai }, update: { nip },
    });
}
