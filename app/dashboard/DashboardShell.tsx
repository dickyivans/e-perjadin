"use client";

import { useEffect, useRef, useState } from "react";
import TautanMenu from "@/components/TautanMenu";
import Image from "next/image";
import { sesuaikanVersi } from "@/lib/ambil";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard, FileText, Users, UserCheck, HandCoins, LogOut, Menu, X, Loader2,
    Lock, ChevronDown, Building2, Map, Layers, History, ReceiptText, CalendarRange, FolderCheck, Target, FileSpreadsheet, Handshake, ListTree, PanelLeftClose, PanelLeftOpen,
} from "lucide-react";
import { showToast } from "@/lib/swal";

interface ShellUser {
    nip: string;
    nama: string;
    jabatan: string;
    role: string;
    unitKerja: string;
}

const ADMIN = ["SUPERADMIN", "ADMIN_DINAS", "ADMIN_BIDANG"];

const MENU = [
    {
        label: "Beranda",
        items: [
            { name: "Ringkasan", icon: LayoutDashboard, path: "/dashboard", roles: ADMIN },
            { name: "Perjalanan Dinas", icon: FileText, path: "/dashboard/pengajuan", roles: null },
            { name: "Kinerja", icon: Target, path: "/dashboard/kinerja", roles: ADMIN },
            { name: "Laporan", icon: FileSpreadsheet, path: "/dashboard/laporan", roles: ADMIN },
        ],
    },
    {
        label: "Keuangan",
        items: [
            { name: "Rincian DPA", icon: ListTree, path: "/dashboard/dpa", roles: ADMIN },
            { name: "Pengadaan dan Kontrak", icon: Handshake, path: "/dashboard/pengadaan", roles: ADMIN },
            { name: "Belanja", icon: ReceiptText, path: "/dashboard/belanja", roles: ADMIN },
            { name: "Rekap Pencairan", icon: HandCoins, path: "/dashboard/pencairan", roles: ADMIN },
            { name: "Kelengkapan SPJ", icon: FolderCheck, path: "/dashboard/spj", roles: ADMIN },
            { name: "Rencana Kas", icon: CalendarRange, path: "/dashboard/rencana-kas", roles: ADMIN },
            { name: "History Anggaran", icon: History, path: "/dashboard/history-anggaran", roles: ADMIN },
        ],
    },
    {
        label: "Master Data",
        items: [
            { name: "Perangkat Daerah", icon: Building2, path: "/dashboard/master/perangkat-daerah", roles: ["SUPERADMIN"] },
            { name: "Bidang", icon: Map, path: "/dashboard/master/bidang", roles: ["SUPERADMIN"] },
            { name: "Sub Kegiatan", icon: Layers, path: "/dashboard/master/sub-kegiatan", roles: ["SUPERADMIN"] },
            { name: "Pegawai", icon: Users, path: "/dashboard/master/pegawai", roles: ["SUPERADMIN"] },
            { name: "Masa Jabatan", icon: UserCheck, path: "/dashboard/master/pejabat", roles: ["SUPERADMIN"] },
        ],
    },
];

