import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { tolakAkses } from "@/lib/auth";

export async function POST(req: NextRequest) {
    const ditolak = await tolakAkses();
    if (ditolak) return ditolak;

    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
        }

        // --- VALIDASI JENIS FILE ---
        const allowedTypes = ["application/pdf", "application/zip", "application/x-rar-compressed", "image/jpeg", "image/png"];
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json({ error: "Format file tidak didukung. Harus PDF, JPG, PNG, ZIP, atau RAR!" }, { status: 400 });
        }

        // --- VALIDASI UKURAN FILE (5MB) ---
        const MAX_FILE_SIZE = 5 * 1024 * 1024;
        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json({ error: "Ukuran file terlalu besar (Maksimal 5MB)" }, { status: 400 });
        }

        /**
         * PROSES UPLOAD KE VERCEL BLOB (CLOUD)
         * Ini menggantikan fs.writeFile agar file tidak hilang saat redeploy.
         */
        const randomName = crypto.randomBytes(6).toString('hex');
        const fileExtension = file.name.split('.').pop();
        const blobPath = `uploads/${randomName}-${Date.now()}.${fileExtension}`;

        const blob = await put(blobPath, file, {
            access: 'public', // Agar file bisa diakses/didownload via URL
            addRandomSuffix: true, // Tambahan keamanan nama file dari Vercel
        });

        return NextResponse.json({
            success: true,
            // blob.url akan berisi https://xxxx.public.blob.vercel-storage.com/...
            url: blob.url
        });

    } catch (error) {
        console.error("Upload error:", error);
        return NextResponse.json({
            error: "Gagal mengunggah file ke cloud storage"
        }, { status: 500 });
    }
}