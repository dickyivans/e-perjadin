import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
    title: "e-Perjadin | Kabupaten Sanggau",
    description: "Pengelolaan perjalanan dinas Pemerintah Kabupaten Sanggau.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="id" className={jakarta.variable}>
            <body>{children}</body>
        </html>
    );
}
