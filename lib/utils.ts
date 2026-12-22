import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// lib/utils.ts
import type { Prisma, StatusPengajuan } from "@prisma/client";

export interface PengajuanStatusInput {
  status: StatusPengajuan;
  tglSelesai: Date | string;
  urlLaporan?: string | null;
}

// Status yang datanya boleh diedit; di PENCAIRAN anggaran ikut dikoreksi (lihat updatePengajuan)
export const STATUS_BISA_EDIT: StatusPengajuan[] = ['PENGAJUAN', 'PERJALANAN_DINAS', 'PELAPORAN', 'PENCAIRAN'];

// Tidak jadi berangkat: tidak dihitung di jadwal maupun perkiraan biaya
export const STATUS_GUGUR: StatusPengajuan[] = ['DITOLAK', 'DIBATALKAN'];

export function getDisplayStatus(item: PengajuanStatusInput) {
  const hariIni = new Date();
  if (item.status === 'PERJALANAN_DINAS' && hariIni > new Date(item.tglSelesai) && !item.urlLaporan) {
    return 'PELAPORAN';
  }
  return item.status;
}

/** Padanan getDisplayStatus untuk query: filter status sesuai yang tampil di layar. */
export function whereDisplayStatus(status: string): Prisma.PengajuanWhereInput {
  const lewat: Prisma.PengajuanWhereInput = { status: 'PERJALANAN_DINAS', tglSelesai: { lt: new Date() }, OR: [{ urlLaporan: null }, { urlLaporan: '' }] };
  if (status === 'PELAPORAN') return { OR: [{ status: 'PELAPORAN' }, lewat] };
  if (status === 'PERJALANAN_DINAS') return { status, NOT: lewat };
  return { status: status as StatusPengajuan };
}
