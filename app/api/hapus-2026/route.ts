import { NextResponse } from "next/server";
import { tolakAkses } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Penghapus sekali pakai untuk data tahun anggaran 2026; dibuang lagi setelah dipakai.
const TAHUN = 2026;

const urut = (a: unknown) => (Array.isArray(a) ? a.map(String).sort().join() : "");

/** Salinan lengkap data yang akan dihapus. */
export async function GET() {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;
    const [subKegiatan, pengajuan, logs] = await Promise.all([
        prisma.subKegiatan.findMany({ where: { tahun: TAHUN }, orderBy: { id: "asc" }, include: { rekening: true, kinerja: true, indikator: { include: { capaian: true } } } }),
        prisma.pengajuan.findMany({
            where: { subKegiatan: { tahun: TAHUN } }, orderBy: { id: "asc" },
            include: { pegawai: true, tujuan: true, kendaraan: true, penginapan: true, biayaPegawai: true, berkas: true },
        }),
        prisma.logAnggaran.findMany({ where: { subKegiatan: { tahun: TAHUN } }, orderBy: { id: "asc" } }),
    ]);
    return NextResponse.json({ subKegiatan, pengajuan, logs });
}

/** Hapus hanya bila daftar id kiriman sama persis dengan isi database, jadi data yang belum disalin tidak ikut hilang. */
export async function POST(req: Request) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;
    const body = await req.json();
    try {
        const hasil = await prisma.$transaction(async (tx) => {
            const [sub, pengajuan, logs] = await Promise.all([
                tx.subKegiatan.findMany({ where: { tahun: TAHUN }, select: { id: true } }),
                tx.pengajuan.findMany({ where: { subKegiatan: { tahun: TAHUN } }, select: { id: true } }),
                tx.logAnggaran.findMany({ where: { subKegiatan: { tahun: TAHUN } }, select: { id: true } }),
            ]);
            const subId = sub.map((s) => s.id), pengajuanId = pengajuan.map((p) => p.id), logId = logs.map((l) => l.id);
            if (!subId.length || urut(body.subKegiatan) !== urut(subId) || urut(body.pengajuan) !== urut(pengajuanId) || urut(body.logs) !== urut(logId))
                throw new Error("Data berubah sejak disalin; tidak ada yang dihapus");
            const milik = { where: { pengajuanId: { in: pengajuanId } } };
            await tx.logAnggaran.deleteMany({ where: { id: { in: logId } } });
            await tx.kendaraan.deleteMany(milik);
            await tx.penginapan.deleteMany(milik);
            await tx.biayaTambahanPegawai.deleteMany(milik);
            await tx.pegawaiOnPengajuan.deleteMany(milik);
            // Tujuan dan berkas ikut terhapus; belanja atau paket di tahun ini membuat semuanya batal
            const p = await tx.pengajuan.deleteMany({ where: { id: { in: pengajuanId } } });
            const s = await tx.subKegiatan.deleteMany({ where: { id: { in: subId } } });
            return { pengajuan: p.count, subKegiatan: s.count, logs: logId.length };
        }, { timeout: 15000, maxWait: 10000 });
        return NextResponse.json(hasil);
    } catch (error) {
        console.error("HAPUS_2026_ERROR:", error);
        return NextResponse.json({ error: error instanceof Error ? error.message.slice(-300) : "Gagal" }, { status: 409 });
    }
}
