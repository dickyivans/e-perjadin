import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AWAL_DATA, isoWib, JABATAN, pejabatPada, type Jabatan } from "@/lib/pejabat";
import { FormPejabat, TombolHapus } from "./FormPejabat";

const HARI = 86_400_000;
const tgl = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function PejabatPage({ searchParams }: { searchParams: Promise<{ dinas?: string }> }) {
    const session = await getSession();
    if (session?.role !== "SUPERADMIN") redirect("/dashboard");
    const dinasId = Number((await searchParams).dinas) || session.perangkatDaerahId;
    const [daftarDinas, pegawai, masa] = await Promise.all([
        prisma.perangkatDaerah.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true } }),
        prisma.pegawai.findMany({ where: { perangkatDaerahId: dinasId }, orderBy: { nama: "asc" }, select: { nip: true, nama: true } }),
        prisma.masaJabatan.findMany({ where: { perangkatDaerahId: dinasId }, select: { id: true, jabatan: true, mulai: true, pegawai: { select: { nama: true, nip: true } } } }),
    ]);
    masa.sort((a, b) => b.mulai.getTime() - a.mulai.getTime());

    return (
        <div className="mx-auto max-w-layar space-y-4">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Masa jabatan</h1>
                <p className="text-sm text-slate-600">Nama di kuitansi, SPPD, dan laporan mengikuti pejabat pada tanggal dokumennya.</p>
            </div>
            <FormPejabat key={dinasId} dinasId={dinasId} daftarDinas={daftarDinas} daftarPegawai={pegawai} />
            <div className="grid gap-4 lg:grid-cols-2">
            {(Object.keys(JABATAN) as Jabatan[]).map((jabatan) => {
                const daftar = masa.filter((m) => m.jabatan === jabatan);
                const kini = pejabatPada(daftar, isoWib());
                return (
                    <section key={jabatan} aria-labelledby={jabatan} className="rounded-lg bg-white p-5">
                        <h2 id={jabatan} className="text-base font-semibold text-slate-900">{JABATAN[jabatan]}</h2>
                        {daftar.length === 0 ? <p className="mt-2 text-sm text-slate-600">Belum ada catatan. Dokumen memakai pegawai yang berperan {jabatan} sekarang.</p> : (
                            <ul className="mt-2 divide-y divide-slate-100">
                                {daftar.map((m, i) => (
                                    <li key={m.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-900">{m.pegawai.nama}{m === kini && <span className="ml-2 inline-block rounded-sm bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-800">Menjabat</span>}</p>
                                            <p className="text-slate-600">
                                                {m.mulai.toISOString().startsWith(AWAL_DATA) ? "Sejak awal data" : `Mulai ${tgl(m.mulai)}`}
                                                {i > 0 && ` sampai ${tgl(new Date(daftar[i - 1].mulai.getTime() - HARI))}`}
                                            </p>
                                        </div>
                                        <TombolHapus id={m.id} nama={m.pegawai.nama} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                );
            })}
            </div>
        </div>
    );
}
