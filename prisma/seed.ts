import { PrismaClient, StatusPengajuan } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import * as dotenv from 'dotenv'
import { hash } from "bcryptjs";

dotenv.config()

const connectionString = process.env.DATABASE_URL
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
    console.log('🚀 Memulai seeding data (Sub Kegiatan Version)...')

    // Clean up
    await prisma.pegawaiOnPengajuan.deleteMany({})
    await prisma.kendaraan.deleteMany({})
    await prisma.penginapan.deleteMany({})
    await prisma.pengajuan.deleteMany({})
    await prisma.pegawai.deleteMany({})
    await prisma.subKegiatan.deleteMany({})
    await prisma.bidang.deleteMany({})
    await prisma.perangkatDaerah.deleteMany({})

    const hashedPassword = await hash("password123", 10);

    const opd = await prisma.perangkatDaerah.create({
        data: { nama: 'Dinas Komunikasi dan Informatika Kab Sanggau' }
    })

    const bidangInf = await prisma.bidang.create({
        data: { nama: 'Bidang Informatika', perangkatDaerahId: opd.id }
    });

    // Buat Sub Kegiatan dengan Pagu
    const sub1 = await prisma.subKegiatan.create({
        data: {
            nama: 'Penyelenggaraan Jaringan Intra Pemerintah',
            kodeKegiatan: '5.1.02.01',
            paguAnggaran: 250000000,
            bidangId: bidangInf.id
        }
    });

    const sub2 = await prisma.subKegiatan.create({
        data: {
            nama: 'Pengembangan Aplikasi Informatika',
            kodeKegiatan: '5.1.02.02',
            paguAnggaran: 150000000,
            bidangId: bidangInf.id
        }
    });

    const pegawai = await prisma.pegawai.create({
        data: {
            nip: '199811212025041001',
            nama: 'Dicky Ivan Setiawan',
            jabatan: 'Manggala Informatika',
            pangkatGol: 'III/a',
            role: 'ADMIN',
            password: hashedPassword,
            perangkatDaerahId: opd.id,
            bidangId: bidangInf.id
        }
    });

    console.log('📝 Membuat data pengajuan...');
    for (let i = 1; i <= 10; i++) {
        const subKtg = i % 2 === 0 ? sub1 : sub2;
        await prisma.pengajuan.create({
            data: {
                perangkatDaerahId: opd.id,
                subKegiatanId: subKtg.id,
                noSuratTugas: `00${i}/ST/2026`,
                noSPPD: `00${i}/SPPD/2026`,
                tglMulai: new Date(),
                tglSelesai: new Date(),
                jumlahHari: 1,
                asal: 'Sanggau',
                tujuan: 'Pontianak',
                jenisPerjadin: 'Dalam Provinsi',
                uraianKegiatan: `Koordinasi Sub Kegiatan ${i}`,
                status: StatusPengajuan.PENGAJUAN,
                pegawai: { create: { pegawaiNip: pegawai.nip } }
            }
        });
    }

    console.log('✅ Seed Selesai!');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());