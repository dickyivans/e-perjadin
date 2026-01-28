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
    console.log('🚀 Memulai seeding data (Fix Version)...')

    // 1. Pembersihan Data (Urutan sangat penting!)
    await prisma.pegawaiOnPengajuan.deleteMany({})
    await prisma.kendaraan.deleteMany({})
    await prisma.penginapan.deleteMany({})
    await prisma.pengajuan.deleteMany({})
    await prisma.pegawai.deleteMany({})
    await prisma.perangkatDaerah.deleteMany({})

    // 2. Hash Password Default
    const hashedPassword = await hash("password123", 10);

    // 3. Perangkat Daerah (Data Master)
    const opd = await prisma.perangkatDaerah.create({
        data: { nama: 'Dinas Komunikasi dan Informatika Kab Sanggau' }
    })

    // 4. Master Data Pegawai (Melekat ke OPD)
    const dataPegawai = [
        { nip: '199811212025041001', nama: 'Dicky Ivan Setiawan', jabatan: 'Manggala Informatika Ahli Pertama', pangkatGol: 'III/a', role: 'ADMIN', perangkatDaerahId: opd.id },
        { nip: '200105082025041003', nama: 'Syauqi M Abrar', jabatan: 'Sandiman Ahli Pertama', pangkatGol: 'III/a', role: 'USER', perangkatDaerahId: opd.id },
        { nip: '200109282025042005', nama: 'Maria Welita Dwinanda', jabatan: 'Statistisi Ahli Pertama', pangkatGol: 'III/a', role: 'USER', perangkatDaerahId: opd.id },
        { nip: '199009132018031001', nama: 'Servius Yoris Padagi, S.I.Kom', jabatan: 'Analis Persandian', pangkatGol: 'III/b', role: 'USER', perangkatDaerahId: opd.id },
        { nip: '198009222009011003', nama: 'Andreas Ege, S.E., M.E', jabatan: 'Analis Statistik', pangkatGol: 'IV/a', role: 'USER', perangkatDaerahId: opd.id }
    ]

    console.log('👤 Menciptakan data pegawai...');
    for (const p of dataPegawai) {
        await prisma.pegawai.create({
            data: { ...p, password: hashedPassword }
        })
    }

    // 5. Variabel Pembantu untuk Generate 20 Pengajuan
    const tujuanList = [
        { kota: 'Pontianak', hotel: 'Hotel Orchardz', transport: 'Travel', travel: 'Adam Taxi', hargaT: 250000, hargaH: 550000 },
        { kota: 'Jakarta', hotel: 'Mercure Kemayoran', transport: 'Pesawat', travel: 'Garuda Indonesia', hargaT: 1500000, hargaH: 850000 },
        { kota: 'Sintang', hotel: 'Hotel My Home', transport: 'Mobil Dinas', travel: null, hargaT: 0, hargaH: 450000 },
        { kota: 'Singkawang', hotel: 'Swiss-Belinn', transport: 'Travel', travel: 'SJS', hargaT: 180000, hargaH: 600000 },
        { kota: 'Yogyakarta', hotel: 'Grand Tjokro', transport: 'Pesawat', travel: 'Citilink', hargaT: 1200000, hargaH: 700000 }
    ]

    const kegiatanList = [
        'Koordinasi Teknis Infrastruktur TIK',
        'Bimtek Pengelolaan Statistik Sektoral',
        'Sosialisasi Cyber Security Awareness',
        'Rapat Koordinasi Persandian Daerah',
        'Monitoring Jaringan FO Pedesaan',
        'Pendampingan Input Data SIPD',
        'Audit Keamanan Informasi Sistem Pemerintahan'
    ]

    console.log('📝 Membuat 20 skenario pengajuan...');

    for (let i = 1; i <= 20; i++) {
        // Pilih data acak dari list
        const randomTujuan = tujuanList[Math.floor(Math.random() * tujuanList.length)];
        const randomKegiatan = kegiatanList[Math.floor(Math.random() * kegiatanList.length)];

        // Di dalam loop for prisma/seed.ts
        let determinedStatus: StatusPengajuan;
        if (i <= 5) {
            determinedStatus = StatusPengajuan.PENGAJUAN;
        } else if (i <= 10) {
            determinedStatus = StatusPengajuan.PERJALANAN_DINAS;
        } else if (i <= 15) {
            determinedStatus = StatusPengajuan.PELAPORAN;
        } else {
            determinedStatus = StatusPengajuan.PENCAIRAN;
        }

        // Pilih 1-2 pegawai secara acak dari database
        const shuffledPegawai = [...dataPegawai].sort(() => 0.5 - Math.random());
        const selectedPegawai = shuffledPegawai.slice(0, Math.floor(Math.random() * 2) + 1);

        const hari = Math.floor(Math.random() * 3) + 2; // 2-4 Hari
        const tglMulai = new Date(2026, 0, i + 1); // Variasi tanggal di Januari 2026

        await prisma.pengajuan.create({
            data: {
                perangkatDaerahId: opd.id,
                noSuratTugas: `${i.toString().padStart(3, '0')}/ST-DISKOMINFO/2026`,
                noSPPD: `${i.toString().padStart(3, '0')}/SPPD/2026`,
                tglMulai: tglMulai,
                tglSelesai: new Date(tglMulai.getTime() + (hari - 1) * 86400000),
                jumlahHari: hari,
                asal: 'Sanggau',
                tujuan: randomTujuan.kota,
                jenisPerjadin: ['Jakarta', 'Yogyakarta'].includes(randomTujuan.kota) ? 'Luar Provinsi' : 'Dalam Provinsi',
                uraianKegiatan: randomKegiatan,
                status: determinedStatus,
                pegawai: {
                    create: selectedPegawai.map(p => ({ pegawaiNip: p.nip }))
                },
                kendaraan: {
                    create: {
                        jenis: randomTujuan.transport,
                        dari: 'Sanggau',
                        tujuan: randomTujuan.kota,
                        namaTravel: randomTujuan.travel,
                        harga: randomTujuan.hargaT
                    }
                },
                penginapan: {
                    create: {
                        namaHotel: randomTujuan.hotel,
                        kota: randomTujuan.kota,
                        checkIn: tglMulai,
                        checkOut: new Date(tglMulai.getTime() + (hari - 1) * 86400000),
                        jumlahMalam: hari - 1,
                        hargaPerMalam: randomTujuan.hargaH,
                        totalHarga: (hari - 1) * randomTujuan.hargaH
                    }
                }
            }
        })
    }

    console.log('✅ Seeding berhasil! 20 Data pengajuan siap digunakan.');
}

main()
    .catch((e) => {
        console.error('❌ Error saat seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });