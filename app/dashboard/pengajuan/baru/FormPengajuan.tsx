"use client";

import { useState } from "react";
import {
    Plus,
    Trash2,
    Save,
    UserPlus,
    Search,
    ChevronDown,
    Check,
    MapPin,
    Calendar,
    Briefcase,
    Globe
} from "lucide-react";
import { useRouter } from "next/navigation";
// Menggunakan import relatif yang aman
import { createPengajuan } from "./actions";

// --- DEFINISI TYPE SAFETY ---
interface Pegawai {
    nip: string;
    nama: string;
    jabatan: string;
}

interface PerangkatDaerah {
    id: string;
    nama: string;
}

interface FormPengajuanProps {
    daftarPegawai: Pegawai[];
    daftarPD: PerangkatDaerah[];
}

export interface CreatePengajuanPayload {
    uraian: string;
    tujuan: string;
    tglMulai: string;
    tglSelesai: string;
    pdId: string;
    jenisPerjadin: string;
    pegawai: string[];
}

export default function FormPengajuan({ daftarPegawai, daftarPD }: FormPengajuanProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    // State Form Data
    const [selectedPegawai, setSelectedPegawai] = useState<string[]>([""]);
    const [selectedPD, setSelectedPD] = useState<string>("");

    // UI States
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const [searchTermPD, setSearchTermPD] = useState("");
    const [searchTermPegawai, setSearchTermPegawai] = useState<{ [key: number]: string }>({});

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!selectedPD) return alert("Pilih Perangkat Daerah terlebih dahulu!");
        if (selectedPegawai.some(nip => nip === "")) return alert("Terdapat kolom pegawai yang belum dipilih!");

        setLoading(true);

        const formData = new FormData(e.currentTarget);

        const payload: CreatePengajuanPayload = {
            uraian: formData.get("uraian") as string,
            tujuan: formData.get("tujuan") as string,
            tglMulai: formData.get("tglMulai") as string,
            tglSelesai: formData.get("tglSelesai") as string,
            jenisPerjadin: formData.get("jenisPerjadin") as string,
            pdId: selectedPD,
            pegawai: selectedPegawai,
        };

        // PERBAIKAN: Jangan bungkus createPengajuan dalam try/catch
        // agar redirect() dari server tidak tertangkap sebagai error di client.
        const result = await createPengajuan(payload);

        // Jika server mengirimkan object error (bukan redirect)
        if (result?.error) {
            alert(result.error);
            setLoading(false);
        }
        // Jika sukses, server action akan melakukan redirect secara otomatis
    };

    const pdTerpilih = daftarPD.find((pd) => pd.id.toString() === selectedPD);

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            {/* --- SECTION 1: DETAIL TUGAS --- */}
            <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8 relative">
                <div className="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-[0.2em]">
                    <span className="w-8 h-[2px] bg-indigo-600"></span>
                    Informasi Utama
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2 space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Uraian Kegiatan</label>
                        <textarea
                            name="uraian"
                            required
                            rows={3}
                            className="w-full p-5 bg-slate-50 border border-slate-200 rounded-[1.5rem] focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all text-sm font-medium"
                            placeholder="Sebutkan maksud dan tujuan perjalanan dinas..."
                        />
                    </div>

                    <div className="space-y-2 relative">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                            <Briefcase className="w-3 h-3"/> Perangkat Daerah
                        </label>
                        <div
                            onClick={() => setOpenDropdown(openDropdown === 'pd' ? null : 'pd')}
                            className={`w-full p-4 bg-slate-50 border ${openDropdown === 'pd' ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-slate-200'} rounded-2xl cursor-pointer flex justify-between items-center transition-all`}
                        >
                            <span className={`text-sm font-bold ${pdTerpilih ? 'text-slate-700' : 'text-slate-400'}`}>
                                {pdTerpilih ? pdTerpilih.nama : "Cari Perangkat Daerah..."}
                            </span>
                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openDropdown === 'pd' ? 'rotate-180' : ''}`} />
                        </div>

                        {openDropdown === 'pd' && (
                            <div className="absolute z-[70] w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                                <div className="p-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
                                    <Search className="w-4 h-4 text-slate-400" />
                                    <input
                                        autoFocus
                                        placeholder="Ketik nama dinas/badan..."
                                        className="bg-transparent border-none outline-none text-sm text-slate-700 w-full font-medium"
                                        onChange={(e) => setSearchTermPD(e.target.value.toLowerCase())}
                                    />
                                </div>
                                <div className="max-h-60 overflow-y-auto p-2">
                                    {daftarPD
                                        .filter((pd) => pd.nama.toLowerCase().includes(searchTermPD))
                                        .map((pd) => (
                                            <div
                                                key={pd.id}
                                                onClick={() => {
                                                    setSelectedPD(pd.id.toString());
                                                    setOpenDropdown(null);
                                                    setSearchTermPD("");
                                                }}
                                                className="p-3 hover:bg-indigo-50 rounded-xl cursor-pointer flex justify-between items-center group transition-colors"
                                            >
                                                <span className="text-sm font-bold text-slate-600 group-hover:text-indigo-600">{pd.nama}</span>
                                                {selectedPD === pd.id.toString() && <Check className="w-4 h-4 text-indigo-600" />}
                                            </div>
                                        ))
                                    }
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                            <MapPin className="w-3 h-3"/> Kota Tujuan
                        </label>
                        <input
                            name="tujuan"
                            required
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold"
                            placeholder="Contoh: Jakarta Pusat"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                            <Calendar className="w-3 h-3"/> Tanggal Mulai
                        </label>
                        <input type="date" name="tglMulai" required className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                            <Calendar className="w-3 h-3"/> Tanggal Selesai
                        </label>
                        <input type="date" name="tglSelesai" required className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                            <Globe className="w-3 h-3"/> Jenis Perjalanan Dinas
                        </label>
                        <div className="relative">
                            <select
                                name="jenisPerjadin"
                                required
                                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none text-sm font-bold text-slate-700 cursor-pointer"
                            >
                                <option value="Dalam Provinsi">Dalam Provinsi</option>
                                <option value="Luar Provinsi">Luar Provinsi</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>
                </div>
            </div>

            {/* --- SECTION 2: PERSONEL --- */}
            <div className="bg-[#0f172a] p-8 md:p-10 rounded-[2.5rem] shadow-2xl space-y-8">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
                            <UserPlus className="w-5 h-5 text-indigo-400" />
                        </div>
                        <h2 className="text-lg font-bold text-white tracking-tight">Personel Pelaksana</h2>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSelectedPegawai([...selectedPegawai, ""])}
                        className="text-[11px] font-black uppercase tracking-widest bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-500 transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20"
                    >
                        <Plus className="w-4 h-4" /> Tambah
                    </button>
                </div>

                <div className="space-y-4">
                    {selectedPegawai.map((val, idx) => {
                        const terpilih = daftarPegawai.find((p) => p.nip === val);
                        const isDropdownOpen = openDropdown === idx.toString();

                        return (
                            <div key={idx} className="flex items-center gap-4 group">
                                <div className="relative flex-1">
                                    <div
                                        onClick={() => setOpenDropdown(isDropdownOpen ? null : idx.toString())}
                                        className={`w-full p-5 bg-[#1e293b] border ${isDropdownOpen ? 'border-indigo-500 ring-4 ring-indigo-500/10' : 'border-slate-700'} rounded-[1.5rem] text-white text-sm cursor-pointer flex justify-between items-center transition-all hover:border-slate-500`}
                                    >
                                        <div className="flex flex-col">
                                            {terpilih ? (
                                                <>
                                                    <span className="font-bold text-indigo-400 text-[10px] uppercase tracking-widest mb-0.5">{terpilih.nip}</span>
                                                    <span className="font-bold">{terpilih.nama}</span>
                                                </>
                                            ) : (
                                                <span className="text-slate-500 font-medium">Cari nama atau NIP pegawai...</span>
                                            )}
                                        </div>
                                        <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                    </div>

                                    {isDropdownOpen && (
                                        <div className="absolute z-[60] w-full mt-3 bg-[#1e293b] border border-slate-700 rounded-[1.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                                            <div className="p-4 border-b border-slate-700 flex items-center gap-3 bg-[#161e2e]">
                                                <Search className="w-4 h-4 text-indigo-400" />
                                                <input
                                                    autoFocus
                                                    placeholder="Ketik nama / NIP..."
                                                    className="bg-transparent border-none outline-none text-sm text-white w-full font-medium"
                                                    onChange={(e) => setSearchTermPegawai({ ...searchTermPegawai, [idx]: e.target.value.toLowerCase() })}
                                                />
                                            </div>
                                            <div className="max-h-64 overflow-y-auto p-2">
                                                {daftarPegawai
                                                    .filter((p) =>
                                                        p.nama.toLowerCase().includes(searchTermPegawai[idx] || "") ||
                                                        p.nip.includes(searchTermPegawai[idx] || "")
                                                    )
                                                    .map((p) => (
                                                        <div
                                                            key={p.nip}
                                                            onClick={() => {
                                                                const newArr = [...selectedPegawai];
                                                                newArr[idx] = p.nip;
                                                                setSelectedPegawai(newArr);
                                                                setOpenDropdown(null);
                                                            }}
                                                            className="p-4 hover:bg-indigo-600/20 hover:text-indigo-400 rounded-2xl cursor-pointer flex justify-between items-center group transition-all mb-1"
                                                        >
                                                            <div className="flex flex-col">
                                                                <span className="text-sm font-bold text-slate-200 group-hover:text-white">{p.nama}</span>
                                                                <span className="text-[10px] text-slate-500 font-mono tracking-tight">{p.nip} — {p.jabatan}</span>
                                                            </div>
                                                            {val === p.nip && <Check className="w-4 h-4 text-indigo-400" />}
                                                        </div>
                                                    ))
                                                }
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {selectedPegawai.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedPegawai(selectedPegawai.filter((_, i) => i !== idx))}
                                        className="p-5 bg-red-500/10 text-red-500 rounded-[1.5rem] hover:bg-red-500 hover:text-white transition-all shrink-0 shadow-sm"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-xs px-4 z-50">
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-indigo-600 text-white p-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-[0_20px_50px_rgba(79,70,229,0.3)] hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                >
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save className="w-5 h-5" /> Simpan Pengajuan</>}
                </button>
            </div>

            {openDropdown !== null && <div className="fixed inset-0 z-[55] bg-black/5" onClick={() => setOpenDropdown(null)} />}
        </form>
    );
}