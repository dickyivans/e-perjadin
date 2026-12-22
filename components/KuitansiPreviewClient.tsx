"use client";

import React, { useSyncExternalStore } from 'react';
import { PDFViewer, PDFDownloadLink } from '@react-pdf/renderer';
import { KuitansiDocument } from '@/components/KuitansiPDFTemplate';
import { Download, Loader2, ArrowLeft, Eye, Receipt } from 'lucide-react';
import { useRouter } from 'next/navigation';

function useIsClient() {
    return useSyncExternalStore(() => () => { }, () => true, () => false);
}

export default function KuitansiPreviewClient({ data, kopData, tanggal }: { data: any[], kopData: any, /** Diisi bila tanggal kuitansi boleh diganti */ tanggal?: string }) {
    const isClient = useIsClient();
    const router = useRouter();

    if (!isClient) return null;

    // Use the first item's nomor for filename, or generic if multiple
    const fileNum = data.length > 0 ? data[0].nomor.replace(/[/\\?%*:|"<>\s]/g, '_') : 'NEW';
    const fileName = `KUITANSI_${fileNum}.pdf`;

    return (
        <div className="h-[calc(100dvh-6rem)] lg:h-[calc(100dvh-8rem)] w-full flex flex-col bg-slate-900 overflow-hidden">
            <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={() => router.back()} aria-label="Kembali" className="inline-flex size-11 items-center justify-center hover:bg-slate-100 rounded-full text-slate-600">
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                            <Receipt size={18} className="text-emerald-700" /> Preview Kuitansi
                        </h1>
                        <p className="text-xs text-slate-600">{kopData?.nama || "Dinas Belum Diatur"}</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {tanggal && (
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">Tanggal bayar
                            <input type="date" defaultValue={tanggal} onChange={(e) => e.target.value >= "2000" && router.replace(`?tanggal=${e.target.value}`)} className="min-h-11 border border-slate-300 px-4 font-normal text-slate-900" />
                        </label>
                    )}
                    <PDFDownloadLink
                        document={<KuitansiDocument items={data} kopData={kopData} />}
                        fileName={fileName}
                    >
                        {({ loading }) => (
                            <button
                                disabled={loading}
                                className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-md text-sm font-bold flex items-center gap-2 transition-colors shadow-md disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
                                Cetak PDF
                            </button>
                        )}
                    </PDFDownloadLink>
                </div>
            </div>

            <div className="flex-1 bg-slate-800 flex items-center justify-center p-0 sm:p-4 overflow-hidden">
                <PDFViewer className="w-full h-full border-0 shadow-lg">
                    <KuitansiDocument items={data} kopData={kopData} />
                </PDFViewer>
            </div>
        </div>
    );
}
