import { PrismaClient, StatusPengajuan } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import * as dotenv from 'dotenv'
import { hash, compare } from "bcryptjs";

dotenv.config()

const connectionString = process.env.DATABASE_URL
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
    console.log('🚀 Memulai seeding data dengan autentikasi NIP...')

    // 1. Bersihkan Data Lama (Urutan penting untuk relasi)
    await prisma.pegawaiOnPengajuan.deleteMany({})
    await prisma.kendaraan.deleteMany({})
    await prisma.penginapan.deleteMany({})
    await prisma.pengajuan.deleteMany({})
    // Penting: Bersihkan pegawai terakhir karena ia menjadi relasi utama
    await prisma.pegawai.deleteMany({})

    // 2. Hash Password Default
    // Semua pegawai akan memiliki password: password123
    const hashedPassword = await hash("password123", 10);

    // 3. Perangkat Daerah
    const opd = await prisma.perangkatDaerah.upsert({
        where: { nama: 'Dinas Komunikasi dan Informatika Kab Sanggau' },
        update: {},
        create: { nama: 'Dinas Komunikasi dan Informatika Kab Sanggau' }
    })

    // 4. Master Data Pegawai (Termasuk Password dan Role)
    const dataPegawai = [
        { nip: '199811212025041001', nama: 'Dicky Ivan Setiawan', jabatan: 'Manggala Informatika Ahli Pertama', pangkatGol: 'III/a', role: 'ADMIN' },
        { nip: '200105082025041003', nama: 'Syauqi M Abrar', jabatan: 'Sandiman Ahli Pertama', pangkatGol: 'III/a', role: 'USER' },
        { nip: '200109282025042005', nama: 'Maria Welita Dwinanda', jabatan: 'Statistisi Ahli Pertama', pangkatGol: 'III/a', role: 'USER' },
        { nip: '199009132018031001', nama: 'Servius Yoris Padagi, S.I.Kom', jabatan: 'Analis Persandian', pangkatGol: 'III/b', role: 'USER' },
        { nip: '198009222009011003', nama: 'Andreas Ege, S.E., M.E', jabatan: 'Analis Statistik', pangkatGol: 'IV/a', role: 'USER' }
    ]

    console.log('👤 Menciptakan data pegawai...')
    for (const p of dataPegawai) {
        await prisma.pegawai.upsert({
            where: { nip: p.nip },
            update: {},
            create: {
                ...p,
                password: hashedPassword // Masukkan password yang sudah di-hash
            }
        })
    }

    // 5. Daftar Skenario Pengajuan
    const skenario = [
        {
            st: '001/ST-CYBER/2026', sppd: '090/SPPD/2026', tgl: '2026-01-21', hari: 3,
            tujuan: 'Pontianak', kegiatan: 'Bimtek Cyber Security', status: StatusPengajuan.PENDING,
            pips: ['199811212025041001', '200105082025041003'],
            hotel: { nama: 'Hotel Orchardz', kota: 'Pontianak', malam: 2, harga: 550000 },
            transport: { jenis: 'Travel', nama: 'Adam Taxi', harga: 250000 }
        },
        {
            st: '045/ST-STAT/2026', sppd: '120/SPPD/2026', tgl: '2026-02-10', hari: 4,
            tujuan: 'Jakarta', kegiatan: 'Koordinasi BPS Pusat', status: StatusPengajuan.DISETUJUI,
            pips: ['198009222009011003', '200109282025042005'],
            hotel: { nama: 'Mercure Kemayoran', kota: 'Jakarta', malam: 3, harga: 850000 },
            transport: { jenis: 'Pesawat', nama: 'Garuda Indonesia', harga: 1500000 }
        }
    ]

    // 6. Eksekusi Create Pengajuan
    console.log('📝 Membuat skenario pengajuan...')
    for (const s of skenario) {
        await prisma.pengajuan.create({
            data: {
                perangkatDaerahId: opd.id,
                noSuratTugas: s.st,
                noSPPD: s.sppd,
                tglMulai: new Date(s.tgl),
                tglSelesai: new Date(new Date(s.tgl).getTime() + (s.hari - 1) * 86400000),
                jumlahHari: s.hari,
                asal: 'Sanggau',
                tujuan: s.tujuan,
                jenisPerjadin: s.tujuan === 'Jakarta' || s.tujuan === 'Yogyakarta' ? 'Luar Provinsi' : 'Dalam Provinsi',
                uraianKegiatan: s.kegiatan,
                status: s.status,
                pegawai: {
                    create: s.pips.map(nip => ({ pegawaiNip: nip }))
                },
                kendaraan: {
                    create: {
                        jenis: s.transport.jenis,
                        dari: 'Sanggau',
                        tujuan: s.tujuan,
                        namaTravel: s.transport.nama,
                        harga: s.transport.harga
                    }
                },
                penginapan: {
                    create: {
                        namaHotel: s.hotel.nama,
                        kota: s.hotel.kota,
                        checkIn: new Date(s.tgl),
                        checkOut: new Date(new Date(s.tgl).getTime() + s.hotel.malam * 86400000),
                        jumlahMalam: s.hotel.malam,
                        hargaPerMalam: s.hotel.harga,
                        totalHarga: s.hotel.malam * s.hotel.harga
                    }
                }
            }
        })
    }

    console.log('✅ Seeding selesai! Login menggunakan NIP dan password: password123')
}

main()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })