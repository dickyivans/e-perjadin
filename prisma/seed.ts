import { PrismaClient } from '@prisma/client'
import { hash } from "bcryptjs";

// Inisialisasi Prisma standar (lebih aman untuk environment Vercel)
const prisma = new PrismaClient()

async function main() {
    console.log('🚀 Memulai seeding data...');

    const hashedPassword = await hash("Setiawan22@", 10);

    // 1. Seed Perangkat Daerah menggunakan upsert
    // Kita gunakan nama sebagai identifier unik untuk pengecekan
    const opd = await prisma.perangkatDaerah.upsert({
        where: { id: 1 }, // Gunakan ID tetap atau field unik lainnya
        update: {}, // Jika sudah ada, jangan update apa-apa
        create: {
            id: 1,
            nama: 'Dinas Komunikasi dan Informatika Kab Sanggau'
        }
    });

    // 2. Seed Bidang
    const bidangInf = await prisma.bidang.upsert({
        where: { id: 1 },
        update: { perangkatDaerahId: opd.id },
        create: {
            id: 1,
            nama: 'Bidang Statistik dan Persandian',
            perangkatDaerahId: opd.id
        }
    });

    // 3. Seed Pegawai (Admin)
    const adminNip = '1111223344445566777';
    const pegawai = await prisma.pegawai.upsert({
        where: { nip: adminNip },
        update: {
            password: hashedPassword, // Update password jika ada perubahan di seed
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
}

main()
    .catch((e) => {
        console.error("❌ Terjadi kesalahan saat seeding:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });