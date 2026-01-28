"use client";

import React, { useState } from 'react';
import {
    FileText, Plus, Upload, X, Check, Trash2,
    Loader2, Send, Zap, Shield, Leaf, Search
} from 'lucide-react';

// --- Interfaces ---
interface ASN {
    nip: string;
    nama: string;
    jabatan: string;
}

interface FeatureCardProps {
    icon: React.ReactNode;
    title: string;
    desc: string;
    bgColor: string;
}

interface StepItemProps {
    num: string;
    title: string;
    desc: string;
    color: string;
}

export default function WelcomePage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSuccessOpen, setIsSuccessOpen] = useState(false);

    // Flow State
    const [step, setStep] = useState(1); // 1: Upload, 2: ASN List
    const [isUploading, setIsUploading] = useState(false);
    const [uploadedFile, setUploadedFile] = useState<{name: string, url: string} | null>(null);

    // ASN State
    const [listASN, setListASN] = useState<ASN[]>([]);
    const [nipInput, setNipInput] = useState("");
    const [isVerifying, setIsVerifying] = useState(false);

    // --- Handlers ---

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 1500));
            setUploadedFile({ name: file.name, url: "temp_url" });
            setStep(2); // Pindah ke input ASN setelah upload sukses
        } finally {
            setIsUploading(false);
        }
    };

    const verifyAndAddASN = async () => {
        if (nipInput.length !== 18) return alert("NIP harus 18 digit");
        if (listASN.some(a => a.nip === nipInput)) return alert("Pegawai sudah ada di daftar");

        setIsVerifying(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 800));
            if (nipInput.startsWith("19")) {
                const newASN: ASN = {
                    nip: nipInput,
                    nama: `Pegawai ${nipInput.substring(0, 5)}`,
                    jabatan: "Fungsional Umum"
                };
                setListASN([...listASN, newASN]);
                setNipInput("");
            } else {
                alert("NIP tidak ditemukan!");
            }
        } finally {
            setIsVerifying(false);
        }
    };

    const removeASN = (index: number) => {
        setListASN(listASN.filter((_, i) => i !== index));
    };

    const submitFinal = async () => {
        setIsVerifying(true);
        await new Promise(resolve => setTimeout(resolve, 2000));
        setIsModalOpen(false);
        setIsSuccessOpen(true);
        setIsVerifying(false);
    };

    return (
        <main className="min-h-screen bg-white text-slate-900 font-sans">
            {/* HERO SECTION - Slate Theme */}
            <section className="relative bg-slate-900 text-white py-24 overflow-hidden">
                <div className="absolute inset-0 opacity-20">
                    <svg className="h-full w-full" fill="currentColor" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <circle cx="0" cy="0" r="40" />
                        <circle cx="100" cy="100" r="30" />
                    </svg>
                </div>

                <div className="relative max-w-7xl mx-auto px-4 text-center">
                    <div className="w-24 h-24 bg-slate-800 backdrop-blur-md rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-2xl ring-1 ring-white/10">
                        <FileText className="w-12 h-12 text-indigo-400" />
                    </div>
                    <h1 className="text-5xl lg:text-7xl font-black mb-6 tracking-tight">e-Perjadin</h1>
                    <h2 className="text-xl lg:text-2xl font-light mb-10 text-slate-400 max-w-2xl mx-auto">
                        Sistem Elektronik Perjalanan Dinas Modern dengan standar keamanan tinggi dan efisiensi birokrasi.
                    </h2>
                    <button
                        onClick={() => { setIsModalOpen(true); setStep(1); setListASN([]); setUploadedFile(null); }}
                        className="bg-indigo-600 text-white font-bold py-4 px-10 rounded-2xl hover:bg-indigo-500 transition-all shadow-lg transform hover:-translate-y-1 text-lg flex items-center mx-auto"
                    >
                        <Plus className="w-5 h-5 mr-2 stroke-[3]" />
                        Ajukan Sekarang
                    </button>
                </div>
            </section>

            {/* KEUNGGULAN */}
            <section className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-slate-900 mb-4">Keunggulan e-Perjadin</h2>
                        <div className="h-1 w-16 bg-indigo-600 mx-auto rounded-full"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                        <FeatureCard
                            icon={<Zap className="w-6 h-6 text-indigo-600" />}
                            title="Cepat & Efisien"
                            desc="Digitalisasi penuh yang memangkas waktu tunggu persetujuan secara signifikan."
                            bgColor="bg-slate-50"
                        />
                        <FeatureCard
                            icon={<Shield className="w-6 h-6 text-indigo-600" />}
                            title="Aman & Akurat"
                            desc="Integrasi data real-time mencegah kesalahan input NIP dan data kepegawaian."
                            bgColor="bg-slate-50"
                        />
                        <FeatureCard
                            icon={<Leaf className="w-6 h-6 text-indigo-600" />}
                            title="Ramah Lingkungan"
                            desc="Mengurangi penggunaan kertas (paperless) untuk kelestarian lingkungan."
                            bgColor="bg-slate-50"
                        />
                    </div>
                </div>
            </section>

            {/* CARA PENGGUNAAN */}
            <section className="py-20 bg-slate-50">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <h2 className="text-3xl font-bold text-slate-900 mb-12">Cara Pengajuan</h2>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <StepItem num="1" title="Upload" desc="Unggah dokumen undangan resmi (PDF/JPG)." color="text-slate-400" />
                        <StepItem num="2" title="Input ASN" desc="Masukkan daftar NIP pegawai yang bertugas." color="text-slate-400" />
                        <StepItem num="3" title="Validasi" desc="Sistem memverifikasi data secara otomatis." color="text-slate-400" />
                        <StepItem num="4" title="Selesai" desc="Kirim dan pantau status persetujuan." color="text-indigo-600" />
                    </div>
                </div>
            </section>

            {/* MODAL PENGAJUAN */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-[2rem] max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200">
                        <div className="p-8 lg:p-10">
                            <div className="flex justify-between items-center mb-8">
                                <h3 className="text-2xl font-bold text-slate-800 tracking-tight">Pengajuan Perjadin</h3>
                                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 text-slate-400 rounded-full transition-all">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* STEP 1: UPLOAD DOKUMEN */}
                            {step === 1 && (
                                <div className="space-y-6">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white text-sm font-bold">1</span>
                                        <h4 className="font-bold text-slate-700">Upload Dokumen Undangan</h4>
                                    </div>
                                    <label className="flex flex-col items-center justify-center w-full h-52 border-2 border-dashed border-slate-200 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-3xl cursor-pointer transition-all">
                                        <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.jpg,.jpeg,.png" />
                                        {isUploading ? <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" /> : <Upload className="w-10 h-10 text-slate-400 mb-3" />}
                                        <span className="text-slate-600 font-semibold">{isUploading ? "Mengunggah..." : "Pilih Dokumen Perjalanan"}</span>
                                        <span className="text-slate-400 text-xs mt-1">Format PDF atau Gambar (Maks. 5MB)</span>
                                    </label>
                                </div>
                            )}

                            {/* STEP 2: INPUT ASN */}
                            {step === 2 && (
                                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                                    <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <FileText className="w-5 h-5 text-indigo-600" />
                                            <span className="text-sm font-bold text-indigo-900 truncate max-w-[200px]">{uploadedFile?.name}</span>
                                        </div>
                                        <button onClick={() => setStep(1)} className="text-xs font-bold text-indigo-600 hover:underline">Ganti File</button>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white text-sm font-bold">2</span>
                                        <h4 className="font-bold text-slate-700">Daftar Personel (ASN)</h4>
                                    </div>

                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                            <input
                                                type="text"
                                                value={nipInput}
                                                onChange={(e) => setNipInput(e.target.value.replace(/\D/g, ''))}
                                                maxLength={18}
                                                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-mono"
                                                placeholder="Masukkan 18 Digit NIP..."
                                            />
                                        </div>
                                        <button
                                            onClick={verifyAndAddASN}
                                            disabled={isVerifying}
                                            className="bg-slate-900 text-white px-5 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center disabled:opacity-50"
                                        >
                                            {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                        </button>
                                    </div>

                                    <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                                        {listASN.map((asn, idx) => (
                                            <div key={asn.nip} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                                                <div>
                                                    <p className="text-sm font-bold text-slate-800">{asn.nama}</p>
                                                    <p className="text-[10px] text-slate-400 font-mono">{asn.nip}</p>
                                                </div>
                                                <button onClick={() => removeASN(idx)} className="text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                                            </div>
                                        ))}
                                        {listASN.length === 0 && <p className="text-center py-4 text-slate-400 text-sm italic">Belum ada pegawai ditambahkan</p>}
                                    </div>

                                    <button
                                        onClick={submitFinal}
                                        disabled={listASN.length === 0 || isVerifying}
                                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-200 transition-all disabled:opacity-20 flex items-center justify-center gap-2"
                                    >
                                        {isVerifying ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Send className="w-4 h-4" /> <span>Kirim Pengajuan</span></>}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* SUCCESS MODAL */}
            {isSuccessOpen && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                    <div className="bg-white rounded-[2.5rem] max-w-sm w-full p-10 text-center shadow-2xl border border-slate-100">
                        <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-100 text-white">
                            <Check className="w-10 h-10 stroke-[3]" />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-900 mb-2">Berhasil Terkirim</h3>
                        <p className="text-slate-500 mb-8 text-sm">Pengajuan perjalanan dinas Anda sedang dalam proses verifikasi admin.</p>
                        <button
                            onClick={() => setIsSuccessOpen(false)}
                            className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl hover:bg-slate-800 transition-colors"
                        >
                            Kembali ke Beranda
                        </button>
                    </div>
                </div>
            )}
        </main>
    );
}

// --- Helper Components with Types ---

function FeatureCard({ icon, title, desc, bgColor }: FeatureCardProps) {
    return (
        <div className={`${bgColor} p-8 rounded-3xl transition-all duration-300 hover:shadow-xl border border-slate-100 group`}>
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                {icon}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
            <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
        </div>
    );
}

function StepItem({ num, title, desc, color }: StepItemProps) {
    return (
        <div className="relative group">
            <div className="w-14 h-14 bg-white shadow-md rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:-translate-y-1 transition-transform">
                <span className={`text-xl font-black ${color}`}>{num}</span>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
            <p className="text-slate-400 text-xs leading-relaxed px-4">{desc}</p>
        </div>
    );
}