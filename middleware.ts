import { NextResponse } from "next/server";
import type { NextRequest } from "next/server"; // Ubah ini dari next/request ke next/server

export function middleware(request: NextRequest) {
    const token = request.cookies.get("auth_token");

    // Jika mencoba akses dashboard tanpa token, lempar ke login
    if (request.nextUrl.pathname.startsWith("/dashboard") && !token) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // Jika sudah login tapi malah mau ke halaman login, lempar ke dashboard
    if (request.nextUrl.pathname.startsWith("/login") && token) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/dashboard/:path*", "/login"],
};