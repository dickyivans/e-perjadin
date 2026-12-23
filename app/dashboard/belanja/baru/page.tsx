import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import FormBelanja from "../FormBelanja";
import { dataForm, sesiBelanja } from "../data";

export default async function BelanjaBaruPage({ searchParams }: { searchParams: Promise<{ kontrak?: string }> }) {
    const [{ session, boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const data = await dataForm(boleh, session.perangkatDaerahId);

    // ?kontrak= dari halaman pengadaan: isi awal pembayaran kontrak itu
    const rekening = data.daftarSub.flatMap((s) => s.rekening).find((r) => r.kontrak.some((k) => k.id === params.kontrak));
    const kontrak = rekening?.kontrak.find((k) => k.id === params.kontrak);

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <Link href="/dashboard/belanja" prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Daftar belanja
            </Link>
            <h1 className="text-xl font-bold text-slate-900">Catat belanja</h1>
            {data.daftarSub.length === 0 ? (
                <div className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">Belum ada rekening belanja</p>
                    <p className="mt-1">Superadmin perlu mengisi Rincian DPA lebih dulu di Master Data, Sub Kegiatan.</p>
                    {session.role === "SUPERADMIN" && (
                        <Link href="/dashboard/master/sub-kegiatan" className="mt-5 inline-flex min-h-11 items-center rounded-md bg-brand-600 px-6 font-semibold text-white hover:bg-brand-700">Isi rincian DPA</Link>
                    )}
                </div>
            ) : (
                <FormBelanja
                    {...data}
                    awal={{
                        rekeningId: rekening?.id.toString() ?? "", tanggal: "", uraian: kontrak ? `Pembayaran ${kontrak.nama}` : "", penerima: kontrak?.penyedia ?? "", noBukti: "",
                        metode: kontrak ? "LS" : "GU", jumlah: "", ppn: "", pph: "", pptkNip: "", urlBukti: "", pengadaanId: kontrak?.id ?? "",
                    }}
                />
            )}
        </div>
    );
}
