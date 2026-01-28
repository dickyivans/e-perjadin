import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        // Cek apakah instance prisma tersedia
        if (!prisma) {
            throw new Error("Prisma client is not initialized");
        }

        const data = await prisma.pengajuan.findMany();
        const hariIni = new Date();

        // Map data sebelum dikirim ke frontend
        const updatedData = data.map((item) => {
            // Menggunakan objek Date yang valid untuk perbandingan
            const tglSelesai = new Date(item.tglSelesai);

            if (
                item.status === "PERJALANAN_DINAS" &&
                hariIni > tglSelesai &&
                !item.urlLaporan
            ) {
                return { ...item, status: "PELAPORAN" };
            }
            return item;
        });

        return NextResponse.json(updatedData);
    } catch (error) {
        console.error("GET_PENGAJUAN_ERROR:", error);
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}