export default function DashboardShell({ user, versi, ringkasAwal, children }: { user: ShellUser; versi: number; ringkasAwal: boolean; children: React.ReactNode }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [ringkas, setRingkas] = useState(ringkasAwal); // hanya berlaku di layar lebar
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const pathname = usePathname();
    const profileRef = useRef<HTMLDivElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => sesuaikanVersi(versi), [versi]);

    // Disimpan di cookie supaya server langsung merender lebar yang benar
    const ubahRingkas = () => {
        document.cookie = `sidebar=${ringkas ? "penuh" : "ringkas"}; path=/; max-age=31536000; samesite=lax`;
        setRingkas(!ringkas);
    };
    const teksMenu = ringkas ? "lg:sr-only" : "";

    const closeSidebar = () => {
        setIsSidebarOpen(false);
        menuButtonRef.current?.focus();
    };

    useEffect(() => {
        if (isSidebarOpen) closeButtonRef.current?.focus();
    }, [isSidebarOpen]);

    useEffect(() => {
        if (!isSidebarOpen && !isProfileOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            if (isSidebarOpen) closeSidebar();
            setIsProfileOpen(false);
        };
        const onClick = (e: MouseEvent) => {
            if (!profileRef.current?.contains(e.target as Node)) setIsProfileOpen(false);
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("mousedown", onClick);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("mousedown", onClick);
        };
    }, [isSidebarOpen, isProfileOpen]);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        try {
            const res = await fetch("/api/logout", { method: "POST" });
            if (!res.ok) throw new Error();
            // muat penuh supaya data akun ini tidak tersisa di cache browser
            window.location.assign("/login");
        } catch {
            showToast("error", "Gagal keluar. Periksa koneksi lalu coba lagi.");
            setIsLoggingOut(false);
        }
    };

    const isActive = (path: string) =>
        path === "/dashboard" ? pathname === path : pathname.startsWith(path);

    return (
        <div className="flex min-h-dvh bg-slate-100 print:bg-white">
            <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold">
                Lewati ke konten
            </a>

            {isSidebarOpen && (
                <div className="fixed inset-0 z-40 bg-ink/60 lg:hidden" onClick={closeSidebar} aria-hidden="true" />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink text-slate-300 transition-[transform,visibility] duration-200 lg:sticky lg:top-0 lg:h-dvh lg:visible lg:translate-x-0 print:hidden ${ringkas ? "lg:w-[4.5rem]" : ""} ${isSidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full"}`}
            >
                <div className={`flex items-center gap-3 px-5 py-5 ${ringkas ? "lg:px-[18px]" : ""}`}>
                    <TautanMenu href="/dashboard" onClick={() => setIsSidebarOpen(false)} aria-label="SIKAT, ke Ringkasan" className={`flex min-h-11 min-w-0 items-center gap-3 rounded-md pr-3 ${ringkas ? "lg:pr-0" : ""}`}>
                        <Image src="/logo-sgu.png" alt="" width={36} height={36} className="shrink-0 object-contain" />
                        <span className={`min-w-0 ${teksMenu}`}>
                            <span className="block text-base font-bold leading-tight text-white">SIKAT</span>
                            <span className="block text-xs text-slate-400">Kabupaten Sanggau</span>
                        </span>
                    </TautanMenu>
                    <button ref={closeButtonRef} type="button" onClick={closeSidebar} aria-label="Tutup menu" className="ml-auto flex size-11 items-center justify-center rounded-md hover:bg-ink-soft lg:hidden">
                        <X className="size-5" />
                    </button>
                </div>

                <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 pb-4">
                    {MENU.map((group) => {
                        const items = group.items.filter((i) => !i.roles || i.roles.includes(user.role));
                        if (items.length === 0) return null;
                        return (
                            <div key={group.label} className={`mt-5 first:mt-1 ${ringkas ? "lg:mt-3 lg:border-t lg:border-slate-700 lg:pt-3 lg:first:border-0 lg:first:pt-0" : ""}`}>
                                <p className={`mb-1 px-3 text-xs text-slate-400 ${teksMenu}`}>{group.label}</p>
                                <ul className="space-y-0.5">
                                    {items.map((item) => {
                                        const active = isActive(item.path);
                                        return (
                                            <li key={item.path}>
                                                <TautanMenu
                                                    href={item.path}
                                                    onClick={() => setIsSidebarOpen(false)}
                                                    title={ringkas ? item.name : undefined}
                                                    aria-current={active ? "page" : undefined}
                                                    className={`relative flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors ${ringkas ? "lg:justify-center lg:px-0" : ""} ${active ? "bg-brand-600 font-semibold text-white" : "font-medium hover:bg-ink-soft hover:text-white"}`}
                                                >
                                                    <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
                                                    <span className={teksMenu}>{item.name}</span>
                                                </TautanMenu>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        );
                    })}
                </nav>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-8 print:hidden">
                    <button
                        ref={menuButtonRef}
                        type="button"
                        onClick={() => setIsSidebarOpen(true)}
                        aria-label="Buka menu"
                        aria-expanded={isSidebarOpen}
                        className="flex size-11 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 lg:hidden"
                    >
                        <Menu className="size-5" />
                    </button>
                    <button
                        type="button"
                        onClick={ubahRingkas}
                        aria-label={ringkas ? "Lebarkan menu samping" : "Kecilkan menu samping"}
                        title={ringkas ? "Lebarkan menu samping" : "Kecilkan menu samping"}
                        aria-expanded={!ringkas}
                        className="-ml-3 hidden size-11 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 lg:flex"
                    >
                        {ringkas ? <PanelLeftOpen className="size-5" aria-hidden="true" /> : <PanelLeftClose className="size-5" aria-hidden="true" />}
                    </button>
                    <p className="hidden min-w-0 truncate text-sm font-semibold text-slate-700 sm:block">{user.unitKerja}</p>

                    <div className="relative ml-auto" ref={profileRef}>
                        <button
                            type="button"
                            onClick={() => setIsProfileOpen(!isProfileOpen)}
                            aria-expanded={isProfileOpen}
                            aria-label={`Akun ${user.nama}`}
                            className="flex min-h-11 max-w-72 items-center gap-3 rounded-md px-2 hover:bg-slate-100"
                        >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white" aria-hidden="true">
                                {user.nama.charAt(0)}
                            </span>
                            <span className="hidden min-w-0 text-left md:block">
                                <span className="block truncate text-sm font-semibold text-slate-900">{user.nama}</span>
                                <span className="block truncate text-xs text-slate-600">{user.jabatan}</span>
                            </span>
                            <ChevronDown className={`size-4 shrink-0 text-slate-500 transition-transform ${isProfileOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                        </button>

                        {isProfileOpen && (
                            <div className="absolute right-0 mt-2 w-72 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                                <dl className="space-y-2 px-3 py-2 text-sm">
                                    <div>
                                        <dt className="text-xs text-slate-600">NIP</dt>
                                        <dd className="font-semibold text-slate-900">{user.nip}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-slate-600">Unit kerja</dt>
                                        <dd className="font-semibold text-slate-900">{user.unitKerja}</dd>
                                    </div>
                                </dl>
                                <TautanMenu
                                    href="/dashboard/change-password"
                                    onClick={() => setIsProfileOpen(false)}
                                    className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                >
                                    <Lock className="size-4" aria-hidden="true" /> Ganti password
                                </TautanMenu>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    disabled={isLoggingOut}
                                    className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
                                >
                                    {isLoggingOut ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogOut className="size-4" aria-hidden="true" />}
                                    {isLoggingOut ? "Sedang keluar" : "Keluar"}
                                </button>
                            </div>
                        )}
                    </div>
                </header>
                <main id="konten" className="flex-1 p-4 lg:p-8 print:p-0">{children}</main>
            </div>
        </div>
    );
}
