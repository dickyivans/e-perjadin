"use client";

import { useTransition } from "react";
import { UploadCloud, Loader2, Plus, Trash2, Car, Hotel, FileText, Ticket } from "lucide-react";
import { submitReporting } from "../baru/actions";
import { showToast } from "@/lib/swal";
import Swal from 'sweetalert2';

export function ReportingButtons({ id }: { id: string }) {
    const [isPending, startTransition] = useTransition();

    // Helper untuk upload file ke API Route
    const uploadFile = async (file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal upload file");
        return data.url;
    };

    const handleReport = async () => {
        const { value: formValues } = await Swal.fire({
            title: 'Laporan Perjalanan Dinas',
            width: '850px',
            padding: '2rem',
            customClass: {
                popup: 'rounded-[2.5rem] shadow-2xl border-none',
                title: 'text-2xl font-black text-slate-800 tracking-tight mb-4',
                // Bagian ini ditambahkan flex dan gap untuk memberi jarak
                actions: 'flex gap-3 mt-6',
                confirmButton: 'bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-100 transition-all order-2',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-500 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all order-1'
            },
            buttonsStyling: false,
            showCancelButton: true,
            confirmButtonText: 'Simpan Laporan',
            cancelButtonText: 'Batal',
            html: `
        <div class="text-left space-y-8 h-[550px] overflow-y-auto pr-4 custom-scroll pb-4">
          
          <div class="space-y-3">
             <div class="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
                <FileText size={14}/> Laporan Kegiatan (LPD)
             </div>
             <div class="p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 hover:border-indigo-300 transition-colors group">
                <input type="file" id="file-lpd" accept=".pdf" class="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[10px] file:font-black file:bg-indigo-50 file:text-indigo-600 cursor-pointer">
             </div>
          </div>

          <div class="space-y-4">
             <div class="flex justify-between items-center border-b border-slate-100 pb-2">
                <div class="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
                   <Car size={14}/> Rincian Transportasi & Tiket
                </div>
                <button type="button" id="add-travel" class="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl hover:bg-indigo-600 hover:text-white transition-all">
                   <Plus size={12}/> Tambah Tiket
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
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Maskapai/Travel</label>
                         <input placeholder="Nama Travel" class="t-nama w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                      <div class="col-span-3 space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Rute (Dari-Ke)</label>
                         <input placeholder="PNK-SGU" class="t-rute w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                      <div class="col-span-3 space-y-1">
                         <label class="text-[9px] font-bold text-slate-400 uppercase ml-1">Harga (Rp)</label>
                         <input type="number" placeholder="0" class="t-harga w-full text-xs p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold">
                      </div>
                   </div>
                   <div class="space-y-1">
                      <label class="text-[9px] font-bold text-indigo-400 uppercase ml-1 flex items-center gap-1"><Ticket size={10}/> Upload File Tiket/Kuitansi</label>
                      <input type="file" class="t-file w-full text-[10px] p-2 bg-indigo-50/50 rounded-xl border-none">
                   </div>
                </div>
             </div>
          </div>

          <div class="space-y-4">
             <div class="flex justify-between items-center border-b border-slate-100 pb-2">
                <div class="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest">
                   <Hotel size={14}/> Rincian Hotel & Booking
                </div>
                <div class="flex items-center gap-3">
                   <label class="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" id="no-hotel-check" class="w-4 h-4 rounded border-slate-300 text-indigo-600">
                      <span class="text-[10px] font-black text-slate-500 uppercase tracking-wider">Opsi 30%</span>
                   </label>
                   <button type="button" id="add-hotel" class="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl hover:bg-indigo-600 hover:text-white transition-all">
                      <Plus size={12}/> Tambah Hotel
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
                      <label class="text-[9px] font-bold text-indigo-400 uppercase ml-1 flex items-center gap-1"><FileText size={10}/> Upload Bukti Booking/Bill</label>
                      <input type="file" class="h-file w-full text-[10px] p-2 bg-indigo-50/50 rounded-xl border-none">
                   </div>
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

                // Handler Tambah Travel
                document.getElementById('add-travel')?.addEventListener('click', () => {
                    const list = document.getElementById('travel-list');
                    const newItem = list?.firstElementChild?.cloneNode(true) as HTMLElement;
                    newItem.querySelectorAll('input').forEach(i => (i as HTMLInputElement).value = '');
                    addDelBtn(newItem);
                    list?.appendChild(newItem);
                });

                // Handler Tambah Hotel
                document.getElementById('add-hotel')?.addEventListener('click', () => {
                    const list = document.getElementById('hotel-list');
                    const newItem = list?.firstElementChild?.cloneNode(true) as HTMLElement;
                    newItem.querySelectorAll('input').forEach(i => (i as HTMLInputElement).value = '');
                    addDelBtn(newItem);
                    list?.appendChild(newItem);
                });

                // Handler Checkbox 30%
                document.getElementById('no-hotel-check')?.addEventListener('change', (e: Event) => {
                    const list = document.getElementById('hotel-list');
                    const isChecked = (e.target as HTMLInputElement).checked;
                    list!.style.opacity = isChecked ? '0.3' : '1';
                    list!.style.pointerEvents = isChecked ? 'none' : 'auto';
                });
            },
            preConfirm: () => {
                const fileLpd = (document.getElementById('file-lpd') as HTMLInputElement).files?.[0];
                if (!fileLpd) return Swal.showValidationMessage('File LPD wajib diunggah');

                const travelData = Array.from(document.querySelectorAll('.travel-item')).map(item => ({
                    jenis: (item.querySelector('.t-jenis') as HTMLInputElement).value,
                    namaTravel: (item.querySelector('.t-nama') as HTMLInputElement).value,
                    rute: (item.querySelector('.t-rute') as HTMLInputElement).value,
                    harga: Number((item.querySelector('.t-harga') as HTMLInputElement).value),
                    file: (item.querySelector('.t-file') as HTMLInputElement).files?.[0]
                }));

                const isTanpaHotel = (document.getElementById('no-hotel-check') as HTMLInputElement).checked;
                const hotelData = isTanpaHotel ? [] : Array.from(document.querySelectorAll('.hotel-item')).map(item => ({
                    namaHotel: (item.querySelector('.h-nama') as HTMLInputElement).value,
                    kota: (item.querySelector('.h-kota') as HTMLInputElement).value,
                    jumlahMalam: Number((item.querySelector('.h-malam') as HTMLInputElement).value),
                    hargaPerMalam: Number((item.querySelector('.h-harga') as HTMLInputElement).value),
                    checkIn: (item.querySelector('.h-in') as HTMLInputElement).value,
                    checkOut: (item.querySelector('.h-out') as HTMLInputElement).value,
                    file: (item.querySelector('.h-file') as HTMLInputElement).files?.[0]
                }));

                return { fileLpd, travelData, hotelData, isTanpaHotel };
            }
        });

        if (formValues) {
            startTransition(async () => {
                try {
                    Swal.fire({
                        title: 'Memproses Data...',
                        html: '<p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Mengunggah semua berkas ke server...</p>',
                        didOpen: () => Swal.showLoading(),
                        allowOutsideClick: false
                    });

                    // 1. Upload LPD
                    const urlLpd = await uploadFile(formValues.fileLpd);

                    // 2. Upload Semua Tiket Kendaraan secara Paralel
                    const kendaraanFinal = await Promise.all(formValues.travelData.map(async (t) => {
                        let tiketUrl = null;
                        if (t.file) tiketUrl = await uploadFile(t.file);
                        return {
                            jenis: t.jenis,
                            namaTravel: t.namaTravel,
                            dari: t.rute.split('-')[0] || '',
                            tujuan: t.rute.split('-')[1] || '',
                            harga: t.harga,
                            tiketUrl: tiketUrl
                        };
                    }));

                    // 3. Upload Semua Bukti Hotel secara Paralel
                    const hotelFinal = await Promise.all(formValues.hotelData.map(async (h) => {
                        let bookingUrl = null;
                        if (h.file) bookingUrl = await uploadFile(h.file);
                        return { ...h, bookingUrl };
                    }));

                    // 4. Simpan ke Database melalui Action
                    const res = await submitReporting(id, {
                        urlLaporan: urlLpd,
                        isTanpaHotel: formValues.isTanpaHotel,
                        kendaraan: kendaraanFinal,
                        penginapan: hotelFinal
                    });

                    Swal.close();
                    if (res?.error) showToast('error', res.error);
                    else showToast('success', "Laporan riil berhasil disimpan!");

                } catch (error: unknown) {
                    Swal.close();
                    if (error instanceof Error) {
                        showToast('error', error.message || "Gagal mengunggah berkas");
                    } else {
                        showToast('error', "Gagal mengunggah berkas");
                    }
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