import { ROLE_PENYETUJU } from "@/lib/auth";

export const STATUS_BISA_LAPORAN = ["PERJALANAN_DINAS", "PELAPORAN", "PENCAIRAN"];

/** Yang boleh menulis laporan: admin dan pelaksana perjalanannya. */
export const bolehTulis = (session: { nip: string; role: string }, pelaksana: { pegawaiNip: string }[]) =>
    ROLE_PENYETUJU.includes(session.role) || pelaksana.some((p) => p.pegawaiNip === session.nip);
