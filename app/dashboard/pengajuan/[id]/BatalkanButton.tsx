"use client";

import { useProses } from "@/lib/useProses";
import { Ban, Loader2 } from "lucide-react";
import { confirmDestructive, showToast } from "@/lib/swal";
import { batalkanPengajuan } from "../baru/actions";

export function BatalkanButton({ id }: { id: string }) {
    const [proses, mulai] = useProses();

    const batalkan = async () => {
        const jawab = await confirmDestructive("Batalkan perjalanan ini?", "Perjalanan tidak bisa diaktifkan atau dilaporkan lagi. Datanya tetap tersimpan.", "Ya, batalkan", "Kembali");
        if (!jawab.isConfirmed) return;
        mulai(async () => {
            const res = await batalkanPengajuan(id).catch(() => ({ error: "Koneksi gagal. Coba lagi." }));
            if (res.error) showToast("error", res.error);
            else showToast("success", "Perjalanan dibatalkan");
        });
    };

    return (
        <button type="button" onClick={batalkan} disabled={proses} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50">
            {proses ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Ban className="size-4" aria-hidden="true" />} Batalkan perjalanan
        </button>
    );
}
