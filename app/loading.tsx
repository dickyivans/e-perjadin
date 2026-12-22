import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
    return (
        <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-slate-100">
            <Image src="/logo-sgu.png" alt="" width={56} height={56} className="object-contain" priority />
            <span className="sr-only">Memuat SIKAT</span>
            <Skeleton className="h-1.5 w-40" />
        </div>
    );
}
