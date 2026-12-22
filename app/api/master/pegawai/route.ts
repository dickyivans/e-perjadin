import { tolakAkses } from "@/lib/auth";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma'; //
import bcrypt from 'bcryptjs';
import { catatAwalJabatan } from '@/lib/pejabatDinas';
import { pastikanJabatan } from '@/lib/jabatan';

export async function GET() {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const pegawai = await prisma.pegawai.findMany({
            include: {
                perangkatDaerah: true,
                bidang: true,
                dataJabatan: true
            },
            orderBy: {
                nama: 'asc'
            }
        });
        return NextResponse.json(pegawai);
    } catch (error) {
        return NextResponse.json({ error: 'Gagal mengambil data pegawai' }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const ditolak = await tolakAkses(["SUPERADMIN"]);
    if (ditolak) return ditolak;

    try {
        const body = await req.json();
        const { nip, nama, jabatan, pangkatGol, password, role, perangkatDaerahId, bidangId } = body;

        // Cek apakah NIP sudah terdaftar
        const existingPegawai = await prisma.pegawai.findUnique({ where: { nip } });
        if (existingPegawai) {
            return NextResponse.json({ error: 'NIP sudah terdaftar' }, { status: 400 });
        }

        // Cek keunikan ADMIN_DINAS / BENDAHARA_DINAS per Perangkat Daerah
        if (role === 'ADMIN_DINAS' || role === 'BENDAHARA_DINAS') {
            const existing = await prisma.pegawai.findFirst({
                where: { perangkatDaerahId: parseInt(perangkatDaerahId), role }
            });
            if (existing) {
                const label = role === 'ADMIN_DINAS' ? 'Admin Dinas' : 'Bendahara Dinas';
                return NextResponse.json(
                    { error: `Perangkat Daerah ini sudah memiliki ${label}.` },
                    { status: 400 }
                );
            }
        }

        // Cek keunikan ADMIN_BIDANG per Bidang
        if (role === 'ADMIN_BIDANG' && bidangId) {
            const existing = await prisma.pegawai.findFirst({
                where: { bidangId: parseInt(bidangId), role: 'ADMIN_BIDANG' }
            });
            if (existing) {
                return NextResponse.json(
                    { error: 'Bidang ini sudah memiliki Admin Bidang.' },
                    { status: 400 }
                );
            }
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password || '123456', 10);

        await pastikanJabatan(jabatan);
        const newPegawai = await prisma.pegawai.create({
            data: {
                nip,
                nama,
                jabatan,
                pangkatGol,
                password: hashedPassword,
                role,
                perangkatDaerahId: parseInt(perangkatDaerahId),
                bidangId: bidangId ? parseInt(bidangId) : null,
            }
        });

        await catatAwalJabatan(newPegawai.perangkatDaerahId, newPegawai.role, nip);

        return NextResponse.json(newPegawai);
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Gagal menambahkan pegawai' }, { status: 500 });
    }
}