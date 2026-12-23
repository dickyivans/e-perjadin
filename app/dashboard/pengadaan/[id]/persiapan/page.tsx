import { Prisma } from "@prisma/client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { volumeTerpakai, type BarangDpa } from "@/lib/anggaran";
import { isoWib } from "@/lib/pejabat";
import { pejabatDinas } from "@/lib/pejabatDinas";
import { JUMLAH_PENYEDIA, SURAT, VERIFIKASI, type Persiapan } from "@/lib/persiapan";
import { jumlahkan } from "@/lib/rencanaKas";
import { dataPersiapan } from "../data";
import FormPersiapan from "./FormPersiapan";

export default async function PersiapanPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const { paket, persiapan, rekening, subKegiatan, bidang, dinas, pegawai } = await dataPersiapan(id);

    const lain = await prisma.pengadaan.findMany({ where: { rekeningId: rekening.id, id: { not: id } }, select: { persiapan: true } });
    const dipakai = volumeTerpakai(lain.map((p) => p.persiapan));
    const barangDpa = (rekening.barang as unknown as BarangDpa[]).map((b) => ({ ...b, volume: jumlahkan([b.volume, -(dipakai.get(b.id) ?? 0)]) })).filter((b) => b.volume > 0);

    // Paket baru meniru data tetap (program, DPA, pejabat) dari paket terakhir di sub kegiatan yang sama
    const contoh = persiapan ? null : (await prisma.pengadaan.findFirst({
        where: { rekening: { subKegiatanId: subKegiatan.id }, persiapan: { not: Prisma.AnyNull } }, orderBy: { id: "desc" }, select: { persiapan: true },
    }))?.persiapan as unknown as Persiapan | undefined;
    const kepala = persiapan ? null : await pejabatDinas(dinas.id, "ADMIN_DINAS", isoWib());
    const awal: Persiapan = persiapan ?? {
        program: contoh?.program ?? "", kegiatan: contoh?.kegiatan ?? "", nomorDpa: contoh?.nomorDpa ?? "", sumberDana: contoh?.sumberDana ?? "",
        pptkNip: contoh?.pptkNip ?? "", paNip: kepala?.nip ?? "",
        paguPaket: Number(paket.hps ?? 0), batasWaktu: `${subKegiatan.tahun}-12-31`,
        lokasi: contoh?.lokasi || `Kantor ${dinas.nama} Kabupaten Sanggau`,
        pengiriman: contoh?.pengiriman || "Dikirim ke lokasi kedatangan dengan biaya pengiriman sudah termasuk dalam harga barang",
        garansi: "", kualifikasi: "", klarifikasi: "",
        fungsi: `${paket.nama} diperlukan untuk menunjang pelaksanaan tugas dan fungsi ${bidang.nama} ${dinas.nama} Kabupaten Sanggau pada sub kegiatan ${subKegiatan.nama}. Pengadaannya dilaksanakan menurut kaidah, norma, serta peraturan yang berlaku.`,
        surat: Object.fromEntries(SURAT.map((s) => [s.kode, { nomor: "", tanggal: "" }])) as Persiapan["surat"],
        barang: [], penyedia: Array(JUMLAH_PENYEDIA).fill(""), terpilih: null, verifikasi: VERIFIKASI.map(() => ""), kertasKerja: {},
    };

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <Link href={`/dashboard/pengadaan/${id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke paket
            </Link>
            <div>
                <h1 className="text-xl font-bold text-slate-900">Persiapan e-purchasing</h1>
                <p className="mt-1 text-sm text-slate-600">{paket.nama}. Rekening {rekening.kode}, pagu Rp {Number(rekening.pagu).toLocaleString("id-ID")}.</p>
                {contoh && <p className="mt-1 text-sm text-slate-600">Program, DPA, dan pejabat disalin dari paket sebelumnya. Periksa lagi sebelum disimpan.</p>}
            </div>
            <FormPersiapan id={id} barangDpa={barangDpa} awal={awal} namaPaket={paket.nama} kodeSurat={bidang.kodeSurat ?? ""} daftarPegawai={pegawai.map((p) => ({ nip: p.nip, nama: p.nama }))} />
        </div>
    );
}
