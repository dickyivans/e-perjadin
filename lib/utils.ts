import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// lib/utils.ts
import { StatusPengajuan } from "@prisma/client";

interface PengajuanStatus {
  status: StatusPengajuan;
  tglSelesai: Date;
  urlLaporan?: string | null;
}

export function getDisplayStatus(item: PengajuanStatus) {
  const hariIni = new Date();
  if (item.status === 'PERJALANAN_DINAS' && hariIni > new Date(item.tglSelesai) && !item.urlLaporan) {
    return 'PELAPORAN';
  }
  return item.status;
}
