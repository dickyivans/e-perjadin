"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
    FileText, Zap, Shield, Leaf,
    ArrowRight, CheckCircle2
} from 'lucide-react';

// --- Interfaces ---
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
    const router = useRouter();

    return (
        <main className="min-h-screen bg-white text-slate-900 font-sans">
            {/* HERO SECTION */}
            <section className="relative bg-slate-900 text-white py-24 lg:py-32 overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <svg className="h-full w-full" fill="currentColor" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <circle cx="10" cy="10" r="40" />
                        <circle cx="90" cy="90" r="30" />
                    </svg>
                </div>

                <div className="relative max-w-7xl mx-auto px-4 text-center">
                    <div className="flex items-center justify-center gap-6 md:gap-10 mb-10 animate-in fade-in zoom-in duration-700">
                        <div className="relative w-18 h-18 md:w-20 md:h-20">
                            <Image
                                src="/logo-sgu.png"
                                alt="Logo Sanggau"
                                fill
                                className="object-contain"
                            />
                        </div>
                        <div className="h-10 w-px bg-white/20"></div>
                        <div className="relative w-18 h-18 md:w-20 md:h-20">
                            <Image
                                src="/logo-brand-image.png"
                                alt="Logo Brand"
                                fill
                                className="object-contain rounded-xl"
                            />
                        </div>
                    </div>

                    <h1 className="text-5xl lg:text-7xl font-black mb-6 tracking-tight italic">
                        e-Perjadin
                    </h1>

                    <h2 className="text-xl lg:text-2xl font-light mb-10 text-slate-400 max-w-3xl mx-auto leading-relaxed">
                        Solusi cerdas manajemen perjalanan dinas. Pantau proses pengajuan, verifikasi, hingga pelaporan dalam satu platform terintegrasi.
                    </h2>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="group bg-indigo-600 text-white font-bold py-4 px-10 rounded-2xl hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-500/20 transform hover:-translate-y-1 text-lg flex items-center"
                        >
                            Mulai Pengajuan
                            <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                        </button>
                    </div>

                    <div className="mt-16 flex items-center justify-center gap-6 text-slate-500 text-sm font-medium">
                        <span className="flex items-center gap-2 flex-col md:flex-row">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Validasi Pegawai Real-time
                        </span>
                        <span className="flex items-center gap-2 flex-col md:flex-row">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Akuntabilitas Pelaporan Keuangan
                        </span>
                    </div>
                </div>
            </section>

            {/* KEUNGGULAN SECTION */}
            <section className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="text-center mb-16">
                        <span className="text-indigo-600 font-bold tracking-widest uppercase text-sm">Kenapa Memilih Kami?</span>
                        <h2 className="text-3xl lg:text-4xl font-extrabold text-slate-900 mt-2 mb-4">Keunggulan Sistem e-Perjadin</h2>
                        <div className="h-1.5 w-20 bg-indigo-600 mx-auto rounded-full"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <FeatureCard
                            icon={<Zap className="w-6 h-6" />} // Hapus warna indigo di sini agar diatur oleh parent
                            title="Proses Instan"
                            desc="Verifikasi data NIP dan jabatan dilakukan secara otomatis saat pengajuan berlangsung."
                            bgColor="bg-slate-50"
                        />
                        <FeatureCard
                            icon={<Shield className="w-6 h-6" />}
                            title="Keamanan Data"
                            desc="Sistem enkripsi menjamin dokumen perjalanan dinas Anda tersimpan dengan aman dan legal."
                            bgColor="bg-slate-50"
                        />
                        <FeatureCard
                            icon={<Leaf className="w-6 h-6" />}
                            title="Paperless Policy"
                            desc="Dukung kelestarian lingkungan dengan mengurangi penggunaan kertas hingga 90%."
                            bgColor="bg-slate-50"
                        />
                    </div>
                </div>
            </section>

            {/* STEP SECTION */}
            <section className="py-24 bg-slate-900 text-white">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <h2 className="text-3xl font-bold mb-16">Alur Pengajuan Digital</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 relative">
                        <div className="hidden lg:block absolute top-10 left-0 w-full h-0.5 bg-slate-800 -z-0"></div>

                        <StepItem num="1" title="Login Dashboard" desc="Masuk ke akun Anda melalui portal dashboard." color="text-indigo-400" />
                        <StepItem num="2" title="Upload Surat Tugas" desc="Unggah dokumen Surat Tugas." color="text-indigo-400" />
                        <StepItem num="3" title="Pilih Pegawai" desc="Input daftar personel yang akan bertugas." color="text-indigo-400" />
                        <StepItem num="4" title="Cetak Surat" desc="Unduh SPPD yang telah disetujui." color="text-emerald-400" />
                    </div>
                </div>
            </section>

            <footer className="py-12 bg-white border-t border-slate-100 text-center">
                <p className="text-slate-400 text-sm">
                    &copy; {new Date().getFullYear()} e-Perjadin System by Dicky Ivan Setiawan. Hak Cipta Dilindungi.
                </p>
            </footer>
        </main>
    );
}

// --- Helper Components ---

function FeatureCard({ icon, title, desc, bgColor }: FeatureCardProps) {
    return (
        <div className={`${bgColor} p-10 rounded-[2.5rem] transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/5 border border-slate-100 group`}>
            {/* Perbaikan di bawah: ditambahkan group-hover:text-white dan warna default text-indigo-600 */}
            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 group-hover:bg-indigo-600 text-indigo-600 group-hover:text-white transition-all duration-300">
                {icon}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
            <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
        </div>
    );
}

function StepItem({ num, title, desc, color }: StepItemProps) {
    return (
        <div className="relative z-10 group">
            <div className="w-16 h-16 bg-slate-800 border-2 border-slate-700 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:border-indigo-500 transition-colors duration-300">
                <span className={`text-2xl font-black ${color}`}>{num}</span>
            </div>
            <h3 className="text-lg font-bold mb-2">{title}</h3>
            <p className="text-slate-500 text-sm leading-relaxed px-4">{desc}</p>
        </div>
    );
}