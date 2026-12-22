import { jwtSecret } from "@/lib/jwt";
// app/api/me/update/route.ts
import { prisma } from "@/lib/prisma";
import { pastikanJabatan } from "@/lib/jabatan";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function PUT(req: Request) {
    try {
        const body = await req.json();
        const cookieStore = await cookies();
        const token = cookieStore.get("auth_token")?.value;

        if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

        const { payload } = await jwtVerify(token, jwtSecret());
        const nip = payload.nip as string;

        // Update data (Misal: hanya Nama dan Jabatan)
        if (body.jabatan) await pastikanJabatan(body.jabatan);
        const updated = await prisma.pegawai.update({
            where: { nip },
            data: {
                nama: body.nama,
                jabatan: body.jabatan,
                // Tambahkan field lain jika perlu
            }
        });

        return NextResponse.json(updated);
    } catch (error) {
        return NextResponse.json({ message: "Gagal memperbarui profil" }, { status: 500 });
    }
}