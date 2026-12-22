import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
    title: "SIKAT | Kabupaten Sanggau",
    description: "Sistem Kendali Sub Kegiatan: pengelolaan anggaran sub kegiatan dan perjalanan dinas Pemerintah Kabupaten Sanggau.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="id" className={jakarta.variable}>
            <body>{children}</body>
        </html>
    );
}
