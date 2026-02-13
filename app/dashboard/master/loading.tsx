import { TableSkeleton } from "@/components/ui/table-skeleton"

export default function Loading() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="space-y-2">
                    <div className="h-8 w-48 bg-slate-200 animate-pulse rounded-md"></div>
                    <div className="h-4 w-64 bg-slate-100 animate-pulse rounded-md"></div>
                </div>
            </div>
            <TableSkeleton columnCount={4} rowCount={6} />
        </div>
    )
}
