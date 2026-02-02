"use client";

import { useTransition } from "react";
import { UploadCloud, Loader2 } from "lucide-react";
import { submitReporting } from "../baru/actions";
import { showToast } from "@/lib/swal";
import Swal from 'sweetalert2';

// Definisi Interface untuk Type Safety
interface TravelFormData {
    jenis: string;
    namaTravel: string;
    rute: string;
    harga: number;
    file?: File;
}

interface HotelFormData {
    namaHotel: string;
    kota: string;
    jumlahMalam: number;
    hargaPerMalam: number;
    checkIn: string;
    checkOut: string;
    file?: File;
}

interface ReportingFormValues {
    fileLpd: File;
    travelData: TravelFormData[];
    hotelData: HotelFormData[];
    isTanpaHotel: boolean;
    biayaTambahan: number;
    ketTambahan: string;
}

export function ReportingButtons({ id }: { id: string }) {
    const [isPending, startTransition] = useTransition();

    const uploadFile = async (file: File): Promise<string> => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal upload file");
        return data.url;
    };

    const handleReport = async () => {
        const { value: formValues } = await Swal.fire<ReportingFormValues>({
            title: 'Laporan Perjalanan Dinas',
            width: '850px',
            padding: '1.5rem',
            customClass: {
                popup: 'rounded-[2.5rem] shadow-2xl border-none',
                title: 'text-2xl font-black text-slate-800 tracking-tight mb-2',
                actions: 'flex gap-3 mt-4',
                confirmButton: 'bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-100 transition-all order-2',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-500 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all order-1'
            },
            buttonsStyling: false,
            showCancelButton: true,
            confirmButtonText: 'Simpan Laporan',
            cancelButtonText: 'Batal',
            html: `
        <style>
            .custom-scroll::-webkit-scrollbar { width: 6px; }
            .custom-scroll::-webkit-scrollbar-track { background: transparent; }
            .custom-scroll::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
            .custom-scroll::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
        </style>
        <div class="text-left space-y-8 h-[60vh] overflow-y-auto pr-4 custom-scroll pb-6">
          
          <div class="space-y-3">
             <div class="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                Laporan Kegiatan (LPD)
             </div>
             <div class="p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 hover:border-indigo-300 transition-colors">
                <input type="file" id="file-lpd" accept=".pdf" class="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-indigo-50 file:text-indigo-600 cursor-pointer">
             </div>
          </div>

          <div class="space-y-4">
             <div class="flex justify-between items-center border-b border-slate-100 pb-2">
                <div class="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
                   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
                   Rincian Transportasi & Tiket
                </div>
                <button type="button" id="add-travel" class="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl hover:bg-indigo-600 hover:text-white transition-all">
                   + Tambah Tiket
                </button>
             </div>
             <div id="travel-list" class="space-y-3">
                <div class="travel-item bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm relative group animate-in slide-in-from-top-2">
                   <div class="grid grid-cols-12 gap-3 mb-3">
                      <div class="col-span-3 space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Jenis</label>
                         <input placeholder="Pesawat/Travel" class="t-jenis w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                      <div class="col-span-3 space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Nama</label>
                         <input placeholder="Audy Travel/Lion Air" class="t-nama w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                      <div class="col-span-3 space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Rute</label>
                         <input placeholder="PNK-SGU" class="t-rute w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                      <div class="col-span-3 space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Harga (Rp)</label>
                         <input type="number" placeholder="0" class="t-harga w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                   </div>
                   <div class="space-y-1">
                      <label class="text-[9px] font-bold text-indigo-400 uppercase ml-1 flex items-center gap-1">Upload File Tiket</label>
                      <input type="file" class="t-file block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-indigo-50 file:text-indigo-600 border border-slate-100 rounded-xl p-1">
                   </div>
                </div>
             </div>
          </div>

          <div class="space-y-4">
             <div class="flex justify-between items-center border-b border-slate-100 pb-2">
                <div class="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
                   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                   Rincian Hotel & Booking
                </div>
                <div class="flex items-center gap-3">
                   <label class="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" id="no-hotel-check" class="w-4 h-4 rounded border-slate-300 text-indigo-600">
                      <span class="text-[10px] font-black text-slate-500 uppercase tracking-wider">Opsi 30%</span>
                   </label>
                   <button type="button" id="add-hotel" class="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl hover:bg-indigo-600 hover:text-white transition-all">
                      + Tambah Hotel
                   </button>
                </div>
             </div>
             <div id="hotel-list" class="space-y-4">
                <div class="hotel-item bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm space-y-4 animate-in slide-in-from-top-2 relative group">
                   <div class="grid grid-cols-2 gap-4">
                      <div class="space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Nama Hotel</label>
                         <input placeholder="Nama Hotel" class="h-nama w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                      <div class="space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Kota</label>
                         <input placeholder="Kota" class="h-kota w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                   </div>
                   <div class="grid grid-cols-4 gap-4">
                      <input type="number" placeholder="Malam" class="h-malam w-full text-xs p-3 bg-slate-50 border-none rounded-xl font-bold">
                      <input type="number" placeholder="Harga/Malam" class="h-harga w-full text-xs p-3 bg-slate-50 border-none rounded-xl font-bold">
                      <input type="date" class="h-in w-full text-xs p-3 bg-slate-50 border-none rounded-xl font-bold">
                      <input type="date" class="h-out w-full text-xs p-3 bg-slate-50 border-none rounded-xl font-bold">
                   </div>
                   <div class="space-y-1">
                      <label class="text-[9px] font-bold text-indigo-400 uppercase ml-1 flex items-center gap-1">Upload Bukti Bill</label>
                      <input type="file" class="h-file block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-indigo-50 file:text-indigo-600 border border-slate-100 rounded-xl p-1">
                   </div>
                </div>
             </div>
          </div>

          <div class="space-y-4 pt-4 border-t border-slate-100">
             <div class="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                Biaya Tambahan & Uang Harian
             </div>
             <div class="bg-indigo-50/50 p-6 rounded-[2rem] border border-indigo-100/50 grid grid-cols-12 gap-4">
                <div class="col-span-5 space-y-1">
                   <label class="text-[9px] font-bold text-indigo-600/60 uppercase ml-1">Total Biaya Tambahan (Rp)</label>
                   <input type="number" id="biaya-tambahan" placeholder="0" class="w-full text-sm p-4 bg-white border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-black text-indigo-700 shadow-sm">
                </div>
                <div class="col-span-7 space-y-1">
                   <label class="text-[9px] font-bold text-indigo-600/60 uppercase ml-1">Keterangan Tambahan</label>
                   <input id="ket-tambahan" placeholder="Contoh: Uang Harian & Representasi" class="w-full text-xs p-4 bg-white border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium shadow-sm">
                </div>
             </div>
          </div>

        </div>
      `,
            didOpen: () => {
                const addDelBtn = (el: HTMLElement) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'delete-btn absolute -right-2 -top-2 w-8 h-8 flex items-center justify-center bg-red-500 text-white rounded-full shadow-lg hover:scale-110 transition-all z-10';
                    btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
                    btn.onclick = () => el.remove();
                    el.appendChild(btn);
                };

                document.getElementById('add-travel')?.addEventListener('click', () => {
                    const list = document.getElementById('travel-list');
                    const newItem = list?.firstElementChild?.cloneNode(true) as HTMLElement;
                    newItem.querySelectorAll('input').forEach(i => (i as HTMLInputElement).value = '');
                    newItem.querySelectorAll('.delete-btn').forEach(b => b.remove());
                    addDelBtn(newItem);
                    list?.appendChild(newItem);
                });

                document.getElementById('add-hotel')?.addEventListener('click', () => {
                    const list = document.getElementById('hotel-list');
                    const newItem = list?.firstElementChild?.cloneNode(true) as HTMLElement;
                    newItem.querySelectorAll('input').forEach(i => (i as HTMLInputElement).value = '');
                    newItem.querySelectorAll('.delete-btn').forEach(b => b.remove());
                    addDelBtn(newItem);
                    list?.appendChild(newItem);
                });

                document.getElementById('no-hotel-check')?.addEventListener('change', (e: Event) => {
                    const list = document.getElementById('hotel-list');
                    const isChecked = (e.target as HTMLInputElement).checked;
                    if (list) {
                        list.style.opacity = isChecked ? '0.3' : '1';
                        list.style.pointerEvents = isChecked ? 'none' : 'auto';
                    }
                });
            },
            preConfirm: (): ReportingFormValues | void => {
                const fileLpd = (document.getElementById('file-lpd') as HTMLInputElement).files?.[0];
                if (!fileLpd) return Swal.showValidationMessage('File LPD wajib diunggah');

                const travelData: TravelFormData[] = Array.from(document.querySelectorAll('.travel-item')).map(item => ({
                    jenis: (item.querySelector('.t-jenis') as HTMLInputElement).value,
                    namaTravel: (item.querySelector('.t-nama') as HTMLInputElement).value,
                    rute: (item.querySelector('.t-rute') as HTMLInputElement).value,
                    harga: Number((item.querySelector('.t-harga') as HTMLInputElement).value) || 0,
                    file: (item.querySelector('.t-file') as HTMLInputElement).files?.[0]
                }));

                const isTanpaHotel = (document.getElementById('no-hotel-check') as HTMLInputElement).checked;
                const hotelData: HotelFormData[] = isTanpaHotel ? [] : Array.from(document.querySelectorAll('.hotel-item')).map(item => ({
                    namaHotel: (item.querySelector('.h-nama') as HTMLInputElement).value,
                    kota: (item.querySelector('.h-kota') as HTMLInputElement).value,
                    jumlahMalam: Number((item.querySelector('.h-malam') as HTMLInputElement).value) || 0,
                    hargaPerMalam: Number((item.querySelector('.h-harga') as HTMLInputElement).value) || 0,
                    checkIn: (item.querySelector('.h-in') as HTMLInputElement).value,
                    checkOut: (item.querySelector('.h-out') as HTMLInputElement).value,
                    file: (item.querySelector('.h-file') as HTMLInputElement).files?.[0]
                }));

                const biayaTambahan = Number((document.getElementById('biaya-tambahan') as HTMLInputElement).value) || 0;
                const ketTambahan = (document.getElementById('ket-tambahan') as HTMLInputElement).value;

                return { fileLpd, travelData, hotelData, isTanpaHotel, biayaTambahan, ketTambahan };
            }
        });

        if (formValues) {
            startTransition(async () => {
                try {
                    Swal.fire({
                        title: 'Memproses Data...',
                        html: '<p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Sedang mengunggah berkas...</p>',
                        didOpen: () => Swal.showLoading(),
                        allowOutsideClick: false
                    });

                    const urlLpd = await uploadFile(formValues.fileLpd);

                    const kendaraanFinal = await Promise.all(formValues.travelData.map(async (t) => {
                        let tiketUrl: string | null = null;
                        if (t.file) tiketUrl = await uploadFile(t.file);
                        return {
                            jenis: t.jenis,
                            namaTravel: t.namaTravel,
                            dari: t.rute.split('-')[0] || '',
                            tujuan: t.rute.split('-')[1] || '',
                            harga: t.harga,
                            // PERBAIKAN: Gunakan nullish coalescing untuk mengubah null ke undefined
                            tiketUrl: tiketUrl ?? undefined
                        };
                    }));

                    const hotelFinal = await Promise.all(formValues.hotelData.map(async (h) => {
                        let bookingUrl: string | null = null;
                        if (h.file) bookingUrl = await uploadFile(h.file);
                        return {
                            namaHotel: h.namaHotel,
                            kota: h.kota,
                            jumlahMalam: h.jumlahMalam,
                            hargaPerMalam: h.hargaPerMalam,
                            checkIn: h.checkIn,
                            checkOut: h.checkOut,
                            // PERBAIKAN: Gunakan nullish coalescing untuk mengubah null ke undefined
                            bookingUrl: bookingUrl ?? undefined
                        };
                    }));

                    const res = await submitReporting(id, {
                        urlLaporan: urlLpd,
                        isTanpaHotel: formValues.isTanpaHotel,
                        kendaraan: kendaraanFinal,
                        penginapan: hotelFinal,
                        biayaTambahan: formValues.biayaTambahan,
                        keteranganTambahan: formValues.ketTambahan
                    });

                    Swal.close();
                    if (res?.error) showToast('error', res.error);
                    else showToast('success', "Laporan Berhasil Disimpan!");

                } catch (error: unknown) {
                    Swal.close();
                    const errorMessage = error instanceof Error ? error.message : "Gagal memproses laporan";
                    showToast('error', errorMessage);
                }
            });
        }
    };

    return (
        <button
            onClick={handleReport}
            disabled={isPending}
            className="px-6 py-2.5 bg-emerald-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-emerald-700 shadow-xl shadow-emerald-100 flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
        >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            Input Laporan
        </button>
    );
}