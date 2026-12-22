"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

/**
 * Rute baru di-prefetch sesudah halamannya dibuka, jadi tidak memuat semua menu sekaligus.
 * Tanpa prefetch, Next.js mengabaikan staleTimes dan selalu meminta ulang halamannya.
 */
export default function TautanMenu(props: Omit<React.ComponentProps<typeof Link>, "prefetch">) {
    const terbuka = usePathname() === props.href;
    const [pernah, setPernah] = useState(terbuka);
    if (terbuka && !pernah) setPernah(true);
    return <Link {...props} prefetch={pernah ? null : false} />;
}
