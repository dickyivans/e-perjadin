import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
    const token = request.cookies.get("auth_token")?.value;
    const role = request.cookies.get("user_role")?.value;
    const { pathname } = request.nextUrl;

    // 1. Cek Token: Jika ke dashboard tanpa login, lempar ke /login
    if (pathname.startsWith("/dashboard") && !token) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // 2. Cek Login: Jika sudah login mau ke /login, lempar ke /dashboard
    if (pathname.startsWith("/login") && token) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // 3. RBAC (Role-Based Access Control)

    // Hanya SUPERADMIN yang boleh akses path /dashboard/master
    if (pathname.startsWith("/dashboard/master") && role !== "SUPERADMIN") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Role USER tidak boleh akses Ringkasan, arahkan ke Daftar Pengajuan
    if (pathname === "/dashboard" && role === "USER") {
        return NextResponse.redirect(new URL("/dashboard/pengajuan", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/dashboard/:path*", "/login"],
};