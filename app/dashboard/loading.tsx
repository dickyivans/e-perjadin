import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardLoading() {
    return (
        <div className="mx-auto max-w-7xl space-y-4" role="status" aria-label="Memuat halaman">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-[68px] w-full bg-white" />
            <div className="grid gap-4 lg:grid-cols-5">
                <Skeleton className="h-80 bg-white lg:col-span-3" />
                <Skeleton className="h-80 bg-white lg:col-span-2" />
            </div>
        </div>
    )
}
