import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

// Mencegah instansiasi ganda pada saat development (Hot Reload)
const prismaClientSingleton = () => {
    // Ambil URL dari .env
    const connectionString = process.env.DATABASE_URL

    // Buat pool koneksi PostgreSQL
    const pool = new Pool({ connectionString })

    // Buat adapter untuk Prisma 7
    const adapter = new PrismaPg(pool)

    // Masukkan adapter ke dalam konstruktor
    return new PrismaClient({ adapter })
}

declare global {
    var prisma: undefined | ReturnType<typeof prismaClientSingleton>
}

export const prisma = globalThis.prisma ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma