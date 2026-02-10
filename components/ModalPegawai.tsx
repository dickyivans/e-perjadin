"use client";
import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, User, Lock, IdCard, Briefcase, GraduationCap, Search, ChevronDown, Check, Eye, EyeOff } from 'lucide-react';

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

interface PegawaiFormData {
    nip: string;
    nama: string;
    jabatan: string;
    pangkatGol: string;
    password?: string;
    role: string;
    perangkatDaerahId: string;
    bidangId: string;
}

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: PegawaiFormData) => void;
    initialData?: Pegawai | null;
    pdList: PerangkatDaerah[];
    bidangList: Bidang[];
    loading: boolean;
}

export default function ModalPegawai({ isOpen, onClose, onSubmit, initialData, pdList, bidangList, loading }: ModalProps) {
    const [formData, setFormData] = useState({
        nip: initialData?.nip || "",
        nama: initialData?.nama || "",
        jabatan: initialData?.jabatan || "",
        pangkatGol: initialData?.pangkatGol || "",
        password: "",
        role: initialData?.role || "USER",
        perangkatDaerahId: initialData?.perangkatDaerahId?.toString() || "",
        bidangId: initialData?.bidangId?.toString() || ""
    });

    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [pdSearch, setPdSearch] = useState("");
    const [isPdOpen, setIsPdOpen] = useState(false);
    const [bidangSearch] = useState("");
    const [isBidangOpen, setIsBidangOpen] = useState(false);

    const pdRef = useRef<HTMLDivElement>(null);
    const bidangRef = useRef<HTMLDivElement>(null);

    // Effect for handling clicks outside dropdowns (This is valid use of Effect)
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pdRef.current && !pdRef.current.contains(event.target as Node)) setIsPdOpen(false);
            if (bidangRef.current && !bidangRef.current.contains(event.target as Node)) setIsBidangOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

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
    const passwordsMatch = formData.password === confirmPassword;

    const isSubmitDisabled = loading ||
        !formData.nip ||
        !formData.nama ||
        !formData.jabatan ||
        !formData.pangkatGol ||
        !formData.perangkatDaerahId ||
        (formData.password.length > 0 && !isPasswordValid) ||
        (formData.password.length > 0 && !passwordsMatch) ||
        (!initialData && formData.password.length === 0);

    const handleNipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        if (/^\d*$/.test(value)) {
            setFormData({ ...formData, nip: value });
        }
    };

    const filteredPd = pdList.filter(pd => pd.nama.toLowerCase().includes(pdSearch.toLowerCase()));
    const filteredBidangList = bidangList.filter(b =>
        b.perangkatDaerahId.toString() === formData.perangkatDaerahId &&
        b.nama.toLowerCase().includes(bidangSearch.toLowerCase())
    );

    const selectedPdName = pdList.find(pd => pd.id.toString() === formData.perangkatDaerahId)?.nama;
    const selectedBidangName = bidangList.find(b => b.id.toString() === formData.bidangId)?.nama;

    if (!isOpen) return null;

    const roles = ["USER", "ADMIN_BIDANG", "ADMIN_DINAS", "SUPERADMIN"];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100 animate-in zoom-in-95 duration-200">
                {/* HEADER */}
                <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-white shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl"><User className="w-6 h-6" /></div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-900">{initialData ? 'Edit Data' : 'Tambah'} Pegawai</h3>
                            <p className="text-sm text-slate-500 font-medium">Manajemen identitas dan hak akses pegawai.</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 text-slate-400 rounded-full transition-colors"><X className="w-5 h-5" /></button>
                </div>

                <div className="p-8 space-y-8 overflow-y-auto">
                    {/* IDENTITAS DASAR */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-1 w-4 bg-indigo-500 rounded-full"></span>
                            <h4 className="text-xs font-bold text-slate-400 tracking-wider uppercase">Identitas Dasar</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">NIP</label>
                                <div className="relative">
                                    <IdCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input
                                        disabled={!!initialData}
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="Masukkan 18 digit NIP..."
                                        className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none disabled:bg-slate-50 transition-all"
                                        value={formData.nip}
                                        onChange={handleNipChange}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Nama Lengkap</label>
                                <div className="relative">
                                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Masukkan nama lengkap beserta gelar..."
                                        className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all"
                                        value={formData.nama}
                                        onChange={(e) => setFormData({...formData, nama: e.target.value})}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* JABATAN & GOLONGAN */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-1 w-4 bg-indigo-500 rounded-full"></span>
                            <h4 className="text-xs font-bold text-slate-400 tracking-wider uppercase">Jabatan & Golongan</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Jabatan</label>
                                <div className="relative">
                                    <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Contoh: Pranata Komputer Ahli Muda"
                                        className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all"
                                        value={formData.jabatan}
                                        onChange={(e) => setFormData({...formData, jabatan: e.target.value})}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Pangkat / Golongan</label>
                                <div className="relative">
                                    <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Contoh: Penata  (III/c)"
                                        className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-2xl text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all"
                                        value={formData.pangkatGol}
                                        onChange={(e) => setFormData({...formData, pangkatGol: e.target.value})}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* PENEMPATAN */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-1 w-4 bg-indigo-500 rounded-full"></span>
                            <h4 className="text-xs font-bold text-slate-400 tracking-wider uppercase">Unit Kerja</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5" ref={pdRef}>
                                <label className="text-sm font-bold text-slate-700">Perangkat Daerah</label>
                                <div className="relative">
                                    <button type="button" onClick={() => setIsPdOpen(!isPdOpen)} className="w-full flex items-center justify-between px-4 py-3 border border-slate-200 rounded-2xl text-sm bg-white hover:border-indigo-300 transition-all">
                                        <span className={selectedPdName ? 'text-slate-900 font-medium truncate pr-2' : 'text-slate-400'}>{selectedPdName || "Pilih Perangkat Daerah..."}</span>
                                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isPdOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isPdOpen && (
                                        <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                            <div className="p-2 border-b bg-slate-50"><input className="w-full px-3 py-1.5 text-xs outline-none bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500/10" placeholder="Cari PD..." value={pdSearch} onChange={(e) => setPdSearch(e.target.value)} /></div>
                                            <div className="max-h-40 overflow-y-auto p-1">
                                                {filteredPd.length > 0 ? filteredPd.map(pd => (
                                                    <button key={pd.id} type="button" onClick={() => { setFormData({...formData, perangkatDaerahId: pd.id.toString(), bidangId: ""}); setIsPdOpen(false); }} className="w-full px-3 py-2 text-left text-xs hover:bg-indigo-50 rounded-lg flex justify-between items-center group">
                                                        <span className="truncate group-hover:text-indigo-600 transition-colors">{pd.nama}</span>
                                                        {formData.perangkatDaerahId === pd.id.toString() && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                                                    </button>
                                                )) : <div className="p-3 text-[10px] text-slate-400 text-center italic">PD tidak ditemukan</div>}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5" ref={bidangRef}>
                                <label className="text-sm font-bold text-slate-700">Bidang</label>
                                <div className="relative">
                                    <button type="button" disabled={!formData.perangkatDaerahId} onClick={() => setIsBidangOpen(!isBidangOpen)} className="w-full flex items-center justify-between px-4 py-3 border border-slate-200 rounded-2xl text-sm bg-white disabled:bg-slate-50 hover:border-indigo-300 transition-all">
                                        <span className={selectedBidangName ? 'text-slate-900 font-medium truncate pr-2' : 'text-slate-400'}>{selectedBidangName || "Pilih Bidang..."}</span>
                                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isBidangOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isBidangOpen && (
                                        <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                            <div className="max-h-40 overflow-y-auto p-1">
                                                <button onClick={() => { setFormData({...formData, bidangId: ""}); setIsBidangOpen(false); }} className="w-full px-3 py-2 text-left text-xs text-slate-400 italic hover:bg-slate-50 rounded-lg">Tanpa Bidang</button>
                                                {filteredBidangList.map(b => (
                                                    <button key={b.id} type="button" onClick={() => { setFormData({...formData, bidangId: b.id.toString()}); setIsBidangOpen(false); }} className="w-full px-3 py-2 text-left text-xs hover:bg-indigo-50 rounded-lg flex justify-between items-center group">
                                                        <span className="truncate group-hover:text-indigo-600 transition-colors">{b.nama}</span>
                                                        {formData.bidangId === b.id.toString() && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* AKSES SISTEM */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-1 w-4 bg-indigo-500 rounded-full"></span>
                            <h4 className="text-xs font-bold text-slate-400 tracking-wider uppercase">Akses Sistem</h4>
                        </div>

                        {/* Role Akses - Full Width */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-bold text-slate-700">Role Akses</label>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                {roles.map((r) => (
                                    <button key={r} type="button" onClick={() => setFormData({...formData, role: r})} className={`py-2.5 text-[10px] font-black rounded-xl border transition-all ${formData.role === r ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white text-slate-500 hover:border-indigo-300 active:scale-95'}`}>
                                        {r.replace('_', ' ')}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Password Fields - Grid Layout */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">{initialData ? 'Ubah Password' : 'Password Default'}</label>
                                <div className="relative group">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 group-focus-within:text-indigo-500 transition-colors z-10" />
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        className="w-full pl-11 pr-11 py-3 border border-slate-200 rounded-2xl text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all"
                                        placeholder={initialData ? "Kosongkan jika tidak diubah" : "Set password akses..."}
                                        value={formData.password}
                                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500 transition-colors z-10"
                                    >
                                        {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-slate-700">Konfirmasi Password</label>
                                <div className="relative group">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 group-focus-within:text-indigo-500 transition-colors z-10" />
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        className={`w-full pl-11 pr-11 py-3 border rounded-2xl text-sm focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all ${
                                            confirmPassword.length > 0 && !passwordsMatch
                                                ? 'border-rose-300 focus:border-rose-500'
                                                : 'border-slate-200 focus:border-indigo-500'
                                        }`}
                                        placeholder="Ketik ulang password..."
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500 transition-colors z-10"
                                    >
                                        {showConfirmPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                                    </button>
                                </div>
                                {confirmPassword.length > 0 && !passwordsMatch && (
                                    <p className="text-[10px] text-rose-600 font-medium flex items-center gap-1 mt-1">
                                        <X className="w-3 h-3" /> Password tidak cocok
                                    </p>
                                )}
                                {confirmPassword.length > 0 && passwordsMatch && formData.password.length > 0 && (
                                    <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
                                        <Check className="w-3 h-3" /> Password cocok
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Password Requirements */}
                        {formData.password.length > 0 && (
                            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                    <div className={`text-[10px] flex items-center gap-1.5 font-medium ${passwordStatus.length ? 'text-emerald-600' : 'text-slate-400'}`}>
                                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${passwordStatus.length ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                                            <Check className="w-2.5 h-2.5" />
                                        </div>
                                        Minimal 8 Karakter
                                    </div>
                                    <div className={`text-[10px] flex items-center gap-1.5 font-medium ${passwordStatus.upper ? 'text-emerald-600' : 'text-slate-400'}`}>
                                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${passwordStatus.upper ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                                            <Check className="w-2.5 h-2.5" />
                                        </div>
                                        Huruf Besar (A-Z)
                                    </div>
                                    <div className={`text-[10px] flex items-center gap-1.5 font-medium ${passwordStatus.number ? 'text-emerald-600' : 'text-slate-400'}`}>
                                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${passwordStatus.number ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                                            <Check className="w-2.5 h-2.5" />
                                        </div>
                                        Angka (0-9)
                                    </div>
                                    <div className={`text-[10px] flex items-center gap-1.5 font-medium ${passwordStatus.symbol ? 'text-emerald-600' : 'text-slate-400'}`}>
                                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${passwordStatus.symbol ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                                            <Check className="w-2.5 h-2.5" />
                                        </div>
                                        Simbol (!@#$%...)
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* FOOTER */}
                <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3 shrink-0">
                    <button onClick={onClose} className="flex-1 px-4 py-3 text-slate-600 font-bold text-sm hover:bg-slate-200 rounded-2xl transition-all">Batal</button>
                    <button
                        disabled={isSubmitDisabled}
                        onClick={() => onSubmit(formData)}
                        className="flex-[1.5] px-4 py-3 bg-indigo-600 text-white font-bold text-sm rounded-2xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xl shadow-indigo-100 transition-all active:scale-[0.98]"
                    >
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                        {initialData ? 'Simpan Perubahan' : 'Daftarkan Pegawai'}
                    </button>
                </div>
            </div>
        </div>
    );
}