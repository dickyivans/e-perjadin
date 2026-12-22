"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPengajuan, updatePengajuan } from './actions';
import {
    Info, Users, MapPin, Calendar, Landmark,
    Search, ChevronDown, ChevronUp, Plus, Trash2
} from 'lucide-react';
import { Pegawai, PerangkatDaerah, Bidang, SubKegiatan } from './types';

// --- INTERFACES ---
interface FormProps {
    daftarPegawai: Pegawai[];
    daftarPD: PerangkatDaerah[];
    daftarBidang: Bidang[];
    daftarSubKegiatan: SubKegiatan[];
    userPdId: number | null;
    initial?: PengajuanAwal; // diisi = mode edit
}

export interface PengajuanAwal {
    id: string;
    pdId: string;
    bidangId: string;
    subKegiatanId: string;
    uraian: string;
    tglMulai: string; // yyyy-mm-dd
    tglSelesai: string;
    tujuan: string[];
    jenisPerjadin: string;
    pegawai: string[]; // sudah terurut
    pptkNip: string;
    penerimaNip: string; // penerima kuitansi total, kosong = PPTK
}

interface DropdownItem {
    id: number | string;
    nama: string;
    kodeKegiatan?: string;
}

interface SearchableSelectProps {
    label: string;
    currentLabel: string;
    type: string;
    items: DropdownItem[];
    onSelect: (id: string) => void;
    openDropdown: string | null;
    setOpenDropdown: (type: string | null) => void;
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    disabled?: boolean;
    placeholder?: string;
    isSelected: boolean;
}

