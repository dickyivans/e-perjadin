import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { periksaRekening, type RealisasiRekening } from "@/lib/anggaran";

type Params = { params: Promise<{ id: string }> };

/** Rincian DPA beserta realisasinya (dihitung dari pengajuan yang laporannya sudah dikirim). */
export async function GET(_req: Request, { params }: Params) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const subKegiatanId = parseInt((await params).id);
        if (isNaN(subKegiatanId)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

        const [rekening, realisasi] = await Promise.all([
            prisma.rekeningBelanja.findMany({ where: { subKegiatanId }, orderBy: { kode: "asc" } }),
            prisma.pengajuan.groupBy({
                by: ["rekeningId"],
                where: { subKegiatanId, status: "PENCAIRAN" },
                _sum: { totalBiayaRiil: true },
            }) as unknown as Promise<RealisasiRekening[]>,
        ]);
        const total = (id: number | null) => Number(realisasi.find((r) => r.rekeningId === id)?._sum.totalBiayaRiil ?? 0);
        return NextResponse.json({
            rekening: rekening.map((r) => ({ id: r.id, kode: r.kode, uraian: r.uraian, pagu: Number(r.pagu), realisasi: total(r.id) })),
            tanpaRekening: total(null),
        });
    } catch (error) {
        console.error("GET_REKENING_ERROR:", error);
        return NextResponse.json({ error: "Gagal mengambil rincian DPA" }, { status: 500 });
    }
}

/** Simpan seluruh rincian sekaligus, supaya pergeseran antar rekening tercatat dalam satu transaksi. */
export async function PUT(req: Request, { params }: Params) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const subKegiatanId = parseInt((await params).id);
        if (isNaN(subKegiatanId)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

        const body = await req.json();
        const hasil = periksaRekening(body.rekening);
        if ("error" in hasil) return NextResponse.json(hasil, { status: 400 });
        const { baris } = hasil;
        const alasan = String(body.keterangan ?? "").trim();

        const error = await prisma.$transaction(async (tx) => {
            const [sub, lama, pemakaian] = await Promise.all([
                tx.subKegiatan.findUnique({ where: { id: subKegiatanId }, select: { paguAnggaran: true } }),
                tx.rekeningBelanja.findMany({ where: { subKegiatanId } }),
                tx.pengajuan.groupBy({
                    by: ["rekeningId", "status"],
                    where: { rekening: { subKegiatanId } },
                    _sum: { totalBiayaRiil: true },
                }) as unknown as Promise<RealisasiRekening[]>,
            ]);
            if (!sub) return "Sub kegiatan tidak ditemukan";

            const perubahan: { ket: string; selisih: number }[] = [];
            const catat = (kode: string, dari: number, ke: number) => {
                if (dari !== ke) perubahan.push({ ket: `Pagu ${kode}: Rp ${dari.toLocaleString("id-ID")} menjadi Rp ${ke.toLocaleString("id-ID")}`, selisih: ke - dari });
            };

            const dihapus = lama.filter((l) => !baris.some((b) => b.id === l.id));
            for (const l of dihapus) {
                if (pemakaian.some((p) => p.rekeningId === l.id)) return `Rekening ${l.kode} sudah dipakai pengajuan, tidak bisa dihapus`;
                catat(l.kode, Number(l.pagu), 0);
            }
            for (const b of baris) {
                const asal = lama.find((l) => l.id === b.id);
                if (b.id !== undefined && !asal) return `Rekening ${b.kode} sudah berubah, muat ulang halaman`;
                const terpakai = Number(pemakaian.find((p) => p.rekeningId === b.id && p.status === "PENCAIRAN")?._sum.totalBiayaRiil ?? 0);
                if (b.pagu < terpakai) return `Pagu ${b.kode} lebih kecil dari realisasinya (Rp ${terpakai.toLocaleString("id-ID")})`;
                catat(b.kode, Number(asal?.pagu ?? 0), b.pagu);
            }

            const total = baris.reduce((t, b) => t + b.pagu, 0);
            const paguLama = Number(sub.paguAnggaran);
            if (lama.length === 0) {
                // Pengisian pertama bukan pergeseran; yang dicatat hanya bila pagu manual ikut berubah
                perubahan.length = 0;
                if (baris.length > 0 && paguLama > 0) catat("sub kegiatan mengikuti rincian DPA", paguLama, total);
            } else if (perubahan.length > 0 && !alasan) {
                return "Isi alasan perubahan pagu";
            }

            await tx.rekeningBelanja.deleteMany({ where: { id: { in: dihapus.map((l) => l.id) } } });
            for (const { id, ...data } of baris) {
                if (id === undefined) await tx.rekeningBelanja.create({ data: { ...data, subKegiatanId } });
                else await tx.rekeningBelanja.update({ where: { id }, data });
            }
            if (baris.length > 0 || lama.length > 0) {
                await tx.subKegiatan.update({ where: { id: subKegiatanId }, data: { paguAnggaran: total } });
            }
            await tx.logAnggaran.createMany({
                data: perubahan.map((p) => ({
                    subKegiatanId,
                    jumlah: Math.abs(p.selisih),
                    tipe: p.selisih > 0 ? "PENAMBAHAN" : "PENGURANGAN",
                    keterangan: alasan ? `${alasan}. ${p.ket}` : p.ket,
                })),
            });
            return null;
        }, { timeout: 15000, maxWait: 10000 });

        if (error) return NextResponse.json({ error }, { status: 400 });
        return NextResponse.json({ message: "Rincian DPA tersimpan" });
    } catch (error) {
        console.error("PUT_REKENING_ERROR:", error);
        return NextResponse.json({ error: "Gagal menyimpan rincian DPA" }, { status: 500 });
    }
}
