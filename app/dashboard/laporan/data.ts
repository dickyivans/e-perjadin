import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isoWib } from "@/lib/pejabat";
import { pejabatDinas } from "@/lib/pejabatDinas";
import { laporanKeuangan, PERIODE, terakhir } from "@/lib/laporan";
import { BULAN, jumlahkan } from "@/lib/rencanaKas";
import { kasPerBulan, pilihSub, sesiBelanja, type ParamSub } from "../belanja/data";

export type ParamLaporan = ParamSub & { periode?: string };

const SUB = {
    kodeKegiatan: true,
    kinerja: true,
    indikator: { orderBy: { id: "asc" }, select: { id: true, nama: true, satuan: true, target: true, capaian: { select: { bulan: true, nilai: true } } } },
    bidang: { select: { nama: true, perangkatDaerah: { select: { id: true, nama: true } } } },
} satisfies Prisma.SubKegiatanSelect;

const angka = (d: unknown) => (d == null ? null : Number(d));

/** Pilihan halaman dan isi laporan satu sub kegiatan; dipakai bersama oleh tampilan, cetak, dan Excel. */
export async function dataLaporan(params: ParamLaporan) {
    const { boleh, session } = await sesiBelanja();
    const pilihan = await pilihSub(boleh, params, session);
    const { tahun, sub } = pilihan;
    const kini = new Date();
    const bulanIni = tahun < kini.getFullYear() ? 12 : tahun > kini.getFullYear() ? 1 : kini.getMonth() + 1;
    const periode = PERIODE.find((p) => p.kode === params.periode) ?? PERIODE.find((p) => p.kode === `${bulanIni}`)!;
    if (!sub) return { pilihan, tahun, sub, periode, laporan: null };

    const [kas, detail] = await Promise.all([
        kasPerBulan(sub.id),
        prisma.subKegiatan.findUniqueOrThrow({ where: { id: sub.id }, select: SUB }) as unknown as Promise<Prisma.SubKegiatanGetPayload<{ select: typeof SUB }>>,
    ]);
    const dinas = detail.bidang.perangkatDaerah;
    const { awal, akhir } = periode;
    const hariIni = isoWib(), akhirPeriode = new Date(Date.UTC(tahun, akhir, 0)).toISOString().slice(0, 10);
    const kepala = await pejabatDinas(dinas.id, "ADMIN_DINAS", hariIni < akhirPeriode ? hariIni : akhirPeriode);

    const { pagu } = sub;
    const semuaRealisasi = [...kas.rekening.map((r) => r.realisasi), kas.tanpaRekening];
    const target = detail.kinerja.map((k) => ({ bulan: k.bulan, nilai: angka(k.targetFisik) }));
    const realisasi = detail.kinerja.map((k) => ({ bulan: k.bulan, nilai: angka(k.realisasiFisik) }));

    return {
        pilihan, tahun, sub,
        periode,
        laporan: {
            nama: sub.nama,
            kode: detail.kodeKegiatan,
            bidang: detail.bidang.nama,
            dinas: dinas.nama,
            kepala,
            pelapor: { nama: session.nama, nip: session.nip, jabatan: session.jabatan },
            keuangan: laporanKeuangan(kas.rekening, kas.tanpaRekening, pagu, awal, akhir),
            targetFisik: terakhir(target, akhir),
            realisasiFisik: terakhir(realisasi, akhir),
            bulan: BULAN.slice(awal - 1, akhir).map((nama, i) => {
                const k = detail.kinerja.find((x) => x.bulan === awal + i);
                const cair = jumlahkan(semuaRealisasi.flatMap((r) => r.slice(0, awal + i)));
                return {
                    nama, target: angka(k?.targetFisik), realisasi: angka(k?.realisasiFisik), keuangan: pagu > 0 ? (cair / pagu) * 100 : null,
                    kendala: k?.kendala ?? "", tindakLanjut: k?.tindakLanjut ?? "",
                };
            }),
            indikator: detail.indikator.map((x) => ({
                id: x.id, nama: x.nama, satuan: x.satuan, target: Number(x.target),
                capaian: terakhir(x.capaian.map((c) => ({ bulan: c.bulan, nilai: Number(c.nilai) })), akhir),
            })),
        },
    };
}
