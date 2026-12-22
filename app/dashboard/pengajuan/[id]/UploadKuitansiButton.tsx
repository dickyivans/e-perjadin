"use client";

import { useState } from "react";
import { UploadCloud, FileText, Loader2, ExternalLink } from "lucide-react";
import { showToast } from "@/lib/swal";
import { useRouter } from "next/navigation";

export function UploadKuitansiButton({ id, currentUrl }: { id: string, currentUrl?: string | null }) {
    const [isUploading, setIsUploading] = useState(false);
    const router = useRouter();

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            showToast('error', "Ukuran file terlalu besar (Max 5MB)");
            return;
        }

        try {
            setIsUploading(true);

            // 1. Upload ke API
            const formData = new FormData();
            formData.append("file", file);
            const resUpload = await fetch("/api/upload", { method: "POST", body: formData });
            const uploadData = await resUpload.json();

            if (!resUpload.ok) throw new Error(uploadData.error);

            // 2. Update Database via API Route
            const resUpdate = await fetch(`/api/pengajuan/${id}/update-kuitansi`, {
                method: "PATCH",
                body: JSON.stringify({ url: uploadData.url }),
                headers: { "Content-Type": "application/json" }
            });

            if (!resUpdate.ok) throw new Error("Gagal mengupdate database");

            showToast('success', "Bukti kuitansi berhasil diunggah!");
            router.refresh();
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Terjadi kesalahan";
            showToast('error', message);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="bg-white rounded-lg p-8  relative overflow-hidden group animate-in slide-in-from-bottom-4 duration-500">
            <h3 className="font-bold text-slate-900 mb-6 text-xs opacity-60 flex items-center gap-2">
                <UploadCloud size={14} className="text-brand-500" /> Bukti Kuitansi Riil
            </h3>

            {currentUrl ? (
                <div className="space-y-4">
                    <a
                        href={currentUrl}
                        target="_blank"
                        className="flex items-center justify-between p-4 bg-emerald-50 rounded-lg border border-emerald-100 hover:bg-emerald-100 transition-colors group/link"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-emerald-700 shadow-sm">
                                <FileText size={16} />
                            </div>
                            <span className="text-[14px] font-bold text-emerald-900">Lihat Kuitansi</span>
                        </div>
                        <ExternalLink size={14} className="text-emerald-700" />
                    </a>

                    <label className="block text-center cursor-pointer">
                        <input type="file" className="hidden" onChange={handleUpload} disabled={isUploading} accept=".pdf,.zip,.rar" />
                        <span className="text-xs font-bold text-slate-600 hover:text-brand-600 transition-colors">
                            {isUploading ? "Mengunggah..." : "Ganti File Kuitansi"}
                        </span>
                    </label>
                </div>
            ) : (
                <div className="relative">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50 hover:bg-brand-50 hover:border-brand-200 transition-colors cursor-pointer group/upload">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            {isUploading ? (
                                <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                            ) : (
                                <>
                                    <UploadCloud className="w-8 h-8 text-slate-600 group-hover/upload:text-brand-500 transition-colors mb-2" />
                                    <p className="text-xs font-bold text-slate-600 group-hover/upload:text-brand-600 ">Upload Kuitansi</p>
                                    <p className="text-xs text-slate-600 mt-1">PDF atau ZIP (Max 5MB)</p>
                                </>
                            )}
                        </div>
                        <input type="file" className="hidden" onChange={handleUpload} disabled={isUploading} accept=".pdf,.zip,.rar" />
                    </label>
                </div>
            )}
        </div>
    );
}