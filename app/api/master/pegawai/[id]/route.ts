import { tolakAkses } from "@/lib/auth";
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { catatAwalJabatan } from '@/lib/pejabatDinas';
import { pastikanJabatan } from '@/lib/jabatan';

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> } // 1. Ubah tipe menjadi Promise
) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        // 2. Unwrapped params menggunakan await
        const { id } = await params;
        const nip = id;

        const body = await req.json();
        const { nama, jabatan, pangkatGol, password, role, perangkatDaerahId, bidangId } = body;

        // Cek keunikan ADMIN_DINAS / BENDAHARA_DINAS per Perangkat Daerah (kecuali diri sendiri)
        if (role === 'ADMIN_DINAS' || role === 'BENDAHARA_DINAS') {
            const existing = await prisma.pegawai.findFirst({
                where: { perangkatDaerahId: Number(perangkatDaerahId), role, nip: { not: nip } }
            });
            if (existing) {
                const label = role === 'ADMIN_DINAS' ? 'Admin Dinas' : 'Bendahara Dinas';
                return NextResponse.json(
                    { error: `Perangkat Daerah ini sudah memiliki ${label}.` },
                    { status: 400 }
                );
            }
        }

        // Cek keunikan ADMIN_BIDANG per Bidang (kecuali diri sendiri)
        if (role === 'ADMIN_BIDANG' && bidangId) {
            const existing = await prisma.pegawai.findFirst({
                where: { bidangId: Number(bidangId), role: 'ADMIN_BIDANG', nip: { not: nip } }
            });
            if (existing) {
                return NextResponse.json(
                    { error: 'Bidang ini sudah memiliki Admin Bidang.' },
                    { status: 400 }
                );
            }
        }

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

        const lama = await prisma.pegawai.findUnique({ where: { nip }, select: { role: true, perangkatDaerahId: true } });
        await pastikanJabatan(jabatan);
        const updatedPegawai = await prisma.pegawai.update({
            where: { nip: nip }, // Sekarang nip tidak akan undefined
            data: updateData
        });

        if (lama?.role !== role || lama?.perangkatDaerahId !== updatedPegawai.perangkatDaerahId) await catatAwalJabatan(updatedPegawai.perangkatDaerahId, role, nip);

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
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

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
            { error: 'Data tidak bisa dihapus karena memiliki riwayat pengajuan atau masa jabatan' },
            { status: 400 }
        );
    }
}