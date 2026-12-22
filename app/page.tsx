import Image from "next/image";
import { BadgeCheck, Plane, ReceiptText, Wallet } from "lucide-react";
import FormMasuk from "@/components/FormMasuk";
import JaringanTitik from "@/components/JaringanTitik";

const FITUR = [
    { icon: Wallet, judul: "Anggaran", isi: "Pagu dan sisa tiap rekening" },
    { icon: ReceiptText, judul: "Belanja", isi: "Bukti, pajak, dan kuitansi" },
    { icon: Plane, judul: "Perjalanan Dinas", isi: "SPPD dan laporan biaya" },
];

export default function WelcomePage() {
    return (
        <div className="relative isolate flex min-h-dvh flex-col bg-ink text-white">
            <div className="pointer-events-none fixed inset-0 -z-10">
                <Image src="/bg-masuk.webp" alt="" fill priority unoptimized decoding="sync" className="object-cover" />
                <div className="absolute inset-0 bg-linear-115 from-ink/90 via-ink/70 to-brand-900/55" />
                <JaringanTitik />
            </div>

            <header className="mx-auto flex w-full max-w-7xl items-center gap-4 px-6 py-6 sm:py-8">
                <Image src="/logo-sgu.png" alt="Lambang Kabupaten Sanggau" width={52} height={52} className="object-contain" priority />
                <Image src="/logo-brand-image.png" alt="Logo SIKAT" width={52} height={52} className="object-contain" priority />
            </header>

            <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
                <div className="grid w-full max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                    <section className="text-center lg:col-span-7 lg:text-left">
                        <p className="hidden items-center gap-2 rounded-sm border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-semibold sm:inline-flex">
                            <BadgeCheck className="size-4" aria-hidden="true" /> Pemerintah Kabupaten Sanggau
                        </p>
                        <h1 className="text-4xl font-extrabold tracking-tight sm:mt-5 sm:text-5xl">
                            SIKAT
                            <span className="mt-2 block text-2xl font-bold sm:text-4xl">Sistem Kendali Sub Kegiatan</span>
                        </h1>
                        <p className="mx-auto mt-4 hidden max-w-xl text-lg leading-relaxed text-slate-200 sm:block lg:mx-0">
                            Kelola anggaran sub kegiatan, belanja, SPPD, dan kuitansi dalam satu tempat.
                        </p>
                        <ul className="mt-7 hidden max-w-xl grid-cols-3 gap-3 text-left lg:grid">
                            {FITUR.map((f) => (
                                <li key={f.judul} className="rounded-lg border border-white/20 bg-white/10 p-4">
                                    <span className="flex size-9 items-center justify-center rounded-full bg-white/15">
                                        <f.icon className="size-[18px]" aria-hidden="true" />
                                    </span>
                                    <p className="mt-3 text-sm font-bold">{f.judul}</p>
                                    <p className="mt-0.5 text-xs text-slate-200">{f.isi}</p>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="mx-auto w-full max-w-md rounded-lg bg-white p-6 shadow-2xl sm:p-8 lg:col-span-5">
                        <FormMasuk />
                    </section>
                </div>
            </main>

            <footer className="px-6 py-5 text-center text-xs text-slate-300">&copy; 2026 SIKAT by Dicky Ivan Setiawan. Hak Cipta Dilindungi.</footer>
        </div>
    );
}
