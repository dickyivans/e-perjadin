"use client";

import React, { useState, useTransition } from 'react';
import {
    FileText,
    Car,
    Hotel,
    PlusCircle,
    CheckCircle2,
    ChevronRight,
    ChevronLeft,
    Upload,
    X,
    Loader2,
    Trash2,
    User
} from 'lucide-react';
import { submitReporting, updateReporting } from "../baru/actions";
import { hitungOpsi30, tarifDefaultPenginapan, TARIF_PENGINAPAN_PER_MALAM, TARIF_PENGINAPAN_KECAMATAN, PERSEN_TANPA_HOTEL } from "@/lib/penginapan";
import { tolakLebih } from "@/lib/anggaran";
import { showToast } from "@/lib/swal";
import Swal from 'sweetalert2';
import type { PengajuanDetailData, PegawaiBasic } from "./types";

interface ReportingButtonsProps {
    id: string;
    pegawai: PegawaiBasic[];
    data: PengajuanDetailData;
    mode?: 'edit'; // edit laporan yang sudah dikirim
    rekening: { kode: string; sisa: number } | null; // sisa tanpa pengajuan ini
}

interface TravelItem {
    jenis: string;
    namaTravel: string;
    dari: string;
    tujuan: string;
    harga: number;
    file?: File;
    existingUrl?: string; // file lama, dipakai jika tidak diganti
}

interface HotelItem {
    namaHotel: string;
    kota: string;
    jumlahMalam: number;
    hargaPerMalam: number;
    checkIn: string;
    checkOut: string;
    file?: File;
    existingUrl?: string;
}

interface BiayaTambahanItem {
    jumlah: number;
    keterangan: string;
}

interface PegawaiData {
    pegawaiNip: string;
    nama: string;
    isTanpaHotel: boolean;
    tarifTanpaHotel: number; // tarif dasar per malam untuk opsi 30%
    biayaTambahanList: BiayaTambahanItem[];
    kendaraan: TravelItem[];
    penginapan: HotelItem[];
}

const TANPA_HOTEL = "Tanpa Hotel";

const pegawaiKosong = (p: PegawaiBasic, tarifTanpaHotel: number): PegawaiData => ({
    pegawaiNip: p.nip,
    nama: p.nama,
    isTanpaHotel: false,
    tarifTanpaHotel,
    biayaTambahanList: [{ jumlah: 0, keterangan: '' }],
    kendaraan: [{ jenis: '', namaTravel: '', dari: '', tujuan: '', harga: 0 }],
    penginapan: [{ namaHotel: '', kota: '', jumlahMalam: 0, hargaPerMalam: 0, checkIn: '', checkOut: '' }]
});

// Isi form dari laporan yang sudah tersimpan (mode edit)
const pegawaiDariLaporan = (p: PegawaiBasic, data: PengajuanDetailData): PegawaiData => {
    const kosong = pegawaiKosong(p, tarifDefaultPenginapan(data.tujuan.map(t => t.namaKota)));
    const kendaraan = data.kendaraan.filter(k => k.pegawaiNip === p.nip);
    const penginapan = data.penginapan.filter(h => h.pegawaiNip === p.nip);
    const hotel = penginapan.filter(h => h.namaHotel !== TANPA_HOTEL);
    const biaya = data.biayaPegawai.filter(b => b.pegawaiNip === p.nip);
    return {
        ...kosong,
        isTanpaHotel: penginapan.some(h => h.namaHotel === TANPA_HOTEL),
        tarifTanpaHotel: Number(penginapan.find(h => h.namaHotel === TANPA_HOTEL)?.hargaPerMalam) || kosong.tarifTanpaHotel,
        biayaTambahanList: biaya.length
            ? biaya.map(b => ({ jumlah: Number(b.jumlah) || 0, keterangan: b.keterangan ?? '' }))
            : kosong.biayaTambahanList,
        kendaraan: kendaraan.length
            ? kendaraan.map(k => ({
                jenis: k.jenis, namaTravel: k.namaTravel ?? '', dari: k.dari, tujuan: k.tujuan,
                harga: Number(k.harga) || 0, existingUrl: k.tiketUrl || undefined,
            }))
            : kosong.kendaraan,
        penginapan: hotel.length
            ? hotel.map(h => ({
                namaHotel: h.namaHotel, kota: h.kota, jumlahMalam: h.jumlahMalam,
                hargaPerMalam: Number(h.hargaPerMalam) || 0,
                checkIn: String(h.checkIn).slice(0, 10), checkOut: String(h.checkOut).slice(0, 10),
                existingUrl: h.bookingUrl || undefined,
            }))
            : kosong.penginapan,
    };
};

