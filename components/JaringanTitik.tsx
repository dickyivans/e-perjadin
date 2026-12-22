"use client";

import { useEffect, useRef } from "react";

const JARAK = 130; // titik sedekat ini disambung garis
const JANGKAUAN = 170; // titik sedekat ini tersambung ke kursor

/** Titik melayang yang saling tersambung di latar halaman masuk. Diam bila pengguna meminta gerak dikurangi. */
export default function JaringanTitik() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let w = 0, h = 0, raf = 0;
        let titik: { x: number; y: number; vx: number; vy: number; r: number; merah: boolean }[] = [];
        const kursor = { x: -9999, y: -9999 };

        const ukur = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            titik = Array.from({ length: Math.min(100, Math.round((w * h) / 12000)) }, () => ({
                x: Math.random() * w, y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
                r: 1.2 + Math.random() * 1.8, merah: Math.random() < 0.5,
            }));
        };
        const garis = (a: { x: number; y: number }, b: { x: number; y: number }, warna: string) => {
            ctx.strokeStyle = warna;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        };
        const gambar = () => {
            ctx.clearRect(0, 0, w, h);
            titik.forEach((a, i) => {
                a.x += a.vx;
                a.y += a.vy;
                if (a.x < 0 || a.x > w) a.vx *= -1;
                if (a.y < 0 || a.y > h) a.vy *= -1;
                for (let j = i + 1; j < titik.length; j++) {
                    const d = Math.hypot(a.x - titik[j].x, a.y - titik[j].y);
                    if (d < JARAK) garis(a, titik[j], `rgba(255,255,255,${0.2 * (1 - d / JARAK)})`);
                }
                const d = Math.hypot(a.x - kursor.x, a.y - kursor.y);
                if (d < JANGKAUAN) garis(a, kursor, `rgba(236,149,157,${0.6 * (1 - d / JANGKAUAN)})`);
                ctx.fillStyle = a.merah ? "#ec959d" : "rgba(255,255,255,.75)";
                ctx.beginPath();
                ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
                ctx.fill();
            });
            raf = requestAnimationFrame(gambar);
        };
        const gerak = (e: PointerEvent) => { kursor.x = e.clientX; kursor.y = e.clientY; };
        const keluar = () => { kursor.x = kursor.y = -9999; };

        ukur();
        raf = requestAnimationFrame(gambar); // peramban menjeda ini sendiri saat tab tersembunyi
        window.addEventListener("resize", ukur);
        window.addEventListener("pointermove", gerak);
        document.documentElement.addEventListener("pointerleave", keluar);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("resize", ukur);
            window.removeEventListener("pointermove", gerak);
            document.documentElement.removeEventListener("pointerleave", keluar);
        };
    }, []);

    return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />;
}
