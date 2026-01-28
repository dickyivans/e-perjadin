import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// lib/utils.ts
import { StatusPengajuan } from "@prisma/client";

export function getDisplayStatus(item: { status: StatusPengajuan; tglSelesai: Date; urlLaporan?: string | null }) {
  const hariIni = new Date();
  if (item.status === 'PERJALANAN_DINAS' && hariIni > new Date(item.tglSelesai) && !item.urlLaporan) {
    return 'PELAPORAN';
  }
  return item.status;
}
