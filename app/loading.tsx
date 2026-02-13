import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
    return (
        <div className="h-screen w-full flex items-center justify-center bg-slate-50">
            <div className="flex flex-col items-center gap-4">
                {/* Logo/Brand Skeleton */}
                <div className="relative w-20 h-20">
                    <Skeleton className="w-full h-full rounded-2xl" />
                </div>

                {/* Loading Text/Spinner substitute */}
                <div className="space-y-2 flex flex-col items-center">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                </div>
            </div>
        </div>
    )
}
