import { tolakAkses } from "@/lib/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { periksaRekening, volumeTerpakai, type BarangDpa } from "@/lib/anggaran";
import { jumlahkan } from "@/lib/rencanaKas";
import { realisasiPerRekening } from "@/lib/realisasi";

type Params = { params: Promise<{ id: string }> };

/** Rincian DPA beserta realisasinya (perjalanan dinas dan belanja lain). */
export async function GET(_req: Request, { params }: Params) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const subKegiatanId = parseInt((await params).id);
        if (isNaN(subKegiatanId)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

        const [rekening, realisasi, tanpaRekening] = await Promise.all([
            prisma.rekeningBelanja.findMany({ where: { subKegiatanId }, orderBy: { kode: "asc" } }),
            realisasiPerRekening(prisma, { subKegiatanId }),
            prisma.pengajuan.aggregate({ where: { subKegiatanId, status: "PENCAIRAN", rekeningId: null }, _sum: { totalBiayaRiil: true } }),
        ]);
        return NextResponse.json({
            rekening: rekening.map((r) => ({ id: r.id, kode: r.kode, uraian: r.uraian, pagu: Number(r.pagu), barang: r.barang, realisasi: realisasi.get(r.id) ?? 0 })),
            tanpaRekening: Number(tanpaRekening._sum.totalBiayaRiil ?? 0),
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
            // Kunci rekening supaya belanja yang masuk bersamaan tidak lolos dari pagu baru
            await tx.$queryRaw`SELECT id FROM "RekeningBelanja" WHERE "subKegiatanId" = ${subKegiatanId} FOR UPDATE`;
            const [sub, lama, realisasi, paket] = await Promise.all([
                tx.subKegiatan.findUnique({ where: { id: subKegiatanId }, select: { paguAnggaran: true } }),
                tx.rekeningBelanja.findMany({ where: { subKegiatanId }, include: { _count: { select: { pengajuan: true, belanja: true, pengadaan: true } } } }),
                realisasiPerRekening(tx, { subKegiatanId }),
                tx.pengadaan.findMany({ where: { rekening: { subKegiatanId } }, select: { persiapan: true } }),
            ]);
            if (!sub) return "Sub kegiatan tidak ditemukan";

            const perubahan: { ket: string; selisih: number }[] = [];
            const catat = (kode: string, dari: number, ke: number) => {
                if (dari !== ke) perubahan.push({ ket: `Pagu ${kode}: Rp ${dari.toLocaleString("id-ID")} menjadi Rp ${ke.toLocaleString("id-ID")}`, selisih: ke - dari });
            };

            const dihapus = lama.filter((l) => !baris.some((b) => b.id === l.id));
            for (const l of dihapus) {
                if (l._count.pengajuan + l._count.belanja + l._count.pengadaan > 0) return `Rekening ${l.kode} sudah dipakai, tidak bisa dihapus`;
                catat(l.kode, Number(l.pagu), 0);
            }
            for (const b of baris) {
                const asal = lama.find((l) => l.id === b.id);
                if (b.id !== undefined && !asal) return `Rekening ${b.kode} sudah berubah, muat ulang halaman`;
                const terpakai = realisasi.get(b.id ?? 0) ?? 0;
                if (b.pagu < terpakai) return `Pagu ${b.kode} lebih kecil dari realisasinya (Rp ${terpakai.toLocaleString("id-ID")})`;
                catat(b.kode, Number(asal?.pagu ?? 0), b.pagu);
            }

            const dipaketkan = volumeTerpakai(paket.map((p) => p.persiapan));
            const volumeBaru = new Map(baris.flatMap((b) => b.barang.map((x) => [x.id, x.volume])));
            for (const x of lama.flatMap((l) => l.barang as unknown as BarangDpa[])) {
                const dipakai = dipaketkan.get(x.id) ?? 0;
                if ((volumeBaru.get(x.id) ?? 0) < dipakai) return `${x.uraian}: ${dipakai.toLocaleString("id-ID")} ${x.satuan} sudah masuk paket pengadaan, volumenya tidak bisa kurang dari itu`;
            }

            const total = jumlahkan(baris.map((b) => b.pagu));
            const paguLama = Number(sub.paguAnggaran);
            if (lama.length === 0) {
                // Pengisian pertama bukan pergeseran; yang dicatat hanya bila pagu manual ikut berubah
                perubahan.length = 0;
                if (baris.length > 0 && paguLama > 0) catat("sub kegiatan mengikuti rincian DPA", paguLama, total);
            } else if (perubahan.length > 0 && !alasan) {
                return "Isi alasan perubahan pagu";
            }

            await tx.rekeningBelanja.deleteMany({ where: { id: { in: dihapus.map((l) => l.id) } } });
            for (const { id, barang, ...isi } of baris) {
                const data = { ...isi, barang: barang as unknown as Prisma.InputJsonValue };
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
