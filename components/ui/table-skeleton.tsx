import { Skeleton } from "@/components/ui/skeleton"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"

interface TableSkeletonProps {
    columnCount?: number
    rowCount?: number
    showAction?: boolean
}

export function TableSkeleton({
    columnCount = 5,
    rowCount = 5,
    showAction = true,
}: TableSkeletonProps) {
    return (
        <div className="bg-white rounded-md border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <Skeleton className="h-6 w-32" />
                {showAction && <Skeleton className="h-9 w-24" />}
            </div>
            <Table>
                <TableHeader>
                    <TableRow>
                        {Array.from({ length: columnCount }).map((_, i) => (
                            <TableHead key={i}>
                                <Skeleton className="h-4 w-full max-w-[100px]" />
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {Array.from({ length: rowCount }).map((_, i) => (
                        <TableRow key={i}>
                            {Array.from({ length: columnCount }).map((_, j) => (
                                <TableCell key={j}>
                                    <Skeleton className="h-4 w-full" />
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
