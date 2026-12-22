import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { tolakAkses } from "@/lib/auth";

interface UpdateKuitansiBody {
    url: string;
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> } // 1. Definisikan params sebagai Promise
) {
    const ditolak = await tolakAkses();
    if (ditolak) return ditolak;

    try {
        // 2. WAJIB di-await agar ID tidak undefined
        const { id } = await params;

        const body: UpdateKuitansiBody = await req.json();
        const { url } = body;

        if (!id || id === "undefined") {
            return NextResponse.json({ error: "ID Pengajuan tidak valid" }, { status: 400 });
        }

        if (!url) {
            return NextResponse.json({ error: "URL kuitansi kosong" }, { status: 400 });
        }

        const updated = await prisma.pengajuan.update({
            where: { id: id },
            data: {
                urlBuktiKuitansi: url,
            },
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Database Update Error:", error);
        return NextResponse.json(
            { error: "Gagal mengupdate database", details: error instanceof Error ? error.message : "Unknown error" },
            { status: 500 }
        );
    }
}