export const ReportingButtons = ({ id, pegawai, data, mode, rekening }: ReportingButtonsProps) => {
    const isEdit = mode === 'edit';
    const buatDataAwal = () => pegawai.map(p => isEdit ? pegawaiDariLaporan(p, data) : pegawaiKosong(p, tarifDefaultPenginapan(data.tujuan.map(t => t.namaKota))));
    const [isOpen, setIsOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [isPending, startTransition] = useTransition();
    const [currentPegawaiIndex, setCurrentPegawaiIndex] = useState(0);

    // State untuk semua data form
    const [fileLpd, setFileLpd] = useState<File | null>(null);

    // State untuk data per pegawai
    const [pegawaiDataList, setPegawaiDataList] = useState<PegawaiData[]>(buatDataAwal);

    const steps = [
        { id: 1, name: 'Laporan', icon: FileText },
        { id: 2, name: 'Kendaraan', icon: Car },
        { id: 3, name: 'Hotel', icon: Hotel },
        { id: 4, name: 'Biaya Tambahan', icon: PlusCircle },
        { id: 5, name: 'Finalisasi', icon: CheckCircle2 },
    ];

    const currentPegawai = pegawaiDataList[currentPegawaiIndex];

    const total = pegawaiDataList.reduce((sum, p) => sum + calculateTotal(p, data.jumlahHari), 0);
    // Sama dengan server: koreksi yang tidak menaikkan biaya selalu boleh
    const melebihi = rekening && !(isEdit && total <= Number(data.totalBiayaRiil ?? 0)) ? tolakLebih(rekening.kode, rekening.sisa, total) : null;

    const nextStep = () => {
        if (step === 4 && currentPegawaiIndex < pegawai.length - 1) {
            // Jika step 4 dan masih ada pegawai lain, kembali ke step 2 untuk pegawai berikutnya
            setCurrentPegawaiIndex(prev => prev + 1);
            setStep(2);
        } else {
            setStep((prev) => Math.min(prev + 1, 5));
        }
    };

    const prevStep = () => {
        if (step === 2 && currentPegawaiIndex > 0) {
            // Jika step 2 dan ada pegawai sebelumnya, kembali ke step 4 pegawai sebelumnya
            setCurrentPegawaiIndex(prev => prev - 1);
            setStep(4);
        } else {
            setStep((prev) => Math.max(prev - 1, 1));
        }
    };

    // Fungsi untuk update data pegawai tertentu
    const updatePegawaiData = (index: number, field: keyof PegawaiData, value: PegawaiData[keyof PegawaiData]) => {
        const newData = [...pegawaiDataList];
        newData[index] = { ...newData[index], [field]: value };
        setPegawaiDataList(newData);
    };

    // Fungsi upload file
    const uploadFile = async (file: File): Promise<string> => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal upload file");
        return data.url;
    };

    // Fungsi submit
    const handleSubmit = async () => {
        startTransition(async () => {
            try {
                Swal.fire({
                    title: 'Memproses Data...',
                    html: '<p class="text-xs font-bold text-slate-600">Sedang mengunggah berkas...</p>',
                    didOpen: () => Swal.showLoading(),
                    allowOutsideClick: false
                });

                // File laporan opsional; di mode edit, kosong = pakai yang lama
                const urlLpd = fileLpd ? await uploadFile(fileLpd) : undefined;

                // Proses data untuk setiap pegawai
                const dataPegawai = await Promise.all(
                    pegawaiDataList.map(async (pegawaiData) => {
                        // Upload file kendaraan
                        const kendaraanFinal = await Promise.all(
                            pegawaiData.kendaraan.map(async (k) => {
                                let tiketUrl: string | undefined = k.existingUrl;
                                if (k.file) {
                                    tiketUrl = await uploadFile(k.file);
                                }
                                return {
                                    jenis: k.jenis,
                                    namaTravel: k.namaTravel || '',
                                    dari: k.dari,
                                    tujuan: k.tujuan,
                                    harga: Number(k.harga) || 0,
                                    tiketUrl
                                };
                            })
                        );

                        // Upload file penginapan (hotel tetap dikirim walau opsi 30% aktif untuk malam sisanya)
                        const penginapanFinal = await Promise.all(
                            pegawaiData.penginapan.map(async (h) => {
                                let bookingUrl: string | undefined = h.existingUrl;
                                if (h.file) {
                                    bookingUrl = await uploadFile(h.file);
                                }
                                return {
                                    namaHotel: h.namaHotel,
                                    kota: h.kota,
                                    checkIn: h.checkIn,
                                    checkOut: h.checkOut,
                                    jumlahMalam: Number(h.jumlahMalam) || 0,
                                    hargaPerMalam: Number(h.hargaPerMalam) || 0,
                                    bookingUrl
                                };
                            })
                        );

                        // Format data biaya tambahan untuk dikirim ke server
                        // Kita kirim array biaya tambahan, nanti di server loop
                        const biayaTambahanFinal = pegawaiData.biayaTambahanList
                            .filter(b => b.jumlah > 0) // Filter yang kosong
                            .map(b => ({
                                jumlah: b.jumlah,
                                keterangan: b.keterangan || 'Biaya Tambahan'
                            }));

                        // Jika kosong, kirim array kosong atau sesuaikan dengan kebutuhan server
                        // Di server (actions.ts), logic lama menerima satu 'biayaTambahan' dan 'keteranganTambahan'
                        // Kita perlu update actions.ts juga agar menerima array.
                        // Untuk sementara, kita pass object baru yang sesuai dengan perubahan di actions.ts nanti.

                        return {
                            pegawaiNip: pegawaiData.pegawaiNip,
                            isTanpaHotel: pegawaiData.isTanpaHotel,
                            tarifTanpaHotel: pegawaiData.tarifTanpaHotel,
                            biayaTambahanList: biayaTambahanFinal, // Kirim list
                            kendaraan: kendaraanFinal,
                            penginapan: penginapanFinal
                        };
                    })
                );

                const res = isEdit
                    ? await updateReporting(id, { urlLaporan: urlLpd, dataPegawai: dataPegawai as any })
                    : await submitReporting(id, {
                    urlLaporan: urlLpd,
                    dataPegawai: dataPegawai as any // Type assertion sementara sampai actions.ts diupdate
                });

                Swal.close();
                if (res?.error) {
                    showToast('error', res.error);
                } else {
                    showToast('success', "Laporan Berhasil Disimpan!");
                    setIsOpen(false);
                    // Reset form
                    setStep(1);
                    setCurrentPegawaiIndex(0);
                    setFileLpd(null);
                    setPegawaiDataList(buatDataAwal());
                }

            } catch (error: unknown) {
                Swal.close();
                const errorMessage = error instanceof Error ? error.message : "Gagal memproses laporan";
                showToast('error', errorMessage);
            }
        });
    };

    return (
        <>
            <button
                onClick={() => {
                    // selalu mulai dari data terbaru
                    setPegawaiDataList(buatDataAwal());
                    setStep(1);
                    setCurrentPegawaiIndex(0);
                    setFileLpd(null);
                    setIsOpen(true);
                }}
                disabled={isPending}
                className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${isEdit ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50" : "bg-brand-600 text-white hover:bg-brand-700"}`}
            >
                {isPending ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                {isEdit ? 'Edit laporan' : 'Lengkapi laporan'}
            </button>

            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-4xl rounded-lg shadow-lg overflow-hidden flex flex-col max-h-[90vh]">

                        {/* HEADER & STEPS INDICATOR */}
                        <div className="px-8 pt-8 pb-6 border-b border-slate-100 bg-slate-50/50">
                            <div className="flex justify-between items-center mb-8">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-800">Pelaporan Kegiatan</h2>
                                    <p className="text-xs text-slate-600 font-medium">Lengkapi rincian biaya riil perjalanan dinas</p>
                                    {step >= 2 && step <= 4 && (
                                        <div className="mt-2 flex items-center gap-2 text-brand-600">
                                            <User size={14} />
                                            <span className="text-xs font-bold">
                                                {currentPegawai.nama} ({currentPegawaiIndex + 1}/{pegawai.length})
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    aria-label="Tutup" className="inline-flex size-11 items-center justify-center hover:bg-slate-200 rounded-full transition-colors"
                                >
                                    <X size={20} className="text-slate-600" />
                                </button>
                            </div>

                            {/* Step Progress Bar */}
                            <div className="relative flex justify-between items-center">
                                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
                                <div
                                    className="absolute top-1/2 left-0 h-0.5 bg-brand-500 -translate-y-1/2 z-0 transition-colors duration-200"
                                    style={{ width: `${((step - 1) / (steps.length - 1)) * 100}%` }}
                                />

                                {steps.map((s) => {
                                    const Icon = s.icon;
                                    const isActive = step >= s.id;
                                    const isCurrent = step === s.id;

                                    return (
                                        <div key={s.id} className="relative z-10 flex flex-col items-center gap-2">
                                            <div className={`w-10 h-10 rounded-md flex items-center justify-center transition-colors duration-300 ${isCurrent ? 'bg-brand-600 text-white ring-4 ring-brand-100' :
                                                    isActive ? 'bg-brand-500 text-white' : 'bg-white text-slate-600 border border-slate-200'
                                                }`}>
                                                <Icon size={18} />
                                            </div>
                                            <span className={`text-xs font-bold ${isActive ? 'text-brand-600' : 'text-slate-600'}`}>
                                                {s.name}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* CONTENT AREA */}
                        <div className="flex-1 overflow-y-auto p-8 bg-white">
                            <div className="max-w-2xl mx-auto">
                                {step === 1 && <StepUploadLaporan fileLpd={fileLpd} setFileLpd={setFileLpd} isEdit={isEdit} />}
                                {step === 2 && (
                                    <StepKendaraan
                                        items={currentPegawai.kendaraan}
                                        setItems={(items) => updatePegawaiData(currentPegawaiIndex, 'kendaraan', items)}
                                        pegawaiNama={currentPegawai.nama}
                                    />
                                )}
                                {step === 3 && (
                                    <StepHotel
                                        items={currentPegawai.penginapan}
                                        setItems={(items) => updatePegawaiData(currentPegawaiIndex, 'penginapan', items)}
                                        isTanpaHotel={currentPegawai.isTanpaHotel}
                                        setIsTanpaHotel={(val) => updatePegawaiData(currentPegawaiIndex, 'isTanpaHotel', val)}
                                        tarif={currentPegawai.tarifTanpaHotel}
                                        setTarif={(val) => updatePegawaiData(currentPegawaiIndex, 'tarifTanpaHotel', val)}
                                        pegawaiNama={currentPegawai.nama}
                                        jumlahHari={data.jumlahHari}
                                    />
                                )}
                                {step === 4 && (
                                    <StepBiayaTambahan
                                        items={currentPegawai.biayaTambahanList}
                                        setItems={(items) => updatePegawaiData(currentPegawaiIndex, 'biayaTambahanList', items)}
                                        pegawaiNama={currentPegawai.nama}
                                    />
                                )}
                                {step === 5 && <StepFinalisasi pegawaiList={pegawaiDataList} jumlahHari={data.jumlahHari} />}
                                {step === 5 && melebihi && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{melebihi}</p>}
                            </div>
                        </div>

                        {/* FOOTER NAVIGATION */}
                        <div className="px-8 py-6 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
                            <button
                                onClick={prevStep}
                                disabled={step === 1}
                                className={`flex items-center gap-2 px-6 py-2 rounded-lg font-bold text-sm transition-colors ${step === 1 ? 'opacity-0 pointer-events-none' : 'text-slate-600 hover:bg-slate-200'
                                    }`}
                            >
                                <ChevronLeft size={18} /> Sebelumnya
                            </button>

                            <div className="flex gap-3">
                                {step < 5 ? (
                                    <button
                                        onClick={nextStep}
                                        className="flex items-center gap-2 px-8 py-2 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 transition-colors shadow-lg"
                                    >
                                        {step === 4 && currentPegawaiIndex < pegawai.length - 1 ? (
                                            <>Pegawai Selanjutnya <ChevronRight size={18} /></>
                                        ) : (
                                            <>Lanjut <ChevronRight size={18} /></>
                                        )}
                                    </button>
                                ) : (
                                    <button
                                        className="flex items-center gap-2 px-8 py-2 bg-brand-600 text-white rounded-lg font-bold text-sm hover:bg-brand-700 transition-colors disabled:opacity-50"
                                        onClick={handleSubmit}
                                        disabled={isPending || !!melebihi}
                                    >
                                        {isPending ? <Loader2 size={18} className="animate-spin" /> : <>Simpan & Selesai <CheckCircle2 size={18} /></>}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

// --- SUB-COMPONENTS UNTUK TIAP STEP ---

const StepUploadLaporan = ({ fileLpd, setFileLpd, isEdit }: { fileLpd: File | null, setFileLpd: (f: File | null) => void, isEdit?: boolean }) => (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
        <div className="p-8 border-4 border-dashed border-slate-100 rounded-lg text-center group hover:border-brand-100 transition-colors">
            <div className="w-16 h-16 bg-brand-50 rounded-lg flex items-center justify-center text-brand-500 mx-auto mb-4 transition-transform">
                <Upload size={32} />
            </div>
            <h4 className="font-bold text-slate-800 mb-1">Berkas laporan (opsional)</h4>
            <p className="text-sm text-slate-600 mb-6">
                Format PDF, maksimal 5MB. {isEdit ? 'Kosongkan untuk tetap memakai berkas lama.' : 'Boleh dilewati dan diunggah nanti lewat Edit laporan.'}
            </p>
            {fileLpd && <p className="text-xs text-emerald-700 font-bold mb-4">✓ {fileLpd.name}</p>}
            <input
                type="file"
                className="hidden"
                id="file-laporan"
                accept=".pdf"
                onChange={(e) => setFileLpd(e.target.files?.[0] || null)}
            />
            <label htmlFor="file-laporan" className="px-6 py-2 bg-white border border-slate-200 rounded-md text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-50 transition-colors inline-block">
                Pilih File
            </label>
        </div>
    </div>
);

const StepKendaraan = ({ items, setItems, pegawaiNama }: {
    items: TravelItem[],
    setItems: (items: TravelItem[]) => void,
    pegawaiNama: string
}) => {
    const addItem = () => {
        setItems([...items, { jenis: '', namaTravel: '', dari: '', tujuan: '', harga: 0 }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const updateItem = (index: number, field: keyof TravelItem, value: TravelItem[keyof TravelItem]) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        setItems(newItems);
    };

    return (
        <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h4 className="font-bold text-slate-800">Rincian Tiket / Bahan Bakar</h4>
                    <p className="text-xs text-slate-600 mt-1">Untuk: <span className="font-bold text-brand-600">{pegawaiNama}</span></p>
                </div>
                <button
                    onClick={addItem}
                    className="text-xs font-bold text-brand-600 bg-brand-50 px-4 py-1 rounded-lg hover:bg-brand-600 hover:text-white transition-colors"
                >
                    + Tambah Tiket
                </button>
            </div>
            {items.map((item, index) => (
                <div key={index} className="p-5 bg-slate-50 rounded-lg border border-slate-100 relative group">
                    {items.length > 1 && (
                        <button
                            onClick={() => removeItem(index)}
                            aria-label="Hapus baris" className="absolute -right-2 -top-2 size-11 flex items-center justify-center bg-red-500 text-white rounded-full shadow-lg hover:scale-110 transition-colors z-10"
                        >
                            <Trash2 size={14} />
                        </button>
                    )}
                    <div className="grid grid-cols-12 gap-3 mb-3">
                        <div className="col-span-3 space-y-1">
                            <label htmlFor={`reporting-buttons-1-${index}`} className="text-xs font-bold text-slate-600 ml-1">Jenis</label>
                            <input id={`reporting-buttons-1-${index}`}
                                placeholder="Pesawat/Travel"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500 outline-none font-bold"
                                value={item.jenis}
                                onChange={(e) => updateItem(index, 'jenis', e.target.value)}
                            />
                        </div>
                        <div className="col-span-3 space-y-1">
                            <label htmlFor={`reporting-buttons-2-${index}`} className="text-xs font-bold text-slate-600 ml-1">Nama</label>
                            <input id={`reporting-buttons-2-${index}`}
                                placeholder="Audy Travel/Lion Air"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500 outline-none font-bold"
                                value={item.namaTravel}
                                onChange={(e) => updateItem(index, 'namaTravel', e.target.value)}
                            />
                        </div>
                        <div className="col-span-3 space-y-1">
                            <label htmlFor={`reporting-buttons-3-${index}`} className="text-xs font-bold text-slate-600 ml-1">Dari</label>
                            <input id={`reporting-buttons-3-${index}`}
                                placeholder="Pontianak"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500 outline-none font-bold"
                                value={item.dari}
                                onChange={(e) => updateItem(index, 'dari', e.target.value)}
                            />
                        </div>
                        <div className="col-span-3 space-y-1">
                            <label htmlFor={`reporting-buttons-4-${index}`} className="text-xs font-bold text-slate-600 ml-1">Tujuan</label>
                            <input id={`reporting-buttons-4-${index}`}
                                placeholder="Sanggau"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500 outline-none font-bold"
                                value={item.tujuan}
                                onChange={(e) => updateItem(index, 'tujuan', e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor={`reporting-buttons-5-${index}`} className="text-xs font-bold text-slate-600 ml-1">Harga (Rp)</label>
                            <input id={`reporting-buttons-5-${index}`}
                                type="number"
                                placeholder="0"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500 outline-none font-bold"
                                value={item.harga || ''}
                                onChange={(e) => updateItem(index, 'harga', Number(e.target.value))}
                            />
                        </div>
                        <div className="space-y-1">
                            <label htmlFor={`reporting-buttons-6-${index}`} className="text-xs font-bold text-brand-700 ml-1">Upload File Tiket</label>
                            <input id={`reporting-buttons-6-${index}`}
                                type="file"
                                className="block w-full text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-brand-50 file:text-brand-600 border border-slate-100 rounded-md p-1"
                                onChange={(e) => updateItem(index, 'file', e.target.files?.[0])}
                            />
                            {item.file && <p className="text-xs text-emerald-700 font-bold mt-1">✓ {item.file.name}</p>}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const malamHotel = (items: HotelItem[]) => items.reduce((s, h) => s + (Number(h.jumlahMalam) || 0), 0);

const StepHotel = ({ items, setItems, isTanpaHotel, setIsTanpaHotel, tarif, setTarif, pegawaiNama, jumlahHari }: {
    items: HotelItem[],
    setItems: (items: HotelItem[]) => void,
    isTanpaHotel: boolean,
    setIsTanpaHotel: (v: boolean) => void,
    tarif: number,
    setTarif: (v: number) => void,
    pegawaiNama: string,
    jumlahHari: number
}) => {
    const opsi30 = hitungOpsi30(jumlahHari, malamHotel(items), tarif);

    const addItem = () => {
        setItems([...items, { namaHotel: '', kota: '', jumlahMalam: 0, hargaPerMalam: 0, checkIn: '', checkOut: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const updateItem = (index: number, field: keyof HotelItem, value: HotelItem[keyof HotelItem]) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        setItems(newItems);
    };

    return (
        <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h4 className="font-bold text-slate-800">Rincian Biaya Penginapan</h4>
                    <p className="text-xs text-slate-600 mt-1">Untuk: <span className="font-bold text-brand-600">{pegawaiNama}</span></p>
                </div>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={isTanpaHotel}
                            onChange={(e) => setIsTanpaHotel(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-brand-600"
                        />
                        <span className="text-xs font-bold text-slate-600 ">Opsi 30% malam tanpa hotel</span>
                    </label>
                    <button
                        onClick={addItem}
                        className="text-xs font-bold text-brand-600 bg-brand-50 px-4 py-1 rounded-lg hover:bg-brand-600 hover:text-white transition-colors disabled:opacity-50"
                    >
                        + Tambah Hotel
                    </button>
                </div>
            </div>

            {isTanpaHotel && (
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 text-center mb-4">
                    <p className="text-sm text-amber-800 font-bold">Opsi 30% untuk malam tanpa hotel</p>
                    <p className="text-xs text-amber-800 mt-1">
                        {opsi30.totalMalam} malam perjalanan − {opsi30.totalMalam - opsi30.malam} malam hotel = {opsi30.malam} malam × Rp {tarif.toLocaleString('id-ID')} × {PERSEN_TANPA_HOTEL}% = Rp {opsi30.total.toLocaleString('id-ID')}
                    </p>
                    <div className="flex items-center justify-center gap-2 mt-3">
                        <label htmlFor="tarif-tanpa-hotel" className="text-xs font-bold text-amber-700 ">Tarif per malam</label>
                        <input
                            id="tarif-tanpa-hotel"
                            type="number"
                            min={0}
                            value={tarif || ''}
                            onChange={(e) => setTarif(Number(e.target.value))}
                            className="w-32 px-3 py-1.5 rounded-lg border border-amber-200 bg-white text-sm font-bold text-amber-900 outline-none focus:ring-2 focus:ring-amber-300"
                        />
                        {[TARIF_PENGINAPAN_KECAMATAN, TARIF_PENGINAPAN_PER_MALAM].map(t => (
                            <button key={t} type="button" onClick={() => setTarif(t)}
                                className={`text-xs font-bold px-2 py-1 rounded-lg ${tarif === t ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'}`}>
                                {t === TARIF_PENGINAPAN_KECAMATAN ? 'Kecamatan' : 'Pontianak'} {(t / 1000).toLocaleString('id-ID')}rb
                            </button>
                        ))}
                    </div>
                    <p className="text-xs text-amber-800 mt-2">Kosongkan data hotel jika semua malam tanpa hotel.</p>
                </div>
            )}
                <div>
                    {items.map((item, index) => (
                        <div key={index} className="p-5 bg-slate-50 rounded-lg border border-slate-100 space-y-4 mb-4 relative group">
                            {items.length > 1 && (
                                <button
                                    onClick={() => removeItem(index)}
                                    aria-label="Hapus baris" className="absolute -right-2 -top-2 size-11 flex items-center justify-center bg-red-500 text-white rounded-full shadow-lg hover:scale-110 transition-colors z-10"
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label htmlFor={`reporting-buttons-7-${index}`} className="text-xs font-bold text-slate-600 ml-1">Nama Hotel</label>
                                    <input id={`reporting-buttons-7-${index}`}
                                        placeholder="Nama Hotel"
                                        className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500 outline-none font-bold"
                                        value={item.namaHotel}
                                        onChange={(e) => updateItem(index, 'namaHotel', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label htmlFor={`reporting-buttons-8-${index}`} className="text-xs font-bold text-slate-600 ml-1">Kota</label>
                                    <input id={`reporting-buttons-8-${index}`}
                                        placeholder="Kota"
                                        className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-brand-500 outline-none font-bold"
                                        value={item.kota}
                                        onChange={(e) => updateItem(index, 'kota', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-4 gap-4">
                                <input
                                    type="number"
                                    placeholder="Malam"
                                    className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md font-bold"
                                    value={item.jumlahMalam || ''}
                                    onChange={(e) => updateItem(index, 'jumlahMalam', Number(e.target.value))}
                                />
                                <input
                                    type="number"
                                    placeholder="Harga/Malam"
                                    className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md font-bold"
                                    value={item.hargaPerMalam || ''}
                                    onChange={(e) => updateItem(index, 'hargaPerMalam', Number(e.target.value))}
                                />
                                <input
                                    type="date"
                                    className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md font-bold"
                                    value={item.checkIn}
                                    onChange={(e) => updateItem(index, 'checkIn', e.target.value)}
                                />
                                <input
                                    type="date"
                                    className="w-full text-xs p-3 bg-white border border-slate-200 rounded-md font-bold"
                                    value={item.checkOut}
                                    onChange={(e) => updateItem(index, 'checkOut', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1">
                                <label htmlFor={`reporting-buttons-9-${index}`} className="text-xs font-bold text-brand-700 ml-1">Upload Bukti Bill</label>
                                <input id={`reporting-buttons-9-${index}`}
                                    type="file"
                                    className="block w-full text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-brand-50 file:text-brand-600 border border-slate-100 rounded-md p-1"
                                    onChange={(e) => updateItem(index, 'file', e.target.files?.[0])}
                                />
                                {item.file && <p className="text-xs text-emerald-700 font-bold mt-1">✓ {item.file.name}</p>}
                            </div>
                        </div>
                    ))}
                </div>
        </div>
    );
};

const StepBiayaTambahan = ({ items, setItems, pegawaiNama }: {
    items: BiayaTambahanItem[],
    setItems: (items: BiayaTambahanItem[]) => void,
    pegawaiNama: string
}) => {
    const addItem = () => {
        setItems([...items, { jumlah: 0, keterangan: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const updateItem = (index: number, field: keyof BiayaTambahanItem, value: BiayaTambahanItem[keyof BiayaTambahanItem]) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        setItems(newItems);
    };

    return (
        <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
            <div className="flex justify-between items-center mb-2">
                <div>
                    <h4 className="font-bold text-slate-800">Biaya Harian / Saku / Representasi</h4>
                    <p className="text-xs text-slate-600 mt-1">Untuk: <span className="font-bold text-brand-600">{pegawaiNama}</span></p>
                </div>
                <button
                    onClick={addItem}
                    className="text-xs font-bold text-brand-600 bg-brand-50 px-4 py-1 rounded-lg hover:bg-brand-600 hover:text-white transition-colors"
                >
                    + Tambah Biaya
                </button>
            </div>

            {items.map((item, index) => (
                <div key={index} className="bg-brand-50/50 p-6 rounded-lg border border-brand-100/50 space-y-4 mb-4 relative group">
                    {items.length > 1 && (
                        <button
                            onClick={() => removeItem(index)}
                            aria-label="Hapus baris" className="absolute -right-2 -top-2 size-11 flex items-center justify-center bg-red-500 text-white rounded-full shadow-lg hover:scale-110 transition-colors z-10"
                        >
                            <Trash2 size={14} />
                        </button>
                    )}
                    <div className="space-y-1">
                        <label htmlFor={`reporting-buttons-10-${index}`} className="text-xs font-bold text-brand-700 ml-1">Jenis / Keterangan</label>
                        <input id={`reporting-buttons-10-${index}`}
                            placeholder="Contoh: Uang Harian, Uang Saku, atau Representasi"
                            className="w-full text-xs p-4 bg-white border-none rounded-lg focus:ring-2 focus:ring-brand-500 outline-none font-medium shadow-sm"
                            value={item.keterangan}
                            onChange={(e) => updateItem(index, 'keterangan', e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <label htmlFor={`reporting-buttons-11-${index}`} className="text-xs font-bold text-brand-700 ml-1">Jumlah (Rp)</label>
                        <input id={`reporting-buttons-11-${index}`}
                            type="number"
                            placeholder="0"
                            className="w-full text-sm p-4 bg-white border-none rounded-lg focus:ring-2 focus:ring-brand-500 outline-none font-bold text-brand-700 shadow-sm"
                            value={item.jumlah || ''}
                            onChange={(e) => updateItem(index, 'jumlah', Number(e.target.value))}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};

const totalPenginapan = (pegawai: PegawaiData, jumlahHari: number) =>
    pegawai.penginapan.reduce((sum, h) => sum + ((Number(h.hargaPerMalam) || 0) * (Number(h.jumlahMalam) || 0)), 0)
    + (pegawai.isTanpaHotel ? hitungOpsi30(jumlahHari, malamHotel(pegawai.penginapan), pegawai.tarifTanpaHotel).total : 0);

const calculateTotal = (pegawai: PegawaiData, jumlahHari: number) =>
    pegawai.kendaraan.reduce((sum, k) => sum + (Number(k.harga) || 0), 0)
    + totalPenginapan(pegawai, jumlahHari)
    + pegawai.biayaTambahanList.reduce((sum, b) => sum + (Number(b.jumlah) || 0), 0);

const StepFinalisasi = ({ pegawaiList, jumlahHari }: { pegawaiList: PegawaiData[], jumlahHari: number }) => {
    const grandTotal = pegawaiList.reduce((sum, p) => sum + calculateTotal(p, jumlahHari), 0);

    return (
        <div className="space-y-6 animate-in zoom-in duration-300">
            <div className="text-center pb-6 border-b border-slate-200">
                <div className="w-20 h-20 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 size={48} />
                </div>
                <h4 className="text-xl font-bold text-slate-800 mb-2">Ringkasan Laporan</h4>
                <p className="text-sm text-slate-600 px-10">
                    Pastikan semua data sudah sesuai sebelum menyimpan
                </p>
            </div>

            <div className="space-y-4">
                {pegawaiList.map((pegawai, idx) => (
                    <div key={idx} className="bg-slate-50 rounded-lg p-5 border border-slate-200">
                        <div className="flex justify-between items-start mb-3">
                            <div>
                                <h5 className="font-bold text-slate-800 text-sm">{pegawai.nama}</h5>
                                <p className="text-xs text-slate-600">{pegawai.pegawaiNip}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-600 font-bold">Total</p>
                                <p className="text-lg font-bold text-brand-600">
                                    Rp {calculateTotal(pegawai, jumlahHari).toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-xs">
                            <div className="bg-white p-3 rounded-lg">
                                <p className="text-slate-600 font-bold mb-1">Transportasi</p>
                                <p className="font-bold text-slate-700">
                                    Rp {pegawai.kendaraan.reduce((s, k) => s + (Number(k.harga) || 0), 0).toLocaleString('id-ID')}
                                </p>
                            </div>
                            <div className="bg-white p-3 rounded-lg">
                                <p className="text-slate-600 font-bold mb-1">Penginapan</p>
                                <p className="font-bold text-slate-700">
                                    Rp {totalPenginapan(pegawai, jumlahHari).toLocaleString('id-ID')}
                                </p>
                            </div>
                            <div className="bg-white p-3 rounded-lg">
                                <p className="text-slate-600 font-bold mb-1">Lain-lain</p>
                                <p className="font-bold text-slate-700">
                                    Rp {pegawai.biayaTambahanList.reduce((sum, b) => sum + (Number(b.jumlah) || 0), 0).toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-gradient-to-br from-brand-500 to-brand-600 rounded-lg p-6 text-white">
                <div className="flex justify-between items-center">
                    <div>
                        <p className="text-xs font-bold opacity-90">Total Keseluruhan</p>
                        <p className="text-sm opacity-75 mt-1">{pegawaiList.length} Pegawai</p>
                    </div>
                    <p className="text-3xl font-bold">
                        Rp {grandTotal.toLocaleString('id-ID')}
                    </p>
                </div>
            </div>
        </div>
    );
};