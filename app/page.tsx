import Image from "next/image";
import FormMasuk from "@/components/FormMasuk";

export default function WelcomePage() {
    return (
        <main className="flex min-h-dvh flex-col lg:flex-row">
            <section className="flex flex-col justify-between gap-8 bg-ink px-6 py-8 text-white sm:px-10 lg:w-1/2 lg:px-16 lg:py-14">
                <div className="flex items-center gap-4">
                    <Image src="/logo-sgu.png" alt="Lambang Kabupaten Sanggau" width={52} height={52} className="object-contain" priority />
                    <Image src="/logo-brand-image.png" alt="Logo SIKAT" width={52} height={52} className="object-contain" priority />
                </div>
                <div>
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">SIKAT</h1>
                    <p className="mt-2 text-xl font-semibold">Sistem Kendali Sub Kegiatan</p>
                    <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-300">
                        Anggaran sub kegiatan, SPPD, laporan biaya, dan kuitansi Kabupaten Sanggau dalam satu tempat.
                    </p>
                </div>
                <p className="text-sm text-slate-400">&copy; 2026 SIKAT by Dicky Ivan Setiawan. Hak Cipta Dilindungi.</p>
            </section>

            <section className="flex flex-1 flex-col items-center justify-center bg-white px-6 py-12 sm:px-10 lg:px-16">
                <FormMasuk />
            </section>
        </main>
    );
}
