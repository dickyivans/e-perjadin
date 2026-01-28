"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    FileText,
    Users,
    Settings,
    LogOut,
    Menu,
    X,
    Bell,
    Loader2,
    UserCircle,
    User,
    Lock, // Ikon baru untuk ganti password
    ChevronDown
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [userData, setUserData] = useState<{ nip: string; nama: string; jabatan: string } | null>(null);

    const pathname = usePathname();
    const router = useRouter();
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Fetch data user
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

    // Deteksi klik di luar untuk menutup dropdown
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
        { name: 'Ringkasan', icon: LayoutDashboard, path: '/dashboard' },
        { name: 'Daftar Pengajuan', icon: FileText, path: '/dashboard/pengajuan' },
        { name: 'Data Pegawai', icon: Users, path: '/dashboard/pegawai' },
        { name: 'Pengaturan', icon: Settings, path: '/dashboard/settings' },
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* SIDEBAR */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-72 bg-[#0f172a] text-slate-400 transform transition-transform duration-300 ease-in-out
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static
            `}>
                <div className="h-full flex flex-col p-6">
                    <div className="flex items-center gap-3 px-2 mb-10">
                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                            <FileText className="w-6 h-6" />
                        </div>
                        <span className="text-xl font-bold text-white tracking-tight">e-Perjadin</span>
                    </div>

                    <nav className="flex-1 space-y-2">
                        {menuItems.map((item) => {
                            const isActive = pathname === item.path;
                            return (
                                <Link
                                    key={item.path}
                                    href={item.path}
                                    className={`
                                        flex items-center gap-4 px-4 py-3 rounded-xl transition-all group
                                        ${isActive ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 hover:text-slate-200'}
                                    `}
                                >
                                    <item.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-200'}`} />
                                    <span className="font-medium">{item.name}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {/*<div className="pt-6 border-t border-slate-800">*/}
                    {/*    <button*/}
                    {/*        onClick={handleLogout}*/}
                    {/*        disabled={isLoggingOut}*/}
                    {/*        className="flex items-center gap-4 px-4 py-3 w-full rounded-xl hover:bg-red-500/10 hover:text-red-500 transition-all text-slate-500 disabled:opacity-50"*/}
                    {/*    >*/}
                    {/*        {isLoggingOut ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogOut className="w-5 h-5" />}*/}
                    {/*        <span className="font-medium">{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>*/}
                    {/*    </button>*/}
                    {/*</div>*/}
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-10">
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 bg-slate-100 rounded-lg lg:hidden">
                        {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>

                    <div className="flex items-center gap-4 ml-auto">
                        <button className="p-2 text-slate-400 hover:text-slate-600 relative">
                            <Bell className="w-6 h-6" />
                            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                        </button>

                        <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>

                        {/* PROFILE DROPDOWN WRAPPER */}
                        <div className="relative" ref={dropdownRef}>
                            <button
                                onClick={() => setIsProfileOpen(!isProfileOpen)}
                                className="flex items-center gap-3 p-1 rounded-full hover:bg-slate-50 transition-all"
                            >
                                <div className="text-right hidden sm:block px-2">
                                    <p className="text-sm font-bold text-slate-900 leading-none mb-1">
                                        {userData ? userData.nama : "Memuat..."}
                                    </p>
                                    <p className="text-[11px] text-slate-500 italic leading-none">
                                        {userData ? userData.jabatan : "..."}
                                    </p>
                                </div>

                                <div className="w-10 h-10 bg-indigo-100 rounded-full border-2 border-white shadow-sm overflow-hidden flex items-center justify-center">
                                    {userData ? (
                                        <img
                                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(userData.nama)}&background=6366f1&color=fff`}
                                            alt="avatar"
                                        />
                                    ) : (
                                        <UserCircle className="text-slate-400 w-full h-full" />
                                    )}
                                </div>
                                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isProfileOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {/* DROPDOWN MENU UI */}
                            {isProfileOpen && (
                                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-[60] animate-in fade-in zoom-in-95 duration-200">
                                    <div className="px-4 py-3 border-b border-slate-50 mb-1">
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">NIP Pegawai</p>
                                        <p className="text-sm font-medium text-slate-700">{userData?.nip || '-'}</p>
                                    </div>

                                    {/* Link Profil Saya di-hide sesuai permintaan */}
                                    {/* <Link
                                        href="/dashboard/profile"
                                        onClick={() => setIsProfileOpen(false)}
                                        className="flex items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                                    >
                                        <User className="w-4 h-4" />
                                        Profil Saya
                                    </Link>
                                    */}

                                    {/* MENU BARU: GANTI PASSWORD */}
                                    <Link
                                        href="/dashboard/change-password"
                                        onClick={() => setIsProfileOpen(false)}
                                        className="flex items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                                    >
                                        <Lock className="w-4 h-4" />
                                        Ganti Password
                                    </Link>

                                    <button
                                        onClick={handleLogout}
                                        className="flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 hover:text-red-600 w-full text-left transition-colors"
                                    >
                                        <LogOut className="w-4 h-4" />
                                        Keluar
                                    </button>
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