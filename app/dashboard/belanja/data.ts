import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession, lingkupSubKegiatan, ROLE_PENYETUJU } from "@/lib/auth";
import { pilihTahun } from "@/lib/anggaran";
import { BULAN, jumlahkan } from "@/lib/rencanaKas";
import { realisasiPerRekening } from "@/lib/realisasi";

/** Sesi yang boleh membuka halaman belanja; selain itu dialihkan. */
export async function sesiBelanja() {
    const session = await getSession();
    if (!session) redirect("/login?expired=1");
    if (!ROLE_PENYETUJU.includes(session.role)) redirect("/dashboard/pengajuan");
    return { session, boleh: lingkupSubKegiatan(session) };
}

/** Tahun dan sub kegiatan yang dipilih lewat ?tahun=&sub=, beserta pilihan lain dalam lingkup sesi. */
export async function pilihSub(boleh: Prisma.SubKegiatanWhereInput, params: { tahun?: string; sub?: string }) {
    const semua = await prisma.subKegiatan.findMany({ where: boleh, orderBy: { nama: "asc" }, select: { id: true, nama: true, kodeKegiatan: true, tahun: true, paguAnggaran: true, paguTerpakai: true } });
    const { tahun, daftarTahun } = pilihTahun(params.tahun, semua.map((s) => s.tahun));
    // Decimal tidak bisa dikirim ke komponen klien
    const daftarSub = semua.filter((s) => s.tahun === tahun).map(({ paguAnggaran, paguTerpakai, ...s }) => ({ ...s, pagu: Number(paguAnggaran), sisa: jumlahkan([Number(paguAnggaran), -Number(paguTerpakai)]) }));
    return {
        tahun,
        daftarSub,
        sub: daftarSub.find((s) => s.id === Number(params.sub)) ?? daftarSub[0],
        daftarTahun,
    };
}

const REKENING = {
    id: true, kode: true, uraian: true, pagu: true,
    rencanaKas: { select: { bulan: true, jumlah: true } },
    belanja: { select: { tanggal: true, jumlah: true } },
    pengajuan: { where: { status: "PENCAIRAN" }, select: { tglMulai: true, totalBiayaRiil: true } },
} satisfies Prisma.RekeningBelanjaSelect;

/** Rencana dan realisasi 12 bulan tiap rekening, beserta realisasi perjalanan dinas yang belum punya rekening. */
export async function kasPerBulan(subKegiatanId: number) {
    const [rekening, tanpaRekening] = await Promise.all([
        prisma.rekeningBelanja.findMany({ where: { subKegiatanId }, orderBy: { kode: "asc" }, select: REKENING }) as unknown as
            Promise<Prisma.RekeningBelanjaGetPayload<{ select: typeof REKENING }>[]>,
        prisma.pengajuan.findMany({ where: { subKegiatanId, status: "PENCAIRAN", rekeningId: null }, select: { tglMulai: true, totalBiayaRiil: true } }),
    ]);
    // Tanggal cair perjalanan dinas tidak dicatat, jadi dihitung di bulan berangkat
    const perjadin = (daftar: { tglMulai: Date; totalBiayaRiil: unknown }[]) => {
        const bulan = BULAN.map(() => 0);
        for (const p of daftar) bulan[p.tglMulai.getUTCMonth()] += Number(p.totalBiayaRiil ?? 0);
        return bulan;
    };
    return {
        rekening: rekening.map((r) => {
            const rencana = BULAN.map(() => 0);
            const realisasi = perjadin(r.pengajuan);
            for (const k of r.rencanaKas) rencana[k.bulan - 1] = Number(k.jumlah);
            for (const b of r.belanja) realisasi[b.tanggal.getUTCMonth()] += Number(b.jumlah);
            return { id: r.id, kode: r.kode, uraian: r.uraian, pagu: Number(r.pagu), rencana, realisasi };
        }),
        tanpaRekening: perjadin(tanpaRekening),
    };
}

const SUB = {
    id: true, nama: true, kodeKegiatan: true, tahun: true,
    rekening: {
        orderBy: { kode: "asc" },
        select: {
            id: true, kode: true, uraian: true, pagu: true,
            pengadaan: { where: { nilai: { not: null } }, select: { id: true, nama: true, noKontrak: true, penyedia: true, nilai: true, belanja: { select: { id: true, jumlah: true } } } },
        },
    },
} satisfies Prisma.SubKegiatanSelect;

/** Sub kegiatan yang sudah punya rincian DPA, dengan sisa tiap rekening. */
export async function dataForm(boleh: Prisma.SubKegiatanWhereInput, perangkatDaerahId: number, kecualiBelanja?: string) {
    const [sub, realisasi, pegawai] = await Promise.all([
        prisma.subKegiatan.findMany({
            where: { AND: [boleh, { rekening: { some: {} } }] },
            orderBy: [{ tahun: "desc" }, { nama: "asc" }],
            select: SUB,
        }) as unknown as Promise<Prisma.SubKegiatanGetPayload<{ select: typeof SUB }>[]>,
        realisasiPerRekening(prisma, { subKegiatan: boleh }, kecualiBelanja),
        prisma.pegawai.findMany({ where: { perangkatDaerahId }, orderBy: { nama: "asc" }, select: { nip: true, nama: true } }),
    ]);
    return {
        daftarSub: sub.map((s) => ({
            ...s,
            rekening: s.rekening.map((r) => ({
                id: r.id, kode: r.kode, uraian: r.uraian, sisa: Number(r.pagu) - (realisasi.get(r.id) ?? 0),
                kontrak: r.pengadaan.map((k) => ({
                    id: k.id, nama: k.nama, noKontrak: k.noKontrak ?? "", penyedia: k.penyedia ?? "",
                    sisa: jumlahkan([Number(k.nilai), ...k.belanja.filter((b) => b.id !== kecualiBelanja).map((b) => -Number(b.jumlah))]),
                })),
            })),
        })),
        daftarPegawai: pegawai.map((p) => ({ nip: p.nip, nama: p.nama })),
    };
}
