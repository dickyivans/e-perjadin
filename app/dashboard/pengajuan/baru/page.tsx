// app/dashboard/pengajuan/baru/page.tsx
import FormPengajuan from "./FormPengajuan";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { loadFormData } from "./data";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TambahPengajuanPage() {
    const session = await getSession();
    if (!session) redirect("/login?expired=1");

    const formData = await loadFormData(session.perangkatDaerahId);

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-20 p-4">
            <div className="flex items-center gap-4">
                <Link
                    href="/dashboard/pengajuan"
                    className="p-2.5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all shadow-sm group"
                >
                    <ArrowLeft className="w-5 h-5 text-slate-600 group-hover:-translate-x-1 transition-transform" />
                </Link>
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Buat Perjalanan Dinas</h1>
                    <p className="text-sm text-slate-500 font-medium">Lengkapi formulir untuk menerbitkan surat tugas baru.</p>
                </div>
            </div>

            <FormPengajuan
                {...formData}
                userPdId={session.perangkatDaerahId ?? null}
            />
        </div>
    );
}