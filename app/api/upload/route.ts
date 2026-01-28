import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
        }

        // --- VALIDASI JENIS FILE ---
        const allowedTypes = ["application/pdf", "application/zip", "application/x-rar-compressed"];
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json({ error: "Format file tidak didukung. Harus PDF, ZIP, atau RAR!" }, { status: 400 });
        }

        const allowedExtensions = [".pdf", ".zip", ".rar"];
        const fileExtension = path.extname(file.name).toLowerCase();
        if (!allowedExtensions.includes(fileExtension)) {
            return NextResponse.json({ error: `Ekstensi file harus salah satu dari: ${allowedExtensions.join(', ')}` }, { status: 400 });
        }
        // --------------------------

        const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json({ error: "Ukuran file terlalu besar (Maksimal 5MB)" }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const uploadDir = path.join(process.cwd(), "public/uploads");

        // Pastikan folder ada
        try {
            await fs.access(uploadDir);
        } catch {
            await fs.mkdir(uploadDir, { recursive: true });
        }

        // Nama file random menggunakan UUID
        const randomName = crypto.randomBytes(6).toString('hex'); // Menghasilkan 12 karakter acak
        const fileName = `${randomName}${fileExtension}`;

        await fs.writeFile(path.join(uploadDir, fileName), buffer);

        return NextResponse.json({
            success: true,
            url: `/uploads/${fileName}`
        });
    } catch (error) {
        console.error("Upload error:", error);
        return NextResponse.json({ error: "Gagal mengunggah file" }, { status: 500 });
    }
}