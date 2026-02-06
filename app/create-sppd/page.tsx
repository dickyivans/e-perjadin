"use client";

import React, { useSyncExternalStore } from 'react';
import { PDFViewer, PDFDownloadLink } from '@react-pdf/renderer';
import { SPDDocument } from '@/components/PDFTemplate';
import { Download, Loader2, ArrowLeft, Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';

function useIsClient() {
    return useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    );
}

export default function CreateSPPD() {
    const isClient = useIsClient();
    const router = useRouter();

    const mockData = {
        nomor: "/DISKOMINFO-SP",
        lembarKe: "",
        pegawai: [
            {
                nama: "Andreas Ege, S.E., M.E.",
                nip: "198009222009011003",
                jabatan: "Plt. Kepala Bidang Statistik dan Persandian",
                pangkat: "Pembina",
                golongan: "IV/a",
                tingkatBiaya: ""
            },
            {
                nama: "Maria Welita Dwinanda, S.Stat.",
                nip: "200109282025042005",
                jabatan: "Statistisi Ahli Pertama",
                pangkat: "Penata Muda",
                golongan: "III/a",
                tingkatBiaya: ""
            }
        ],
        tujuan: "Kota Pontianak",
        tempatBerangkat: "Sanggau",
        tanggalBerangkat: "28 Januari 2026",
        tanggalKembali: "30 Januari 2026",
        lamanya: "3 Hari",
        maksud: "Melaksanakan kegiatan konsultasi dan koordinasi terkait fasilitasi pembuatan akun Satu Data Indonesia, pelaksanaan evaluasi penyelenggaraan SDI dan pengintegrasian portal Satu Data dengan aplikasi e-Walidata ke Dinas Komunikasi dan Informatika Kota Pontianak",
        alatAngkut: "Angkutan Umum",
        instansi: "Dinas Komunikasi dan Informatika Kabupaten Sanggau",
        akun: ""
    };

    if (!isClient) return null;

    // Generate filename berdasarkan jumlah pegawai
    const fileName = mockData.pegawai.length > 1
        ? `SPD_Multiple_Pegawai_${mockData.tanggalBerangkat.replace(/ /g, "_")}.pdf`
        : `SPD_${mockData.pegawai[0].nama.replace(/[,.\s]/g, "_")}.pdf`;

    return (
        <main className="h-screen w-full flex flex-col bg-slate-900 overflow-hidden">

            {/* Header - Fixed Height */}
            <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-600"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                            <Eye size={18} className="text-indigo-600" /> Preview Dokumen SPD
                        </h1>
                        <p className="text-xs text-slate-500">Live editor untuk format Surat Perjalanan Dinas</p>
                    </div>
                </div>

                <PDFDownloadLink
                    document={<SPDDocument data={mockData} />}
                    fileName={fileName}
                >
                    {({ loading }) => (
                        <button
                            disabled={loading}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
                            Cetak PDF
                        </button>
                    )}
                </PDFDownloadLink>
            </div>

            {/* Area Live Preview - Mengisi sisa layar (flex-1) */}
            <div className="flex-1 bg-slate-800 flex items-center justify-center p-0 sm:p-4 overflow-hidden">
                <PDFViewer
                    className="w-full h-full border-0 shadow-2xl"
                    showToolbar={true}
                >
                    <SPDDocument data={mockData} />
                </PDFViewer>
            </div>
        </main>
    );
}