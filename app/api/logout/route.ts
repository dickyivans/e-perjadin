import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST() {
    const cookieStore = await cookies();

    // Hapus cookie dengan mengeset maxAge ke 0
    cookieStore.set("auth_token", "", {
        path: "/",
        maxAge: 0,
    });

    return NextResponse.json({ message: "Berhasil Keluar" }, { status: 200 });
}