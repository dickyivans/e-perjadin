import { NextResponse } from 'next/server';
import {prisma} from '@/lib/prisma'; //
import bcrypt from 'bcryptjs';

export async function GET() {
    try {
        const pegawai = await prisma.pegawai.findMany({
            include: {
                perangkatDaerah: true,
                bidang: true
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
    try {
        const body = await req.json();
        const { nip, nama, jabatan, pangkatGol, password, role, perangkatDaerahId, bidangId } = body;

        // Cek apakah NIP sudah terdaftar
        const existingPegawai = await prisma.pegawai.findUnique({ where: { nip } });
        if (existingPegawai) {
            return NextResponse.json({ error: 'NIP sudah terdaftar' }, { status: 400 });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password || '123456', 10);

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

        return NextResponse.json(newPegawai);
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Gagal menambahkan pegawai' }, { status: 500 });
    }
}