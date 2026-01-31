"use client";
import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, User, Lock, IdCard, Briefcase, GraduationCap, Search, ChevronDown, Check } from 'lucide-react';

interface PerangkatDaerah {
    id: number;
    nama: string;
}

interface Bidang {
    id: number;
    nama: string;
    perangkatDaerahId: number;
}

interface Pegawai {
    nip: string;
    nama: string;
    jabatan: string;
    pangkatGol: string;
    role: string;
    perangkatDaerahId: number;
    perangkatDaerah: PerangkatDaerah;
    bidangId?: number | null;
    bidang?: Bidang | null;
}

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: {
        nip: string;
        nama: string;
        jabatan: string;
        pangkatGol: string;
        password: string;
        role: string;
        perangkatDaerahId: string;
        bidangId: string
    }) => void;
    initialData?: Pegawai | null;
    pdList: PerangkatDaerah[];
    bidangList: Bidang[];
    loading: boolean;
}

export default function ModalPegawai({ isOpen, onClose, onSubmit, initialData, pdList, bidangList, loading }: ModalProps) {
    const [formData, setFormData] = useState(() => ({
        nip: initialData?.nip || "",
        nama: initialData?.nama || "",
        jabatan: initialData?.jabatan || "",
        pangkatGol: initialData?.pangkatGol || "",
        password: "",
        role: initialData?.role || "USER",
        perangkatDaerahId: initialData?.perangkatDaerahId?.toString() || "",
        bidangId: initialData?.bidangId?.toString() || ""
    }));

    // Logic Validasi Password
    const validatePassword = (pass: string) => {
        return {
            length: pass.length >= 8,
            upper: /[A-Z]/.test(pass),
            number: /[0-9]/.test(pass),
            symbol: /[!@#$%^&*(),.?":{}|<>]/.test(pass),
        };
    };

    const passwordStatus = validatePassword(formData.password);
    const isPasswordValid = Object.values(passwordStatus).every(Boolean);
    // Tombol simpan dinonaktifkan jika password diisi tapi tidak valid (untuk edit)
    // atau jika tambah baru dan password tidak valid
    const isSubmitDisabled = loading || !formData.nip || !formData.nama || !formData.perangkatDaerahId ||
        (formData.password.length > 0 && !isPasswordValid) ||
        (!initialData && formData.password.length === 0);

    const [pdSearch, setPdSearch] = useState("");
    const [isPdOpen, setIsPdOpen] = useState(false);
    const [bidangSearch, setBidangSearch] = useState("");
    const [isBidangOpen, setIsBidangOpen] = useState(false);

    const pdRef = useRef<HTMLDivElement>(null);
    const bidangRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pdRef.current && !pdRef.current.contains(event.target as Node)) setIsPdOpen(false);
            if (bidangRef.current && !bidangRef.current.contains(event.target as Node)) setIsBidangOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredPd = pdList.filter(pd => pd.nama.toLowerCase().includes(pdSearch.toLowerCase()));
    const filteredBidangList = bidangList.filter(b =>
        b.perangkatDaerahId.toString() === formData.perangkatDaerahId &&
        b.nama.toLowerCase().includes(bidangSearch.toLowerCase())
    );

    const selectedPdName = pdList.find(pd => pd.id.toString() === formData.perangkatDaerahId)?.nama;
    const selectedBidangName = bidangList.find(b => b.id.toString() === formData.bidangId)?.nama;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100 animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-white">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl"><User className="w-6 h-6" /></div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-900">{initialData ? 'Edit Data' : 'Tambah'} Pegawai</h3>
                            <p className="text-sm text-slate-500 font-medium">Lengkapi informasi detail personil unit kerja.</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full transition-colors"><X className="w-5 h-5" /></button>
                </div>

                <div className="p-8 space-y-6 overflow-y-auto">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-1 w-4 bg-indigo-500 rounded-full"></span>
                            <h4 className="text-xs font-bold text-slate-400 tracking-wider">IDENTITAS DASAR</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">NIP</label>
                                <div className="relative group">
                                    <IdCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input disabled={!!initialData} type="text" className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all disabled:bg-slate-50" placeholder="19xxxxxxxxxxxxxx" value={formData.nip} onChange={(e) => setFormData({...formData, nip: e.target.value})} />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Nama Lengkap</label>
                                <div className="relative group">
                                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input type="text" className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" placeholder="Nama tanpa gelar..." value={formData.nama} onChange={(e) => setFormData({...formData, nama: e.target.value})} />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-1 w-4 bg-indigo-500 rounded-full"></span>
                            <h4 className="text-xs font-bold text-slate-400 tracking-wider">JABATAN & PENEMPATAN</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Jabatan</label>
                                <div className="relative group">
                                    <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input type="text" className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" placeholder="Contoh: Analis..." value={formData.jabatan} onChange={(e) => setFormData({...formData, jabatan: e.target.value})} />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Pangkat / Golongan</label>
                                <div className="relative group">
                                    <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input type="text" className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" placeholder="Pembina (IV/a)" value={formData.pangkatGol} onChange={(e) => setFormData({...formData, pangkatGol: e.target.value})} />
                                </div>
                            </div>

                            <div className="space-y-1.5" ref={pdRef}>
                                <label className="text-sm font-bold text-slate-700">Perangkat Daerah</label>
                                <div className="relative">
                                    <button type="button" onClick={() => setIsPdOpen(!isPdOpen)} className={`w-full flex items-center justify-between px-4 py-3 border border-slate-200 rounded-2xl text-sm bg-white transition-all ${isPdOpen ? 'ring-4 ring-indigo-500/10 border-indigo-500' : ''}`}>
                                        <span className={selectedPdName ? 'text-slate-900 font-medium' : 'text-slate-400'}>{selectedPdName || "Pilih PD..."}</span>
                                        <ChevronDown className={`w-4 h-4 transition-transform ${isPdOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isPdOpen && (
                                        <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
                                            <div className="p-2 border-b bg-slate-50">
                                                <div className="relative">
                                                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                                    <input className="w-full pl-8 pr-4 py-1.5 text-xs rounded-lg outline-none" placeholder="Cari..." value={pdSearch} onChange={(e) => setPdSearch(e.target.value)} autoFocus />
                                                </div>
                                            </div>
                                            <div className="max-h-52 overflow-y-auto">
                                                {filteredPd.map(pd => (
                                                    <button key={pd.id} type="button" onClick={() => { setFormData({...formData, perangkatDaerahId: pd.id.toString(), bidangId: ""}); setIsPdOpen(false); }} className="w-full px-4 py-2.5 text-left text-xs hover:bg-indigo-50 flex items-center justify-between">
                                                        <span>{pd.nama}</span>
                                                        {formData.perangkatDaerahId === pd.id.toString() && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5" ref={bidangRef}>
                                <label className="text-sm font-bold text-slate-700">Bidang (Opsional)</label>
                                <div className="relative">
                                    <button type="button" disabled={!formData.perangkatDaerahId} onClick={() => setIsBidangOpen(!isBidangOpen)} className="w-full flex items-center justify-between px-4 py-3 border border-slate-200 rounded-2xl text-sm bg-white disabled:bg-slate-50 transition-all">
                                        <span className={selectedBidangName ? 'text-slate-900 font-medium' : 'text-slate-400'}>{selectedBidangName || "Pilih Bidang..."}</span>
                                        <ChevronDown className="w-4 h-4 text-slate-400" />
                                    </button>
                                    {isBidangOpen && (
                                        <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
                                            <div className="p-2 border-b bg-slate-50">
                                                <div className="relative">
                                                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                                    <input className="w-full pl-8 pr-4 py-1.5 text-xs rounded-lg outline-none" placeholder="Cari bidang..." value={bidangSearch} onChange={(e) => setBidangSearch(e.target.value)} autoFocus />
                                                </div>
                                            </div>
                                            <div className="max-h-52 overflow-y-auto">
                                                <button onClick={() => { setFormData({...formData, bidangId: ""}); setIsBidangOpen(false); }} className="w-full px-4 py-2.5 text-left text-xs text-slate-400 italic">Tanpa Bidang</button>
                                                {filteredBidangList.map(b => (
                                                    <button key={b.id} type="button" onClick={() => { setFormData({...formData, bidangId: b.id.toString()}); setIsBidangOpen(false); }} className="w-full px-4 py-2.5 text-left text-xs hover:bg-indigo-50 flex items-center justify-between">
                                                        <span>{b.nama}</span>
                                                        {formData.bidangId === b.id.toString() && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-1 w-4 bg-indigo-500 rounded-full"></span>
                            <h4 className="text-xs font-bold text-slate-400 tracking-wider">AKSES SISTEM</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Role Akses</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {["USER", "ADMIN", "SUPERADMIN"].map((r) => (
                                        <button key={r} type="button" onClick={() => setFormData({...formData, role: r})} className={`py-2.5 text-[10px] font-bold rounded-xl border transition-all ${formData.role === r ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300'}`}>
                                            {r}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">{initialData ? 'Ubah Password' : 'Password Default'}</label>
                                <div className="relative group">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input type="password" className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none" placeholder={initialData ? "Kosongkan jika tetap" : "******"} value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
                                </div>
                                {/* Validator UI */}
                                {formData.password.length > 0 && (
                                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 mt-2 px-1">
                                        <div className={`flex items-center gap-1.5 text-[10px] font-bold ${passwordStatus.length ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            <div className={`w-1 h-1 rounded-full ${passwordStatus.length ? 'bg-emerald-600' : 'bg-slate-300'}`} /> Min. 8 Karakter
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-[10px] font-bold ${passwordStatus.upper ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            <div className={`w-1 h-1 rounded-full ${passwordStatus.upper ? 'bg-emerald-600' : 'bg-slate-300'}`} /> Huruf Besar
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-[10px] font-bold ${passwordStatus.number ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            <div className={`w-1 h-1 rounded-full ${passwordStatus.number ? 'bg-emerald-600' : 'bg-slate-300'}`} /> Angka
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-[10px] font-bold ${passwordStatus.symbol ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            <div className={`w-1 h-1 rounded-full ${passwordStatus.symbol ? 'bg-emerald-600' : 'bg-slate-300'}`} /> Simbol/Karakter Khusus
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                    <button onClick={onClose} className="flex-1 px-4 py-3.5 text-slate-600 font-bold text-sm hover:bg-slate-200 rounded-2xl transition-all active:scale-95">Batal</button>
                    <button disabled={isSubmitDisabled} onClick={() => onSubmit(formData)} className="flex-[1.5] px-4 py-3.5 bg-indigo-600 text-white font-bold text-sm rounded-2xl hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2 shadow-xl shadow-indigo-200 transition-all">
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                        {initialData ? 'Simpan Perubahan' : 'Daftarkan Pegawai'}
                    </button>
                </div>
            </div>
        </div>
    );
}