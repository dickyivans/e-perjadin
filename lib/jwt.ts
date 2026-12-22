import { jwtVerify } from "jose";

export function jwtSecret() {
    const secret = process.env.BETTER_AUTH_SECRET;
    if (!secret) throw new Error("BETTER_AUTH_SECRET belum diatur");
    return new TextEncoder().encode(secret);
}

export async function verifyToken(token: string | undefined) {
    if (!token) return null;
    try {
        const { payload } = await jwtVerify(token, jwtSecret());
        return payload as { nip: string; role: string };
    } catch {
        return null;
    }
}
