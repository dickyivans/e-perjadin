import { jumlahkan } from "@/lib/rencanaKas";
import { kasPerBulan, pilihSub, sesiBelanja } from "../belanja/data";
import PilihSub from "../PilihSub";
import FormRencanaKas from "./FormRencanaKas";

export default async function RencanaKasPage({ searchParams }: { searchParams: Promise<{ tahun?: string; sub?: string }> }) {
    const [{ boleh }, params] = await Promise.all([sesiBelanja(), searchParams]);
    const { tahun, sub, daftarSub, daftarTahun } = await pilihSub(boleh, params);

    const kas = sub && await kasPerBulan(sub.id);
    const baris = kas?.rekening ?? [];
    const belumBerekening = jumlahkan(kas?.tanpaRekening ?? []);

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Rencana Kas</h1>
                <p className="text-sm text-slate-600">Rencana penarikan per bulan untuk tiap rekening, dibandingkan dengan realisasinya.</p>
            </div>

            <PilihSub tahun={tahun} sub={sub} daftarTahun={daftarTahun} daftarSub={daftarSub} />

            {belumBerekening > 0 && (
                <p className="rounded-lg bg-amber-50 px-5 py-4 text-sm text-amber-900">
                    Realisasi perjalanan dinas Rp {belumBerekening.toLocaleString("id-ID")} belum punya rekening, jadi belum terhitung di sini. Pilih rekeningnya lewat Edit di pengajuan terkait.
                </p>
            )}

            {sub && baris.length > 0 ? (
                <FormRencanaKas key={sub.id} subKegiatanId={sub.id} rekening={baris} />
            ) : (
                <div className="rounded-lg bg-white px-6 py-16 text-center text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">{sub ? "Rincian DPA belum diisi" : `Belum ada sub kegiatan tahun ${tahun}`}</p>
                    <p className="mt-1">Superadmin mengisinya di Master Data, Sub Kegiatan{sub && ", Rincian DPA"}.</p>
                </div>
            )}
        </div>
    );
}
