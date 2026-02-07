import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> } // 1. Ubah tipe menjadi Promise
) {
    try {
        // 2. Unwrapped params menggunakan await
        const { id } = await params;
        const nip = id;

        const body = await req.json();
        const { nama, jabatan, pangkatGol, password, role, perangkatDaerahId, bidangId } = body;

        const updateData: {
            nama: string;
            jabatan: string;
            pangkatGol: string;
            role: string;
            perangkatDaerahId: number;
            bidangId: number | null;
            password?: string;
        } = {
            nama,
            jabatan,
            pangkatGol,
            role,
            perangkatDaerahId: Number(perangkatDaerahId),
            bidangId: bidangId ? Number(bidangId) : null,
        };

        if (password && password.trim() !== "") {
            updateData.password = await bcrypt.hash(password, 10);
        }

        const updatedPegawai = await prisma.pegawai.update({
            where: { nip: nip }, // Sekarang nip tidak akan undefined
            data: updateData
        });

        return NextResponse.json(updatedPegawai);
    } catch (error: unknown) {
        console.error("Error updating pegawai:", error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json(
            { error: 'Gagal memperbarui data pegawai: ' + message },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> } // 3. Lakukan hal yang sama di DELETE
) {
    try {
        const { id } = await params;
        const nip = id;

        await prisma.pegawai.delete({
            where: { nip: nip }
        });

        return NextResponse.json({ message: 'Pegawai berhasil dihapus' });
    } catch (error: unknown) {
        console.error("Error deleting pegawai:", error);
        return NextResponse.json(
            { error: 'Data tidak bisa dihapus karena memiliki riwayat pengajuan' },
            { status: 400 }
        );
    }
}