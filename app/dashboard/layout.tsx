"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    FileText,
    Users,
    LogOut,
    Menu,
    X,
    Bell,
    Loader2,
    UserCircle,
    Lock,
    ChevronDown,
    Building2,
    Database,
    Map,
    Layers
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isMasterOpen, setIsMasterOpen] = useState(false);

    const [userData, setUserData] = useState<{
        nip: string;
        nama: string;
        jabatan: string;
        role: string;
        perangkatDaerah?: { nama: string }
    } | null>(null);

    const pathname = usePathname();
    const router = useRouter();
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (pathname.startsWith('/dashboard/master')) {
            setIsMasterOpen(true);
        }
    }, [pathname]);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const res = await fetch("/api/me");
                if (res.ok) {
                    const data = await res.json();
                    setUserData(data);
                } else {
                    router.push("/login");
                }
            } catch (error) {
                console.error("Gagal memuat profil");
            }
        };
        fetchUser();
    }, [router]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            const res = await fetch("/api/logout", { method: "POST" });
            if (res.ok) {
                router.push('/login');
                router.refresh();
            }
        } catch (error) {
            console.error("Gagal logout:", error);
        } finally {
            setIsLoggingOut(false);
        }
    };

    const menuItems = [
        {
            name: 'Ringkasan',
            icon: LayoutDashboard,
            path: '/dashboard',
            roles: ['SUPERADMIN', 'ADMIN_DINAS', 'ADMIN_BIDANG']
        },
        {
            name: 'Daftar Pengajuan',
            icon: FileText,
            path: '/dashboard/pengajuan',
            roles: ['SUPERADMIN', 'ADMIN_DINAS', 'ADMIN_BIDANG', 'USER']
        },
        {
            name: 'Master Data',
            icon: Database,
            isSubmenu: true,
            isOpen: isMasterOpen,
            toggle: () => setIsMasterOpen(!isMasterOpen),
            roles: ['SUPERADMIN'],
            submenu: [
                { name: 'Perangkat Daerah', icon: Building2, path: '/dashboard/master/perangkat-daerah' },
                { name: 'Bidang', icon: Map, path: '/dashboard/master/bidang' },
                { name: 'Sub Kegiatan', icon: Layers, path: '/dashboard/master/sub-kegiatan' },
                { name: 'Pegawai', icon: Users, path: '/dashboard/master/pegawai' },
            ]
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* SIDEBAR */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-72 bg-[#0f172a] text-slate-400 transform transition-transform duration-300 ease-in-out
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static
            `}>
                <div className="h-full flex flex-col p-6">
                    {/* HEADER SIDEBAR DENGAN LOGO */}
                    {/* Perubahan: mb-10 diubah menjadi mb-6 untuk merapatkan jarak */}
                    <div className="px-2 mb-6 shrink-0">
                        <div className="flex flex-col gap-2 bg-slate-800/40 p-3 rounded-xl border border-slate-700/50">
                            <div className="flex items-center gap-3">
                                <div className="relative w-7 h-7 flex-shrink-0">
                                    <Image
                                        src="/logo-sgu.png"
                                        alt="Logo Sanggau"
                                        fill
                                        className="object-contain"
                                    />
                                </div>
                                <div className="h-5 w-px bg-slate-700 flex-shrink-0"></div>
                                <div className="relative w-7 h-7 flex-shrink-0">
                                    <Image
                                        src="/logo-brand-image.png"
                                        alt="Logo Brand"
                                        fill
                                        className="object-contain rounded-md"
                                    />
                                </div>
                                <div className="h-5 w-px bg-slate-700 flex-shrink-0"></div>
                                <span className="text-lg font-bold text-white tracking-tight whitespace-nowrap">
                                    e-Perjadin
                                </span>
                            </div>

                            <div className="border-t border-slate-700/50 pt-2 mt-1">
                                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider leading-tight">
                                    Pemerintah Kabupaten Sanggau
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 space-y-2 overflow-y-auto pr-2 custom-scrollbar">
                        {menuItems
                            .filter(item => userData && item.roles.includes(userData.role))
                            .map((item) => {
                                if (item.isSubmenu) {
                                    const anyChildActive = item.submenu?.some(sub => pathname === sub.path);
                                    return (
                                        <div key={item.name} className="space-y-1">
                                            <button
                                                onClick={item.toggle}
                                                className={`
                                                w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all group
                                                ${anyChildActive ? 'text-white' : 'hover:bg-slate-800 hover:text-slate-200'}
                                            `}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <item.icon className={`w-5 h-5 ${anyChildActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-200'}`} />
                                                    <span className="font-medium">{item.name}</span>
                                                </div>
                                                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${item.isOpen ? 'rotate-180' : ''}`} />
                                            </button>

                                            <div className={`overflow-hidden transition-all duration-300 ${item.isOpen ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'}`}>
                                                <div className="ml-9 mt-1 space-y-1 border-l border-slate-800 pl-4">
                                                    {item.submenu?.map((sub) => {
                                                        const isSubActive = pathname === sub.path;
                                                        return (
                                                            <Link
                                                                key={sub.path}
                                                                href={sub.path}
                                                                className={`
                                                                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all
                                                                ${isSubActive ? 'text-indigo-400 font-bold bg-indigo-500/10' : 'text-slate-500 hover:text-slate-200'}
                                                            `}
                                                            >
                                                                <sub.icon className="w-4 h-4" />
                                                                {sub.name}
                                                            </Link>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }

                                const isActive = pathname === item.path;
                                return (
                                    <Link
                                        key={item.path}
                                        href={item.path || '#'}
                                        className={`
                                        flex items-center gap-4 px-4 py-3 rounded-xl transition-all group
                                        ${isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'hover:bg-slate-800 hover:text-slate-200'}
                                    `}
                                    >
                                        <item.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-200'}`} />
                                        <span className="font-medium">{item.name}</span>
                                    </Link>
                                );
                            })}
                    </nav>

                    {/* Footer */}
                    <div className="pt-4 mt-4 border-t border-slate-800 shrink-0">
                        <p className="text-[10px] text-slate-600 text-center uppercase tracking-widest font-semibold">
                            Kabupaten Sanggau
                        </p>
                    </div>
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-10">
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 bg-slate-100 rounded-lg lg:hidden">
                        {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>

                    <div className="flex items-center gap-4 ml-auto">
                        <div className="relative" ref={dropdownRef}>
                            <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center gap-3 p-1 rounded-full hover:bg-slate-50 transition-all max-w-[300px]">
                                <div className="text-right hidden sm:block px-2">
                                    <p className="text-sm font-bold text-slate-900 leading-none mb-1 truncate">{userData ? userData.nama : "Memuat..."}</p>
                                    <p className="text-[10px] text-slate-500 italic leading-tight">{userData ? userData.jabatan : "..."}</p>
                                </div>
                                <div className="w-10 h-10 bg-indigo-100 rounded-full border-2 border-white shadow-sm overflow-hidden flex flex-shrink-0 items-center justify-center">
                                    {userData ? (
                                        <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(userData.nama)}&background=6366f1&color=fff`} alt="avatar" />
                                    ) : (
                                        <UserCircle className="text-slate-400 w-full h-full" />
                                    )}
                                </div>
                                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isProfileOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isProfileOpen && (
                                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-[60] animate-in fade-in zoom-in-95 duration-200">
                                    <div className="px-5 py-4 border-b border-slate-50 mb-1 space-y-3">
                                        <div>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">NIP Pegawai</p>
                                            <p className="text-sm font-semibold text-slate-700">{userData?.nip || '-'}</p>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-1.5 mb-1">
                                                <Building2 className="w-3 h-3 text-indigo-500" />
                                                <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-widest">Unit Kerja</p>
                                            </div>
                                            <p className="text-[11px] font-medium text-slate-600 leading-relaxed uppercase">{userData?.perangkatDaerah?.nama || '-'}</p>
                                        </div>
                                    </div>

                                    <Link href="/dashboard/change-password" onClick={() => setIsProfileOpen(false)} className="flex items-center gap-3 px-5 py-3 text-sm text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                                        <Lock className="w-4 h-4 text-slate-400" />
                                        Ganti Password
                                    </Link>

                                    <div className="px-2 pt-1">
                                        <button onClick={handleLogout} disabled={isLoggingOut} className="flex items-center gap-3 px-3 py-3 text-sm text-red-500 hover:bg-red-50 hover:text-red-600 w-full text-left transition-all rounded-xl font-medium">
                                            {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                                            {isLoggingOut ? 'Sedang Keluar...' : 'Keluar Aplikasi'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto p-6 lg:p-10 bg-slate-50">
                    {children}
                </main>
            </div>
        </div>
    );
}