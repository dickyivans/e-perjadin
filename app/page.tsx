import Image from "next/image";
import Link from "next/link";

const ALUR = [
    ["Buat pengajuan", "Pilih sub kegiatan, pelaksana, tujuan, dan tanggal."],
    ["Persetujuan dan SPPD", "Admin mengisi nomor Surat Tugas dan SPPD, lalu dokumen siap dicetak."],
    ["Kirim laporan", "Isi biaya transportasi, penginapan, dan biaya lain. Berkas laporan opsional."],
    ["Cetak kuitansi", "Kuitansi total dan per pegawai dibuat dari biaya yang dilaporkan."],
];

export default function WelcomePage() {
    return (
        <main className="flex min-h-dvh flex-col lg:flex-row">
            <section className="flex flex-col justify-between gap-12 bg-ink px-6 py-10 text-white sm:px-10 lg:w-1/2 lg:px-16 lg:py-14">
                <div className="flex items-center gap-4">
                    <Image src="/logo-sgu.png" alt="Lambang Kabupaten Sanggau" width={52} height={52} className="object-contain" priority />
                    <Image src="/logo-brand-image.png" alt="Logo e-Perjadin" width={52} height={52} className="object-contain" priority />
                </div>
                <div>
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">e-Perjadin</h1>
                    <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-300">
                        Pengajuan, SPPD, laporan biaya, dan kuitansi perjalanan dinas Kabupaten Sanggau dalam satu tempat.
                    </p>
                    <Link href="/dashboard" prefetch={false} className="mt-8 inline-flex min-h-12 items-center rounded-md bg-brand-600 px-6 font-semibold text-white transition-colors hover:bg-brand-700">
                        Masuk ke aplikasi
                    </Link>
                </div>
                <p className="text-sm text-slate-400">&copy; 2026 e-Perjadin System by Dicky Ivan Setiawan. Hak Cipta Dilindungi.</p>
            </section>

            <section className="flex flex-1 flex-col justify-center bg-white px-6 py-12 sm:px-10 lg:px-16">
                <h2 className="text-xl font-bold text-slate-900">Alur perjalanan dinas</h2>
                <ol className="mt-8 max-w-lg">
                    {ALUR.map(([judul, isi], i) => (
                        <li key={judul} className="relative flex gap-5 pb-8 last:pb-0">
                            {i < ALUR.length - 1 && <span className="absolute bottom-0 left-[17px] top-9 w-px bg-slate-300" aria-hidden="true" />}
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white" aria-hidden="true">{i + 1}</span>
                            <div className="pt-1.5">
                                <h3 className="font-semibold text-slate-900">{judul}</h3>
                                <p className="mt-1 text-sm leading-relaxed text-slate-600">{isi}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>
        </main>
    );
}
