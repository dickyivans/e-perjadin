import { PrismaClient } from '@prisma/client';
import { withAccelerate } from '@prisma/extension-accelerate';

const prismaClientSingleton = () => {
    const accelerateUrl = process.env.PRISMA_DATABASE_URL;

    if (!accelerateUrl) {
        throw new Error('❌ PRISMA_DATABASE_URL is required');
    }

    console.log('🚀 Initializing Prisma with Accelerate');
    console.log('📍 Accelerate URL:', accelerateUrl.substring(0, 50) + '...');

    return new PrismaClient({
        accelerateUrl,
        log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    }).$extends(withAccelerate());
};

declare global {
    var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

export const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') {
    globalThis.prismaGlobal = prisma;
}