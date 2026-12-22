import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
    const { pathname, searchParams } = request.nextUrl;
    // Role dibaca dari token bertanda tangan, bukan cookie yang bisa diubah pengguna
    const user = await verifyToken(request.cookies.get("auth_token")?.value);

    if (pathname === "/" || pathname.startsWith("/login")) {
        // ?expired: token sah tapi akunnya sudah tidak ada; tanpa ini terjadi redirect berulang
        if (user && !searchParams.has("expired")) {
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }
        const res = NextResponse.next();
        if (request.cookies.has("auth_token")) res.cookies.delete("auth_token");
        return res;
    }

    if (!user) return NextResponse.redirect(new URL("/login", request.url));

    // Hanya SUPERADMIN yang boleh akses path /dashboard/master
    if (pathname.startsWith("/dashboard/master") && user.role !== "SUPERADMIN") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Role USER tidak boleh akses Ringkasan, arahkan ke Daftar Pengajuan
    if (pathname === "/dashboard" && user.role === "USER") {
        return NextResponse.redirect(new URL("/dashboard/pengajuan", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/dashboard/:path*", "/login"],
};
