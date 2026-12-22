// app/dashboard/pengajuan/baru/page.tsx
import FormPengajuan from "./FormPengajuan";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { loadFormData } from "./data";
import { getSession, ROLE_PENYETUJU } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TambahPengajuanPage() {
    const session = await getSession();
    if (!session) redirect("/login?expired=1");
    if (!ROLE_PENYETUJU.includes(session.role)) redirect("/dashboard/pengajuan");

    const formData = await loadFormData(session.perangkatDaerahId);

    return (
        <div className="mx-auto max-w-[100rem] space-y-4">
            <div className="flex items-center gap-4">
                <Link
                    href="/dashboard/pengajuan"
                    aria-label="Kembali" className="inline-flex size-11 items-center justify-center rounded-md bg-white hover:bg-slate-50 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-slate-600" />
                </Link>
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Buat Perjalanan Dinas</h1>
                    <p className="text-sm text-slate-600">Perjalanan langsung aktif setelah disimpan.</p>
                </div>
            </div>

            <FormPengajuan
                {...formData}
                userPdId={session.perangkatDaerahId ?? null}
            />
        </div>
    );
}