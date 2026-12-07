"use client";

import { useTransition } from "react";
import { CheckCircle2, XCircle, Loader2, ShieldAlert } from "lucide-react";
import { approvePengajuan, rejectPengajuan } from "../baru/actions";
import { confirmDestructive, showToast } from "@/lib/swal";
import Swal from 'sweetalert2';

/**
 * Fungsi upload yang diperbaiki untuk menangani FormData dengan benar
 * dan kompatibel dengan API Route di environment production.
 */
async function uploadFile(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/upload", {
        method: "POST",
        body: formData
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah file ke server");
    }

    // Mengembalikan URL hasil upload (dari Cloudinary/S3/Vercel Blob)
    return data.url;
}

interface ApprovalButtonsProps {
    id: string;
    canApprove: boolean;
}

export function ApprovalButtons({ id, canApprove }: ApprovalButtonsProps) {
    const [isPending, startTransition] = useTransition();

    // LOGIC PROTECTION: Jika false, tampilkan badge status saja
    if (canApprove === false) {
        return (
            <div className="flex items-center gap-2 px-5 py-2.5 bg-slate-50 border border-slate-200 text-slate-400 rounded-2xl font-bold text-[10px] uppercase tracking-widest">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                Menunggu Verifikasi Admin
            </div>
        );
    }

    const handleApprove = async () => {
        const { value: formValues } = await Swal.fire({
            title: 'Konfirmasi Persetujuan',
            html: `
                <div class="text-left space-y-5 p-2 mt-4">
                    <div class="space-y-2">
                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em] block ml-1">Nomor Surat Tugas</label>
                        <input id="no-st" class="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:border-indigo-500 outline-none transition-all font-bold text-sm bg-slate-50/50" placeholder="Contoh: 090/ST/2026">
                        <div class="flex flex-col gap-2 mt-2">
                             <label class="text-[9px] font-bold text-indigo-500 uppercase ml-1">Upload Surat Tugas (PDF) <span class="text-slate-400 normal-case font-semibold">- opsional</span></label>
                             <input type="file" id="file-st" accept=".pdf" class="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-indigo-50 file:text-indigo-600 border border-slate-100 rounded-xl p-1">
                        </div>
                    </div>
                    <hr class="border-slate-100" />
                    <div class="space-y-2">
                        <label class="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em] block ml-1">Nomor SPPD</label>
                        <input id="no-sppd" class="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:border-indigo-500 outline-none transition-all font-bold text-sm bg-slate-50/50" placeholder="Contoh: 090/SPPD/2026">
                        <div class="flex flex-col gap-2 mt-2">
                             <label class="text-[9px] font-bold text-indigo-500 uppercase ml-1">Upload SPPD (PDF) <span class="text-slate-400 normal-case font-semibold">- opsional</span></label>
                             <input type="file" id="file-sppd" accept=".pdf" class="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-indigo-50 file:text-indigo-600 border border-slate-100 rounded-xl p-1">
                        </div>
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Setujui & Simpan',
            cancelButtonText: 'Batal',
            reverseButtons: true,
            buttonsStyling: false,
            customClass: {
                popup: 'rounded-[3rem] p-10 shadow-2xl border-none',
                title: 'text-2xl font-black text-slate-800 tracking-tight',
                confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest ml-4 transition-all',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-500 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all'
            },
            preConfirm: () => {
                const noST = (document.getElementById('no-st') as HTMLInputElement).value;
                const noSPPD = (document.getElementById('no-sppd') as HTMLInputElement).value;
                const fileST = (document.getElementById('file-st') as HTMLInputElement).files?.[0];
                const fileSPPD = (document.getElementById('file-sppd') as HTMLInputElement).files?.[0];

                if (!noST || !noSPPD) return Swal.showValidationMessage('Nomor Surat wajib diisi');

                return { noST, noSPPD, fileST, fileSPPD };
            }
        });

        if (formValues) {
            startTransition(async () => {
                try {
                    Swal.fire({
                        title: formValues.fileST || formValues.fileSPPD ? 'Mengunggah Dokumen...' : 'Menyimpan...',
                        html: 'Mohon tunggu sebentar',
                        didOpen: () => Swal.showLoading(),
                        allowOutsideClick: false
                    });

                    // Upload opsional: hanya file yang dipilih yang diunggah
                    const [urlST, urlSPPD] = await Promise.all([
                        formValues.fileST ? uploadFile(formValues.fileST) : undefined,
                        formValues.fileSPPD ? uploadFile(formValues.fileSPPD) : undefined,
                    ]);

                    // Kirim URL ke Server Action untuk simpan ke Database
                    const res = await approvePengajuan(id, {
                        noSuratTugas: formValues.noST,
                        noSPPD: formValues.noSPPD,
                        urlSuratTugas: urlST,
                        urlSPPD: urlSPPD
                    });

                    Swal.close();
                    if (res?.error) {
                        showToast('error', res.error);
                    } else {
                        showToast('success', "Pengajuan Berhasil Disetujui!");
                    }
                } catch (error: unknown) {
                    Swal.close();
                    const message = error instanceof Error ? error.message : "Gagal memproses pengajuan.";
                    showToast('error', message);
                }
            });
        }
    };

    const handleReject = async () => {
        const result = await confirmDestructive("Tolak Pengajuan?", "Data akan ditolak.", "Ya, Tolak", "Batal");
        if (result.isConfirmed) {
            startTransition(async () => {
                const res = await rejectPengajuan(id);
                if (res?.error) showToast('error', res.error);
                else showToast('success', "Pengajuan ditolak.");
            });
        }
    };

    return (
        <div className="flex items-center gap-3">
            <button
                onClick={handleReject}
                disabled={isPending}
                className="px-5 py-2.5 bg-white border border-red-100 text-red-500 rounded-2xl font-bold text-xs hover:bg-red-50 disabled:opacity-50 transition-all"
            >
                <XCircle className="w-4 h-4 inline mr-2" /> Tolak
            </button>
            <button
                onClick={handleApprove}
                disabled={isPending}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-2xl font-bold text-xs hover:bg-indigo-700 shadow-lg shadow-indigo-200 disabled:bg-indigo-400 transition-all"
            >
                {isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                ) : (
                    <CheckCircle2 className="w-4 h-4 inline mr-2" />
                )}
                Setujui & Terbitkan
            </button>
        </div>
    );
}