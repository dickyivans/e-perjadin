import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
    return (
        <div className="mx-auto max-w-7xl space-y-4" role="status" aria-label="Memuat rincian perjalanan dinas">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-44 bg-white" />
            <div className="grid gap-4 lg:grid-cols-3">
                <Skeleton className="h-72 bg-white lg:col-span-2" />
                <Skeleton className="h-72 bg-white" />
            </div>
        </div>
    )
}
