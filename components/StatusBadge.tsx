const STATUS: Record<string, { label: string; className: string }> = {
    PENGAJUAN: { label: "Pengajuan Baru", className: "bg-sky-50 text-sky-800" },
    PERJALANAN_DINAS: { label: "Sedang Dinas", className: "bg-amber-50 text-amber-800" },
    PELAPORAN: { label: "Perlu Laporan", className: "bg-brand-50 text-brand-700" },
    PENCAIRAN: { label: "Selesai", className: "bg-emerald-50 text-emerald-800" },
    DITOLAK: { label: "Ditolak", className: "bg-slate-100 text-slate-700" },
    DIBATALKAN: { label: "Dibatalkan", className: "bg-slate-100 text-slate-700" },
};

export function StatusBadge({ status }: { status: string }) {
    const s = STATUS[status] ?? { label: status, className: "bg-slate-100 text-slate-700" };
    return (
        <span className={`inline-block whitespace-nowrap rounded-sm px-2.5 py-1 text-xs font-semibold ${s.className}`}>
            {s.label}
        </span>
    );
}
