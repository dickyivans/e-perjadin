"use client";

import { tolakLebih } from "@/lib/anggaran";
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
    tahun: number;
    rekeningId: string;
    perkiraanBiaya: string; // kosong = pengajuan lama
    sudahLapor: boolean;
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
        <button
            type="button"
            onClick={() => !disabled && setOpenDropdown(openDropdown === type ? null : type)}
            className={`w-full px-4 py-2.5 bg-white border rounded-md text-sm flex items-center justify-between transition-colors ${disabled ? 'bg-slate-50 border-slate-200 opacity-60' : 'border-slate-200 cursor-pointer hover:border-slate-300'
                } ${openDropdown === type ? 'ring-2 ring-brand-500/20 border-brand-500' : ''}`}
        >
            <span className={`truncate ${!isSelected ? 'text-slate-600' : 'text-slate-700 font-medium'}`}>
                {currentLabel}
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${openDropdown === type ? 'rotate-180' : ''}`} />
        </button>

        {openDropdown === type && (
            <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                <div className="p-2 border-b bg-slate-50">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                        <input
                            type="text"
                            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-brand-500"
                            placeholder={placeholder} aria-label={placeholder}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoFocus
                        />
                    </div>
                </div>
                <div className="max-h-60 overflow-y-auto">
                    {items.length > 0 ? (
                        items.map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                onClick={() => {
                                    onSelect(item.id.toString());
                                    setOpenDropdown(null);
                                    setSearchQuery("");
                                }}
                                className="w-full text-left px-4 py-2.5 text-xs cursor-pointer hover:bg-brand-50 hover:text-brand-600 border-b border-slate-50 last:border-0 transition-colors"
                            >
                                {item.kodeKegiatan ? `${item.kodeKegiatan} - ${item.nama}` : item.nama}
                            </button>
                        ))
                    ) : (
                        <div className="px-4 py-3 text-xs text-slate-600 text-center">Data tidak ditemukan</div>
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
        <div className="bg-white p-6 rounded-lg  space-y-3">
            <div className="flex items-start gap-2 text-brand-600 font-bold">
                <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div>
                    <p>{judul}</p>
                    <p className="text-xs text-slate-600 font-normal">{keterangan}</p>
                </div>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                <input
                    type="text"
                    placeholder={placeholder} aria-label={judul}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20 focus:bg-white focus:border-brand-500 transition-colors"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {selected && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between">
                    <div>
                        <p className="text-sm font-bold text-emerald-700">{daftarPegawai.find(p => p.nip === selected)?.nama}</p>
                        <p className="text-xs text-emerald-700 font-semibold ">{selected}</p>
                    </div>
                    <button type="button" onClick={() => onSelect("")} className="text-xs text-rose-700 hover:text-rose-700 font-semibold">Hapus</button>
                </div>
            )}

            <div className="max-h-48 overflow-y-auto space-y-1.5">
                {filtered.map((p) => (
                    <button
                        type="button"
                        key={p.nip}
                        onClick={() => { onSelect(p.nip); setSearch(""); }}
                        className={`w-full text-left flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${selected === p.nip
                            ? 'bg-brand-50 border-brand-200'
                            : 'hover:bg-slate-50 border-slate-100'
                            }`}
                    >
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-700 truncate">{p.nama}</p>
                            <p className="text-xs text-slate-600 font-semibold ">{p.nip}</p>
                        </div>
                    </button>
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
    const [selectedRekening, setSelectedRekening] = useState(initial?.rekeningId ?? "");
    const [perkiraan, setPerkiraan] = useState(initial?.perkiraanBiaya ?? "");
    const [tahun, setTahun] = useState(initial?.tahun ?? new Date().getFullYear());
    const daftarTahun = [...new Set([tahun, new Date().getFullYear(), ...daftarSubKegiatan.map(s => s.tahun)])].sort();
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
            s.tahun === tahun &&
            (s.nama.toLowerCase().includes(searchQuery.toLowerCase()) || s.kodeKegiatan.includes(searchQuery))
        ),
        [selectedBidang, tahun, daftarSubKegiatan, searchQuery]);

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

    const activeRekening = activeSubKeg?.rekening.find(r => r.id.toString() === selectedRekening);
    const filteredRekening = (activeSubKeg?.rekening ?? [])
        .filter(r => `${r.kode} ${r.uraian}`.toLowerCase().includes(searchQuery.toLowerCase()))
        .map(r => ({ id: r.id, nama: r.uraian, kodeKegiatan: r.kode }));
    // Sisa mengikuti rekening yang dipilih; tanpa rincian DPA memakai pagu sub kegiatan
    const pagu = activeRekening?.pagu ?? activeSubKeg?.paguAnggaran ?? 0;
    const terpakai = activeRekening?.realisasi ?? activeSubKeg?.paguTerpakai ?? 0;
    const dipesan = activeRekening?.dipesan ?? 0;
    // Sama dengan server: rekening dan perkiraan yang sudah tersimpan tetap boleh dipakai saat edit
    const tetap = !!initial && (initial.sudahLapor || (selectedRekening === initial.rekeningId && Number(perkiraan) <= Number(initial.perkiraanBiaya)));
    const melebihi = activeRekening && !tetap ? tolakLebih(activeRekening.kode, pagu - terpakai, Number(perkiraan) || 0.01, dipesan) : null;
    const pesanAnggaran = melebihi && !Number(perkiraan) ? `Sisa rekening ${activeRekening?.kode} sudah habis. Pilih rekening lain atau minta pagunya ditambah di Rincian DPA.` : melebihi;

    const pdLabel = daftarPD.find(p => p.id.toString() === selectedPD)?.nama || "Pilih Perangkat Daerah";
    const bidangLabel = daftarBidang.find(b => b.id.toString() === selectedBidang)?.nama || "Pilih Bidang / Bagian";
    const subKegLabel = activeSubKeg ? `${activeSubKeg.kodeKegiatan} - ${activeSubKeg.nama}` : "Pilih Sub Kegiatan";
    const pptkLabel = selectedPPTK ? (daftarPegawai.find(p => p.nip === selectedPPTK)?.nama || "Pilih PPTK") : "Pilih PPTK";

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        // Validasi anggaran
        if (!selectedSubKeg) return alert("Mohon lengkapi informasi anggaran!");
        if (activeSubKeg?.rekening.length && !activeRekening) return alert("Mohon pilih rekening belanja!");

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
            rekeningId: activeRekening?.id.toString(),
            perkiraanBiaya: perkiraan,
            tglMulai,
            tglSelesai,
            tujuan: validTujuan,
            jenisPerjadin: formData.get("jenisPerjadin") as string,
            pegawai: selectedNips,
            pptkNip: selectedPPTK || undefined,
            penerimaNip: selectedPenerima || undefined,
        };

        try {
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
                <div className="bg-white p-6 rounded-lg  space-y-5">
                    <div className="flex items-center gap-2 text-brand-600 font-bold">
                        <Landmark className="w-5 h-5" />
                        <span>Informasi Anggaran</span>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label htmlFor="form-pengajuan-tahun" className="text-sm font-semibold text-slate-700 ml-1">Tahun Anggaran</label>
                            <select
                                id="form-pengajuan-tahun"
                                value={tahun}
                                onChange={(e) => { setTahun(Number(e.target.value)); setSelectedSubKeg(""); setSelectedRekening(""); }}
                                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-md text-sm font-medium text-slate-700"
                            >
                                {daftarTahun.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <SearchableSelect
                            label="Perangkat Daerah"
                            type="pd"
                            currentLabel={pdLabel}
                            items={filteredPD}
                            onSelect={(id) => { setSelectedPD(id); setSelectedBidang(""); setSelectedSubKeg(""); setSelectedRekening(""); }}
                            openDropdown={openDropdown}
                            setOpenDropdown={setOpenDropdown}
                            searchQuery={searchQuery}
                            setSearchQuery={setSearchQuery}
                            placeholder="Cari Perangkat Daerah..." aria-label="Cari Perangkat Daerah"
                            isSelected={!!selectedPD}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <SearchableSelect
                                label="Bidang / Bagian"
                                type="bidang"
                                currentLabel={bidangLabel}
                                items={filteredBidang}
                                disabled={!selectedPD}
                                onSelect={(id) => { setSelectedBidang(id); setSelectedSubKeg(""); setSelectedRekening(""); }}
                                openDropdown={openDropdown}
                                setOpenDropdown={setOpenDropdown}
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                placeholder="Cari Bidang..." aria-label="Cari Bidang"
                                isSelected={!!selectedBidang}
                            />
                            <SearchableSelect
                                label="Sub Kegiatan"
                                type="subkeg"
                                currentLabel={subKegLabel}
                                items={filteredSubKeg}
                                disabled={!selectedBidang}
                                onSelect={(id) => { setSelectedSubKeg(id); setSelectedRekening(""); }}
                                openDropdown={openDropdown}
                                setOpenDropdown={setOpenDropdown}
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                placeholder="Cari Kode atau Nama Sub Kegiatan..." aria-label="Cari Kode atau Nama Sub Kegiatan"
                                isSelected={!!selectedSubKeg}
                            />
                        </div>
                        {!!activeSubKeg?.rekening.length && (
                            <SearchableSelect
                                label="Rekening Belanja"
                                type="rekening"
                                currentLabel={activeRekening ? `${activeRekening.kode} - ${activeRekening.uraian}` : "Pilih Rekening Belanja"}
                                items={filteredRekening}
                                onSelect={setSelectedRekening}
                                openDropdown={openDropdown}
                                setOpenDropdown={setOpenDropdown}
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                placeholder="Cari kode atau uraian rekening..."
                                isSelected={!!activeRekening}
                            />
                        )}
                    </div>

                    {activeSubKeg && (
                        <div className="p-4 bg-brand-50 rounded-lg border border-brand-100 flex justify-between items-center">
                            <div>
                                <p className="text-xs font-bold text-brand-700 ">{activeRekening ? "Sisa Rekening" : "Sisa Anggaran"}</p>
                                <p className="text-xl font-bold text-brand-700">
                                    Rp {new Intl.NumberFormat('id-ID').format(pagu - terpakai)}
                                </p>
                                {dipesan > 0 && <p className="mt-1 text-xs text-slate-700">Rp {new Intl.NumberFormat('id-ID').format(dipesan)} di antaranya untuk pengajuan lain yang belum dilaporkan</p>}
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-bold text-slate-600 ">Total Pagu</p>
                                <p className="text-xs font-bold text-slate-600">Rp {new Intl.NumberFormat('id-ID').format(pagu)}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* DETAIL KEGIATAN */}
                <div className="bg-white p-6 rounded-lg  space-y-4">
                    <div className="flex items-center gap-2 text-brand-600 font-bold mb-2">
                        <Info className="w-5 h-5" />
                        <span>Detail Perjalanan</span>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="form-pengajuan-1" className="text-sm font-semibold text-slate-700 ml-1">Uraian Tugas / Kegiatan</label>
                        <textarea id="form-pengajuan-1"
                            name="uraian"
                            defaultValue={initial?.uraian}
                            placeholder="Contoh: Koordinasi teknis pelaksanaan kegiatan..."
                            required
                            className="w-full p-4 rounded-lg border border-slate-200 h-24 focus:ring-2 focus:ring-brand-500 outline-none text-sm resize-none transition-colors focus:border-brand-500"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label htmlFor="form-pengajuan-2" className="text-sm font-semibold text-slate-700 ml-1">Tanggal Mulai</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-3 w-5 h-5 text-slate-600" />
                                <input id="form-pengajuan-2" name="tglMulai" type="date" min={`${tahun}-01-01`} max={`${tahun}-12-31`} defaultValue={initial?.tglMulai} required className="w-full pl-11 p-3 rounded-md border border-slate-200 focus:ring-2 focus:ring-brand-500 outline-none text-sm transition-colors focus:border-brand-500" />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="form-pengajuan-3" className="text-sm font-semibold text-slate-700 ml-1">Tanggal Selesai</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-3 w-5 h-5 text-slate-600" />
                                <input id="form-pengajuan-3" name="tglSelesai" type="date" defaultValue={initial?.tglSelesai} required className="w-full pl-11 p-3 rounded-md border border-slate-200 focus:ring-2 focus:ring-brand-500 outline-none text-sm transition-colors focus:border-brand-500" />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="form-pengajuan-biaya" className="text-sm font-semibold text-slate-700 ml-1">Perkiraan Biaya (Rp)</label>
                        <input id="form-pengajuan-biaya" type="number" inputMode="decimal" min={1} step="0.01" value={perkiraan} onChange={(e) => setPerkiraan(e.target.value)} required={!initial || !!initial.perkiraanBiaya} aria-describedby="form-pengajuan-biaya-ket" className="w-full px-4 p-3 rounded-md border border-slate-200 focus:ring-2 focus:ring-brand-500 outline-none text-sm transition-colors focus:border-brand-500" />
                        <p id="form-pengajuan-biaya-ket" className="ml-1 text-xs text-slate-600">Total untuk semua pelaksana: transportasi, penginapan, dan uang harian.</p>
                    </div>

                    {/* SEKSI MULTI-TUJUAN (MAKSIMAL 2) */}
                    <div className="space-y-3">
                        <label htmlFor="form-pengajuan-4" className="text-sm font-semibold text-slate-700 ml-1 flex items-center justify-between">
                            <span>Lokasi Tujuan <span className="text-xs text-slate-600 font-normal">(Maks. 2)</span></span>
                            {listTujuan.length < 2 && (
                                <button
                                    type="button"
                                    onClick={handleAddTujuan}
                                    className="text-xs flex items-center gap-1 bg-brand-50 text-brand-600 px-2 py-1 rounded-lg hover:bg-brand-100 transition-colors"
                                >
                                    <Plus className="w-3 h-3" /> Tambah Lokasi
                                </button>
                            )}
                        </label>

                        <div className="space-y-2">
                            {listTujuan.map((tujuan, index) => (
                                <div key={index} className="flex gap-2 animate-in slide-in-from-left-2 duration-200">
                                    <div className="relative flex-1">
                                        <MapPin className="absolute left-3 top-3 w-5 h-5 text-slate-600" />
                                        <input id="form-pengajuan-4"
                                            value={tujuan}
                                            onChange={(e) => handleChangeTujuan(index, e.target.value)}
                                            aria-label={`Lokasi tujuan ${index + 1}`} placeholder={`Contoh: Kota Pontianak/Kecamatan Kapuas`}
                                            required
                                            className="w-full pl-11 p-3 rounded-md border border-slate-200 focus:ring-2 focus:ring-brand-500 outline-none text-sm transition-colors focus:border-brand-500"
                                        />
                                    </div>
                                    {listTujuan.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveTujuan(index)}
                                            aria-label="Hapus" className="inline-flex size-11 items-center justify-center text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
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
                            <label className="flex-1 flex items-center justify-center gap-2 p-3 rounded-md border border-slate-200 cursor-pointer hover:bg-slate-50 has-[:checked]:bg-brand-50 has-[:checked]:border-brand-200 transition-colors group">
                                <input type="radio" name="jenisPerjadin" value="Dalam Provinsi" defaultChecked={initial?.jenisPerjadin !== "Luar Provinsi"} className="hidden" />
                                <span className="text-sm font-medium text-slate-600 group-has-[:checked]:text-brand-700">Dalam Provinsi</span>
                            </label>
                            <label className="flex-1 flex items-center justify-center gap-2 p-3 rounded-md border border-slate-200 cursor-pointer hover:bg-slate-50 has-[:checked]:bg-brand-50 has-[:checked]:border-brand-200 transition-colors group">
                                <input type="radio" name="jenisPerjadin" value="Luar Provinsi" defaultChecked={initial?.jenisPerjadin === "Luar Provinsi"} className="hidden" />
                                <span className="text-sm font-medium text-slate-600 group-has-[:checked]:text-brand-700">Luar Provinsi</span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            {/* KOLOM KANAN: PILIH PELAKSANA & PPTK */}
            <div className="space-y-6">
                <div className="bg-white p-6 rounded-lg  flex flex-col h-[600px]">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-brand-600 font-bold">
                            <Users className="w-5 h-5" />
                            <span>Pilih Pelaksana</span>
                        </div>
                    </div>

                    <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                        <input
                            type="text"
                            placeholder="Cari Nama atau NIP..." aria-label="Cari Nama atau NIP"
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-brand-500/20 focus:bg-white focus:border-brand-500 transition-colors"
                            value={searchPegawai}
                            onChange={(e) => setSearchPegawai(e.target.value)}
                        />
                    </div>

                    {/* Filter tabs */}
                    <div className="flex gap-2 mb-3">
                        <button
                            type="button"
                            onClick={() => setPegawaiFilter('all')}
                            className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors ${pegawaiFilter === 'all'
                                ? 'bg-brand-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                        >
                            Semua
                        </button>
                        <button
                            type="button"
                            onClick={() => setPegawaiFilter('selected')}
                            className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors ${pegawaiFilter === 'selected'
                                ? 'bg-brand-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                        >
                            Dipilih {selectedNips.length > 0 && `(${selectedNips.length})`}
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 space-y-2">
                        {filteredPegawai.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-2">
                                <Users className="w-8 h-8" />
                                <p className="text-xs font-semibold">
                                    {pegawaiFilter === 'selected' ? 'Belum ada pelaksana dipilih' : 'Tidak ada data'}
                                </p>
                            </div>
                        ) : (
                            filteredPegawai.map((p) => (
                                <label key={p.nip} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 border border-slate-100 cursor-pointer transition-colors group has-[:checked]:bg-brand-50 has-[:checked]:border-brand-200">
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
                                        className="w-5 h-5 rounded-lg border-slate-300 text-brand-600"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold text-slate-700 truncate group-hover:text-brand-600">
                                            {pegawaiFilter === 'selected' && `${selectedNips.indexOf(p.nip) + 1}. `}{p.nama}
                                        </p>
                                        <p className="text-xs text-slate-600 font-semibold ">{p.nip}</p>
                                    </div>
                                    {pegawaiFilter === 'selected' && (
                                        <div className="flex flex-col shrink-0">
                                            <button type="button" aria-label={`Naikkan urutan ${p.nama}`}
                                                disabled={selectedNips.indexOf(p.nip) === 0}
                                                onClick={(e) => { e.preventDefault(); movePegawai(p.nip, -1); }}
                                                className="p-0.5 rounded-md text-slate-600 hover:text-brand-600 hover:bg-white disabled:opacity-50 disabled:pointer-events-none">
                                                <ChevronUp className="w-4 h-4" />
                                            </button>
                                            <button type="button" aria-label={`Turunkan urutan ${p.nama}`}
                                                disabled={selectedNips.indexOf(p.nip) === selectedNips.length - 1}
                                                onClick={(e) => { e.preventDefault(); movePegawai(p.nip, 1); }}
                                                className="p-0.5 rounded-md text-slate-600 hover:text-brand-600 hover:bg-white disabled:opacity-50 disabled:pointer-events-none">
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

                {pesanAnggaran && <p role="alert" className="rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{pesanAnggaran}</p>}
                <button
                    type="submit"
                    disabled={loading || !!pesanAnggaran}
                    className="w-full py-4 bg-brand-600 text-white rounded-lg font-bold hover:bg-brand-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {loading ? "Memproses..." : initial ? "Simpan Perubahan" : "Buat Pengajuan"}
                </button>
            </div>
        </form>
    );
}