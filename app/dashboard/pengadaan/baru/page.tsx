import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { dataForm, sesiBelanja } from "../../belanja/data";
import FormPengadaan from "../FormPengadaan";

export default async function PengadaanBaruPage() {
    const { session, boleh } = await sesiBelanja();
    const { daftarSub } = await dataForm(boleh, session.perangkatDaerahId);

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <Link href="/dashboard/pengadaan" prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
                <ArrowLeft className="size-4" aria-hidden="true" /> Daftar pengadaan
            </Link>
            <h1 className="text-xl font-bold text-slate-900">Tambah paket pengadaan</h1>
            {daftarSub.length === 0 ? (
                <div className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">Belum ada rekening belanja</p>
                    <p className="mt-1">Superadmin perlu mengisi Rincian DPA lebih dulu di Master Data, Sub Kegiatan.</p>
                </div>
            ) : (
                <FormPengadaan
                    daftarSub={daftarSub}
                    awal={{
                        rekeningId: "", nama: "", metode: "", kodeRup: "", hps: "", penyedia: "", noKontrak: "", tglKontrak: "", tglSelesai: "", nilai: "",
                        urlKontrak: "", noBast: "", tglBast: "", urlBast: "",
                    }}
                />
            )}
        </div>
    );
}