// --- REUSABLE DROPDOWN COMPONENT ---
const SearchableSelect = ({
    label,
    currentLabel,
    type,
    items,
    onSelect,
    openDropdown,
    setOpenDropdown,
    searchQuery,
    setSearchQuery,
    disabled = false,
    placeholder = "Cari...",
    isSelected
}: SearchableSelectProps) => (
    <div className="space-y-1.5 flex-1 relative">
        <label className="text-sm font-semibold text-slate-700 ml-1">{label}</label>
        <div
            onClick={() => !disabled && setOpenDropdown(openDropdown === type ? null : type)}
            className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm flex items-center justify-between transition-all ${disabled ? 'bg-slate-50 border-slate-200 opacity-60' : 'border-slate-200 cursor-pointer hover:border-slate-300'
                } ${openDropdown === type ? 'ring-2 ring-indigo-500/20 border-indigo-500' : ''}`}
        >
            <span className={`truncate ${!isSelected ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                {currentLabel}
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openDropdown === type ? 'rotate-180' : ''}`} />
        </div>

        {openDropdown === type && (
            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                <div className="p-2 border-b bg-slate-50">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <input
                            type="text"
                            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                            placeholder={placeholder}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoFocus
                        />
                    </div>
                </div>
                <div className="max-h-60 overflow-y-auto">
                    {items.length > 0 ? (
                        items.map((item) => (
                            <div
                                key={item.id}
                                onClick={() => {
                                    onSelect(item.id.toString());
                                    setOpenDropdown(null);
                                    setSearchQuery("");
                                }}
                                className="px-4 py-2.5 text-xs cursor-pointer hover:bg-indigo-50 hover:text-indigo-600 border-b border-slate-50 last:border-0 transition-colors"
                            >
                                {item.kodeKegiatan ? `${item.kodeKegiatan} - ${item.nama}` : item.nama}
                            </div>
                        ))
                    ) : (
                        <div className="px-4 py-3 text-xs text-slate-400 text-center">Data tidak ditemukan</div>
                    )}
                </div>
            </div>
        )}
    </div>
);

// --- MAIN COMPONENT ---
// --- PILIH SATU PEGAWAI (PPTK / PENERIMA KUITANSI) ---
interface PegawaiPickerProps {
    judul: string;
    keterangan: string;
    placeholder: string;
    daftarPegawai: Pegawai[];
    selected: string;
    onSelect: (nip: string) => void;
}

const PegawaiPicker = ({ judul, keterangan, placeholder, daftarPegawai, selected, onSelect }: PegawaiPickerProps) => {
    const [search, setSearch] = useState("");
    const filtered = useMemo(() =>
        daftarPegawai.filter(p =>
            p.nama.toLowerCase().includes(search.toLowerCase()) ||
            p.nip.includes(search)
        ),
        [daftarPegawai, search]);

    return (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-indigo-600 font-bold">
                <Users className="w-5 h-5" />
                <span>{judul}</span>
                <span className="text-xs text-slate-400 font-normal">{keterangan}</span>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                    type="text"
                    placeholder={placeholder}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white focus:border-indigo-500 transition-all"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {selected && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between">
                    <div>
                        <p className="text-sm font-bold text-emerald-700">{daftarPegawai.find(p => p.nip === selected)?.nama}</p>
                        <p className="text-[10px] text-emerald-500 font-semibold tracking-wider uppercase">{selected}</p>
                    </div>
                    <button type="button" onClick={() => onSelect("")} className="text-xs text-rose-500 hover:text-rose-700 font-semibold">Hapus</button>
                </div>
            )}

            <div className="max-h-48 overflow-y-auto space-y-1.5">
                {filtered.map((p) => (
                    <div
                        key={p.nip}
                        onClick={() => { onSelect(p.nip); setSearch(""); }}
                        className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${selected === p.nip
                            ? 'bg-indigo-50 border-indigo-200'
                            : 'hover:bg-slate-50 border-slate-100'
                            }`}
                    >
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-700 truncate">{p.nama}</p>
                            <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">{p.nip}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default function FormPengajuan({
    daftarPegawai,
    daftarPD,
    daftarBidang,
    daftarSubKegiatan,
    userPdId,
    initial,
}: FormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    // State Multi-Tujuan (MAKSIMAL 2)
    const [listTujuan, setListTujuan] = useState<string[]>(initial?.tujuan.length ? initial.tujuan : ['']);

    // State Pilihan ID
    const [selectedPD, setSelectedPD] = useState(initial?.pdId ?? "");
    const [selectedBidang, setSelectedBidang] = useState(initial?.bidangId ?? "");
    const [selectedSubKeg, setSelectedSubKeg] = useState(initial?.subKegiatanId ?? "");
    const [selectedPPTK, setSelectedPPTK] = useState(initial?.pptkNip ?? "");
    const [selectedPenerima, setSelectedPenerima] = useState(initial?.penerimaNip ?? "");

    // Controlled employee selection (fixes checkbox-disappearing bug)
    const [selectedNips, setSelectedNips] = useState<string[]>(initial?.pegawai ?? []);
    // Filter tab: 'all' | 'selected'
    const [pegawaiFilter, setPegawaiFilter] = useState<'all' | 'selected'>(initial ? 'selected' : 'all');

    // State UI Dropdown & Search
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchPegawai, setSearchPegawai] = useState("");

    const formRef = useRef<HTMLFormElement>(null);

    // Pre-select the user's own PD on first render
    useEffect(() => {
        if (userPdId && !initial) {
            setSelectedPD(userPdId.toString());
        }
    }, [userPdId, initial]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (formRef.current && !formRef.current.contains(event.target as Node)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // --- HANDLERS MULTI TUJUAN (MAKSIMAL 2) ---
    const handleAddTujuan = () => {
        if (listTujuan.length >= 2) {
            alert("Maksimal hanya 2 lokasi!");
            return;
        }
        setListTujuan([...listTujuan, '']);
    };

    const handleRemoveTujuan = (index: number) => {
        const newTujuan = listTujuan.filter((_, i) => i !== index);
        setListTujuan(newTujuan.length ? newTujuan : ['']);
    };

    const handleChangeTujuan = (index: number, value: string) => {
        const newTujuan = [...listTujuan];
        newTujuan[index] = value;
        setListTujuan(newTujuan);
    };

    // --- LOGIKA FILTER ---
    const filteredPD = useMemo(() =>
        daftarPD.filter(pd => pd.nama.toLowerCase().includes(searchQuery.toLowerCase())),
        [daftarPD, searchQuery]);

    const filteredBidang = useMemo(() =>
        daftarBidang.filter(b =>
            b.perangkatDaerahId === parseInt(selectedPD) &&
            b.nama.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        [selectedPD, daftarBidang, searchQuery]);

    const filteredSubKeg = useMemo(() =>
        daftarSubKegiatan.filter(s =>
            s.bidangId === parseInt(selectedBidang) &&
            (s.nama.toLowerCase().includes(searchQuery.toLowerCase()) || s.kodeKegiatan.includes(searchQuery))
        ),
        [selectedBidang, daftarSubKegiatan, searchQuery]);

    const filteredPegawai = useMemo(() => {
        const bySearch = daftarPegawai.filter(p =>
            p.nama.toLowerCase().includes(searchPegawai.toLowerCase()) ||
            p.nip.includes(searchPegawai)
        );
        if (pegawaiFilter === 'selected') {
            // urutan pilihan = urutan nama di surat
            return selectedNips
                .map(nip => bySearch.find(p => p.nip === nip))
                .filter((p): p is Pegawai => !!p);
        }
        return bySearch;
    }, [daftarPegawai, searchPegawai, pegawaiFilter, selectedNips]);

    const movePegawai = (nip: string, dir: -1 | 1) => setSelectedNips(prev => {
        const i = prev.indexOf(nip), j = i + dir;
        if (i < 0 || j < 0 || j >= prev.length) return prev;
        const next = [...prev];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
    });

    const activeSubKeg = useMemo(() =>
        daftarSubKegiatan.find((s) => s.id === parseInt(selectedSubKeg)),
        [selectedSubKeg, daftarSubKegiatan]);

    const pdLabel = daftarPD.find(p => p.id.toString() === selectedPD)?.nama || "Pilih Perangkat Daerah";
    const bidangLabel = daftarBidang.find(b => b.id.toString() === selectedBidang)?.nama || "Pilih Bidang / Bagian";
    const subKegLabel = activeSubKeg ? `${activeSubKeg.kodeKegiatan} - ${activeSubKeg.nama}` : "Pilih Sub Kegiatan";
    const pptkLabel = selectedPPTK ? (daftarPegawai.find(p => p.nip === selectedPPTK)?.nama || "Pilih PPTK") : "Pilih PPTK";

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        // Validasi anggaran
        if (!selectedSubKeg) return alert("Mohon lengkapi informasi anggaran!");

        // Validasi tujuan
        const validTujuan = listTujuan.filter(t => t.trim() !== "");
        if (validTujuan.length === 0) return alert("Mohon isi minimal satu lokasi!");

        // Validasi pegawai — use controlled state instead of FormData
        if (selectedNips.length === 0) return alert("Mohon pilih minimal satu pelaksana!");

        // Validasi tanggal
        const tglMulai = formData.get("tglMulai") as string;
        const tglSelesai = formData.get("tglSelesai") as string;
        if (new Date(tglSelesai) < new Date(tglMulai)) {
            return alert("Tanggal selesai tidak boleh lebih awal dari tanggal mulai!");
        }

        setLoading(true);

        const data = {
            uraian: formData.get("uraian") as string,
            pdId: selectedPD,
            subKegiatanId: selectedSubKeg,
            tglMulai,
            tglSelesai,
            tujuan: validTujuan,
            jenisPerjadin: formData.get("jenisPerjadin") as string,
            pegawai: selectedNips,
            pptkNip: selectedPPTK || undefined,
            penerimaNip: selectedPenerima || undefined,
        };

        try {
            console.log("Submitting data:", data);
            const res = initial ? await updatePengajuan(initial.id, data) : await createPengajuan(data);

            if (res?.error) {
                console.error("Server error:", res.error);
                alert(`Error: ${res.error}`);
            } else if (res?.success) {
                router.push(initial ? `/dashboard/pengajuan/${initial.id}` : "/dashboard/pengajuan");
                router.refresh(); // Refresh to show updated data
            }
        } catch (error) {
            console.error("Submit error:", error);
            const errorMessage = error instanceof Error ? error.message : "Terjadi kesalahan sistem.";
            alert(`Terjadi kesalahan: ${errorMessage}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4 max-w-7xl mx-auto" ref={formRef}>
            <div className="lg:col-span-2 space-y-6">

                {/* SEKSI ANGGARAN */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
                    <div className="flex items-center gap-2 text-indigo-600 font-bold">
                        <Landmark className="w-5 h-5" />
                        <span>Informasi Anggaran</span>
                    </div>

                    <div className="space-y-4">
                        <SearchableSelect
                            label="Perangkat Daerah"
                            type="pd"
                            currentLabel={pdLabel}
                            items={filteredPD}
                            onSelect={(id) => { setSelectedPD(id); setSelectedBidang(""); setSelectedSubKeg(""); }}
                            openDropdown={openDropdown}
                            setOpenDropdown={setOpenDropdown}
                            searchQuery={searchQuery}
                            setSearchQuery={setSearchQuery}
                            placeholder="Cari Perangkat Daerah..."
                            isSelected={!!selectedPD}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <SearchableSelect
                                label="Bidang / Bagian"
                                type="bidang"
                                currentLabel={bidangLabel}
                                items={filteredBidang}
                                disabled={!selectedPD}
                                onSelect={(id) => { setSelectedBidang(id); setSelectedSubKeg(""); }}
                                openDropdown={openDropdown}
                                setOpenDropdown={setOpenDropdown}
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                placeholder="Cari Bidang..."
                                isSelected={!!selectedBidang}
                            />
                            <SearchableSelect
                                label="Sub Kegiatan"
                                type="subkeg"
                                currentLabel={subKegLabel}
                                items={filteredSubKeg}
                                disabled={!selectedBidang}
                                onSelect={(id) => setSelectedSubKeg(id)}
                                openDropdown={openDropdown}
                                setOpenDropdown={setOpenDropdown}
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                placeholder="Cari Kode atau Nama Sub Kegiatan..."
                                isSelected={!!selectedSubKeg}
                            />
                        </div>
                    </div>

                    {activeSubKeg && (
                        <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 flex justify-between items-center">
                            <div>
                                <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Sisa Anggaran</p>
                                <p className="text-xl font-black text-indigo-700">
                                    Rp {new Intl.NumberFormat('id-ID').format(Number(activeSubKeg.paguAnggaran) - Number(activeSubKeg.paguTerpakai))}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Total Pagu</p>
                                <p className="text-xs font-bold text-slate-600">Rp {new Intl.NumberFormat('id-ID').format(Number(activeSubKeg.paguAnggaran))}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* DETAIL KEGIATAN */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center gap-2 text-indigo-600 font-bold mb-2">
                        <Info className="w-5 h-5" />
                        <span>Detail Perjalanan</span>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-slate-700 ml-1">Uraian Tugas / Kegiatan</label>
                        <textarea
                            name="uraian"
                            defaultValue={initial?.uraian}
                            placeholder="Contoh: Koordinasi teknis pelaksanaan kegiatan..."
                            required
                            className="w-full p-4 rounded-2xl border border-slate-200 h-24 focus:ring-2 focus:ring-indigo-500 outline-none text-sm resize-none transition-all focus:border-indigo-500"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-slate-700 ml-1">Tanggal Mulai</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                                <input name="tglMulai" type="date" defaultValue={initial?.tglMulai} required className="w-full pl-11 p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm transition-all focus:border-indigo-500" />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-slate-700 ml-1">Tanggal Selesai</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                                <input name="tglSelesai" type="date" defaultValue={initial?.tglSelesai} required className="w-full pl-11 p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm transition-all focus:border-indigo-500" />
                            </div>
                        </div>
                    </div>

                    {/* SEKSI MULTI-TUJUAN (MAKSIMAL 2) */}
                    <div className="space-y-3">
                        <label className="text-sm font-semibold text-slate-700 ml-1 flex items-center justify-between">
                            <span>Lokasi Tujuan <span className="text-xs text-slate-400 font-normal">(Maks. 2)</span></span>
                            {listTujuan.length < 2 && (
                                <button
                                    type="button"
                                    onClick={handleAddTujuan}
                                    className="text-[10px] flex items-center gap-1 bg-indigo-50 text-indigo-600 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-colors"
                                >
                                    <Plus className="w-3 h-3" /> Tambah Lokasi
                                </button>
                            )}
                        </label>

                        <div className="space-y-2">
                            {listTujuan.map((tujuan, index) => (
                                <div key={index} className="flex gap-2 animate-in slide-in-from-left-2 duration-200">
                                    <div className="relative flex-1">
                                        <MapPin className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                                        <input
                                            value={tujuan}
                                            onChange={(e) => handleChangeTujuan(index, e.target.value)}
                                            placeholder={`Contoh: Kota Pontianak/Kecamatan Kapuas`}
                                            required
                                            className="w-full pl-11 p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm transition-all focus:border-indigo-500"
                                        />
                                    </div>
                                    {listTujuan.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveTujuan(index)}
                                            className="p-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-slate-700 ml-1">Jenis Perjalanan</label>
                        <div className="flex gap-3">
                            <label className="flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 has-[:checked]:bg-indigo-50 has-[:checked]:border-indigo-200 transition-all group">
                                <input type="radio" name="jenisPerjadin" value="Dalam Provinsi" defaultChecked={initial?.jenisPerjadin !== "Luar Provinsi"} className="hidden" />
                                <span className="text-sm font-medium text-slate-600 group-has-[:checked]:text-indigo-700">Dalam Provinsi</span>
                            </label>
                            <label className="flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 has-[:checked]:bg-indigo-50 has-[:checked]:border-indigo-200 transition-all group">
                                <input type="radio" name="jenisPerjadin" value="Luar Provinsi" defaultChecked={initial?.jenisPerjadin === "Luar Provinsi"} className="hidden" />
                                <span className="text-sm font-medium text-slate-600 group-has-[:checked]:text-indigo-700">Luar Provinsi</span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            {/* KOLOM KANAN: PILIH PELAKSANA & PPTK */}
            <div className="space-y-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col h-[600px]">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-indigo-600 font-bold">
                            <Users className="w-5 h-5" />
                            <span>Pilih Pelaksana</span>
                        </div>
                    </div>

                    <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Cari Nama atau NIP..."
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white focus:border-indigo-500 transition-all"
                            value={searchPegawai}
                            onChange={(e) => setSearchPegawai(e.target.value)}
                        />
                    </div>

                    {/* Filter tabs */}
                    <div className="flex gap-2 mb-3">
                        <button
                            type="button"
                            onClick={() => setPegawaiFilter('all')}
                            className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all ${pegawaiFilter === 'all'
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                        >
                            Semua
                        </button>
                        <button
                            type="button"
                            onClick={() => setPegawaiFilter('selected')}
                            className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all ${pegawaiFilter === 'selected'
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                        >
                            Dipilih {selectedNips.length > 0 && `(${selectedNips.length})`}
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 space-y-2">
                        {filteredPegawai.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-2">
                                <Users className="w-8 h-8" />
                                <p className="text-xs font-semibold">
                                    {pegawaiFilter === 'selected' ? 'Belum ada pelaksana dipilih' : 'Tidak ada data'}
                                </p>
                            </div>
                        ) : (
                            filteredPegawai.map((p) => (
                                <label key={p.nip} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 border border-slate-100 cursor-pointer transition-all group has-[:checked]:bg-indigo-50 has-[:checked]:border-indigo-200">
                                    <input
                                        type="checkbox"
                                        name="pegawai"
                                        value={p.nip}
                                        checked={selectedNips.includes(p.nip)}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedNips(prev => [...prev, p.nip]);
                                            } else {
                                                setSelectedNips(prev => prev.filter(n => n !== p.nip));
                                            }
                                        }}
                                        className="w-5 h-5 rounded-lg border-slate-300 text-indigo-600"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold text-slate-700 truncate group-hover:text-indigo-600">
                                            {pegawaiFilter === 'selected' && `${selectedNips.indexOf(p.nip) + 1}. `}{p.nama}
                                        </p>
                                        <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">{p.nip}</p>
                                    </div>
                                    {pegawaiFilter === 'selected' && (
                                        <div className="flex flex-col shrink-0">
                                            <button type="button" aria-label={`Naikkan urutan ${p.nama}`}
                                                disabled={selectedNips.indexOf(p.nip) === 0}
                                                onClick={(e) => { e.preventDefault(); movePegawai(p.nip, -1); }}
                                                className="p-0.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-white disabled:opacity-30 disabled:pointer-events-none">
                                                <ChevronUp className="w-4 h-4" />
                                            </button>
                                            <button type="button" aria-label={`Turunkan urutan ${p.nama}`}
                                                disabled={selectedNips.indexOf(p.nip) === selectedNips.length - 1}
                                                onClick={(e) => { e.preventDefault(); movePegawai(p.nip, 1); }}
                                                className="p-0.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-white disabled:opacity-30 disabled:pointer-events-none">
                                                <ChevronDown className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </label>
                            ))
                        )}
                    </div>
                </div>

                <PegawaiPicker
                    judul="Pilih PPTK"
                    keterangan="(Pejabat Pelaksana Teknis Kegiatan)"
                    placeholder="Cari Nama atau NIP PPTK..."
                    daftarPegawai={daftarPegawai}
                    selected={selectedPPTK}
                    onSelect={setSelectedPPTK}
                />

                <PegawaiPicker
                    judul="Penerima Kuitansi Total"
                    keterangan="(Kosongkan jika penerimanya PPTK)"
                    placeholder="Cari Nama atau NIP penerima..."
                    daftarPegawai={daftarPegawai}
                    selected={selectedPenerima}
                    onSelect={setSelectedPenerima}
                />

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-1 active:translate-y-0 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {loading ? "Memproses..." : initial ? "Simpan Perubahan" : "Buat Pengajuan"}
                </button>
            </div>
        </form>
    );
}