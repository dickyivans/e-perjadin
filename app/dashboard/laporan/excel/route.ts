import type { NextRequest } from "next/server";
import { bagian } from "@/lib/laporan";
import { BULAN } from "@/lib/rencanaKas";
import { buatXlsx, type Baris, type Sel } from "@/lib/xlsx";
import { dataLaporan } from "../data";

const persen = (n: number | null | undefined): Sel => (n == null ? null : { persen: n / 100 });
const judul = (...sel: Sel[]): Baris => ({ sel, tebal: true });

export async function GET(req: NextRequest) {
    const { tahun, periode, laporan: l } = await dataLaporan(Object.fromEntries(req.nextUrl.searchParams));
    if (!l) return new Response("Sub kegiatan tidak ditemukan.", { status: 404 });
    const { baris, jumlah } = l.keuangan;
    const sampai = BULAN[periode.akhir - 1];

    const isi: Baris[] = [
        judul(null, "LAPORAN REALISASI FISIK DAN KEUANGAN"),
        judul(null, `${l.dinas} Kabupaten Sanggau`),
        judul(null, `${periode.label} Tahun Anggaran ${tahun}`),
        { sel: [] },
        { sel: ["Sub kegiatan", `${l.kode} ${l.nama}`] },
        { sel: ["Bidang", l.bidang] },
        { sel: ["Target fisik", persen(l.targetFisik?.nilai)] },
        { sel: ["Realisasi fisik", persen(l.realisasiFisik?.nilai)] },
        { sel: [] },
        judul("Kode rekening", "Uraian", "Pagu", `Rencana s.d. ${sampai}`, "Realisasi periode lalu", "Realisasi periode ini", `Realisasi s.d. ${sampai}`, "%", "Sisa pagu"),
        ...baris.map((b) => ({ sel: [b.kode, b.uraian, b.pagu, b.rencana, b.lalu, b.kini, b.total, b.pagu > 0 ? { persen: bagian(b.total, b.pagu) } : null, b.sisa] })),
        judul("Jumlah", null, jumlah.pagu, jumlah.rencana, jumlah.lalu, jumlah.kini, jumlah.total, { persen: bagian(jumlah.total, jumlah.pagu) }, jumlah.sisa),
        { sel: [] },
        judul("Bulan", "Kendala", "Target fisik", "Realisasi fisik", "Keuangan", "Tindak lanjut"),
        ...l.bulan.map((b) => ({ sel: [b.nama, b.kendala, persen(b.target), persen(b.realisasi), persen(b.keuangan), b.tindakLanjut] })),
    ];
    if (l.indikator.length) {
        isi.push({ sel: [] }, judul("Satuan", "Indikator keluaran", "Target setahun", `Capaian s.d. ${sampai}`, "%"));
        for (const i of l.indikator) isi.push({ sel: [i.satuan, i.nama, i.target, i.capaian?.nilai ?? null, i.capaian ? { persen: bagian(i.capaian.nilai, i.target) } : null] });
    }

    return new Response(new Uint8Array(buatXlsx("Laporan", [22, 44, 18, 18, 18, 24, 18, 10, 18], isi)), {
        headers: {
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `attachment; filename="laporan-${tahun}-${periode.kode}.xlsx"`,
        },
    });
}
