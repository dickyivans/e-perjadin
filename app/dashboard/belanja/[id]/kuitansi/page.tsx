import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { kodeRekeningLengkap } from "@/lib/anggaran";
import { pejabatDinas } from "@/lib/pejabatDinas";
import KuitansiPreviewClient from "@/components/KuitansiPreviewClient";
import type { KuitansiData } from "@/components/KuitansiPDFTemplate";
import { sesiBelanja } from "../../data";

const TITIK = "................................";

export default async function KuitansiBelanjaPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const { boleh } = await sesiBelanja();
    const belanja = await prisma.belanja.findFirst({
        where: { id, rekening: { subKegiatan: boleh } },
        include: { pptk: true, rekening: { include: { subKegiatan: { include: { bidang: { include: { perangkatDaerah: true } } } } } } },
    });
    if (!belanja) notFound();

    const { subKegiatan } = belanja.rekening;
    const { bidang } = subKegiatan;
    const dinas = bidang.perangkatDaerah;
    const [bendahara, kepala] = await Promise.all((["BENDAHARA_DINAS", "ADMIN_DINAS"] as const).map((jabatan) =>
        pejabatDinas(dinas.id, jabatan, belanja.tanggal.toISOString().slice(0, 10))));
    const pejabat = (p: typeof kepala | undefined) => ({ nama: p?.nama ?? TITIK, nip: p?.nip ?? TITIK, pangkatGol: p?.pangkatGol ?? TITIK });

    const data: KuitansiData = {
        nomor: belanja.noBukti ?? `/${bidang.kodeSurat ?? ""}`,
        tahunAnggaran: subKegiatan.tahun.toString(),
        kodeRekening: kodeRekeningLengkap(subKegiatan.kodeKegiatan, belanja.rekening.kode),
        sudahTerimaDari: `PENGGUNA ANGGARAN ${dinas.nama.toUpperCase()} KAB.SANGGAU`,
        uangSejumlah: Number(belanja.jumlah),
        untukPembayaran: belanja.uraian,
        tempat: "Sanggau",
        tanggal: belanja.tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
        bendahara: { ...pejabat(bendahara), jabatan: "Bendahara Pengeluaran" },
        kepala: pejabat(kepala),
        penerima: { nama: belanja.penerima, nip: "", pangkatGol: "", jabatan: "" },
        pptK: pejabat(belanja.pptk),
    };

    return <KuitansiPreviewClient data={[data]} kopData={dinas} />;
}
