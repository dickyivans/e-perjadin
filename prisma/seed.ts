import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import * as dotenv from 'dotenv'

// Load environment variables dari .env
dotenv.config()

const connectionString = process.env.DATABASE_URL
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)

// WAJIB: Masukkan adapter ke dalam constructor
const prisma = new PrismaClient({ adapter })

async function main() {
    console.log('🚀 Memulai seeding data...')

    // 1. Perangkat Daerah
    const opd = await prisma.perangkatDaerah.upsert({
        where: { nama: 'Dinas Komunikasi dan Informatika Kab Sanggau' },
        update: {},
        create: { nama: 'Dinas Komunikasi dan Informatika Kab Sanggau' }
    })

    // 2. Pegawai
    const dicky = await prisma.pegawai.upsert({
        where: { nip: '199811212025041001' },
        update: {},
        create: {
            nip: '199811212025041001',
            nama: 'Dicky Ivan Setiawan',
            jabatan: 'Manggala Informatika Ahli Pertama',
            pangkatGol: 'III/a'
        }
    })

    const syauqi = await prisma.pegawai.upsert({
        where: { nip: '200105082025041003' },
        update: {},
        create: {
            nip: '200105082025041003',
            nama: 'Syauqi M Abrar',
            jabatan: 'Sandiman Ahli Pertama',
            pangkatGol: 'III/a'
        }
    })

    // 3. Pengajuan
    await prisma.pengajuan.create({
        data: {
            noUrut: 1,
            perangkatDaerahId: opd.id,
            noSuratTugas: '001/ST-CYBER/2026',
            noSPPD: '090/SPPD/DISKOMINFO/2026',
            tglMulai: new Date('2026-01-21'),
            tglSelesai: new Date('2026-01-23'),
            jumlahHari: 3,
            asal: 'Sanggau',
            tujuan: 'Pontianak',
            jenisPerjadin: 'Dalam Provinsi',
            uraianKegiatan: 'Bimbingan Teknis Cyber Security',
            status: 'PENDING',
            pegawai: {
                create: [
                    { pegawaiNip: dicky.nip },
                    { pegawaiNip: syauqi.nip }
                ]
            }
        }
    })

    console.log('✅ Seeding selesai!')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })