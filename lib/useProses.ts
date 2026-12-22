import { useState } from "react";

/**
 * Panggil sesudah server action atau router.refresh() di halaman yang sama.
 * shortcut: di Next.js 16.1 data barunya kadang sudah tiba tetapi tidak tampil sampai ada render lain,
 * jadi komponen dirender ulang selama 3 detik; hapus bila Next.js sudah memperbaikinya.
 */
export function usePicuTampil() {
    const [, detak] = useState(0);
    return () => { for (let i = 1; i <= 10; i++) setTimeout(() => detak((n) => n + 1), i * 300); };
}

/** Pengganti useTransition untuk server action; useTransition ikut macet dan tombolnya tetap nonaktif. */
export function useProses() {
    const [proses, setProses] = useState(false);
    const picuTampil = usePicuTampil();
    const jalankan = (aksi: () => Promise<void>) => {
        setProses(true);
        void aksi().finally(() => { setProses(false); picuTampil(); });
    };
    return [proses, jalankan] as const;
}
