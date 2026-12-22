import * as dotenv from 'dotenv';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { hash } from "bcryptjs";

// 1. Load env dari .env.local di level root
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

async function main() {
    console.log('🚀 Memulai seeding data...');

    // Pastikan DATABASE_URL benar-benar ada di process.env setelah dotenv.config
    if (!process.env.PRISMA_DATABASE_URL && !process.env.DATABASE_URL) {
        console.error("❌ ERROR: DATABASE_URL tidak ditemukan di .env.local");
        process.exit(1);
    }

    // 2. Inisialisasi PrismaClient dengan accelerateUrl
    const prisma = new PrismaClient({
        accelerateUrl: process.env.PRISMA_DATABASE_URL,
    });

    try {
        const hashedPassword = await hash("Setiawan22@", 10);

        // Seed Perangkat Daerah
        const opd = await prisma.perangkatDaerah.upsert({
            where: { id: 1 },
            update: {},
            create: {
                id: 1,
                nama: 'Dinas Komunikasi dan Informatika Kab Sanggau'
            }
        });

        // Seed Bidang
        const bidangInf = await prisma.bidang.upsert({
            where: { id: 1 },
            update: { perangkatDaerahId: opd.id },
            create: {
                id: 1,
                nama: 'Bidang Statistik dan Persandian',
                perangkatDaerahId: opd.id
            }
        });

        // Seed Pegawai (SUPERADMIN)
        const adminNip = '1111223344445566777';
        await prisma.jabatan.upsert({ where: { nama: 'Admin Perjadin' }, update: {}, create: { nama: 'Admin Perjadin' } });
        await prisma.pegawai.upsert({
            where: { nip: adminNip },
            update: {
                password: hashedPassword,
                role: 'SUPERADMIN'
            },
            create: {
                nip: adminNip,
                nama: 'Admin',
                jabatan: 'Admin Perjadin',
                pangkatGol: 'IV/d',
                role: 'SUPERADMIN',
                password: hashedPassword,
                perangkatDaerahId: opd.id,
                bidangId: bidangInf.id
            }
        });

        console.log(`✅ Seed Selesai! User Admin dengan NIP ${adminNip} siap digunakan.`);
    } catch (error) {
        console.error("❌ Terjadi kesalahan database:", error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((e) => {
    console.error("❌ Terjadi kesalahan fatal:", e);
    process.exit(1);
});