import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// lib/utils.ts
import type { StatusPengajuan } from "@prisma/client";

export interface PengajuanStatusInput {
  status: StatusPengajuan;
  tglSelesai: Date | string;
  urlLaporan?: string | null;
}

// Status yang datanya boleh diedit; di PENCAIRAN anggaran ikut dikoreksi (lihat updatePengajuan)
export const STATUS_BISA_EDIT: StatusPengajuan[] = ['PENGAJUAN', 'PERJALANAN_DINAS', 'PELAPORAN', 'PENCAIRAN'];

export function getDisplayStatus(item: PengajuanStatusInput) {
  const hariIni = new Date();
  if (item.status === 'PERJALANAN_DINAS' && hariIni > new Date(item.tglSelesai) && !item.urlLaporan) {
    return 'PELAPORAN';
  }
  return item.status;
}
