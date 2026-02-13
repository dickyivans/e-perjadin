import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardLoading() {
    return (
        <div className="space-y-8 pb-10">
            {/* Header Skeleton */}
            <div className="flex justify-between items-end">
                <div className="space-y-2">
                    <Skeleton className="h-9 w-64" />
                    <Skeleton className="h-5 w-96" />
                </div>
                <Skeleton className="hidden md:flex h-10 w-40 rounded-2xl" />
            </div>

            {/* Financial Overview Cards Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-5">
                        <Skeleton className="w-14 h-14 rounded-2xl" />
                        <div className="space-y-2">
                            <Skeleton className="h-3 w-24" />
                            <Skeleton className="h-7 w-40" />
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Progress Skeleton */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-[#0f172a] p-8 rounded-[2.5rem] shadow-xl">
                        <Skeleton className="h-7 w-48 mb-6 bg-slate-700/50" />
                        <div className="space-y-6">
                            {[1, 2, 3, 4].map((i) => (
                                <div key={i} className="space-y-2">
                                    <div className="flex justify-between">
                                        <Skeleton className="h-3 w-32 bg-slate-700/50" />
                                        <Skeleton className="h-3 w-8 bg-slate-700/50" />
                                    </div>
                                    <Skeleton className="h-1.5 w-full bg-slate-800 rounded-full" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Quick Insight Card Skeleton */}
                    <Skeleton className="h-40 w-full rounded-[2.5rem]" />
                </div>

                {/* Right Column: Stats & Table Skeleton */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Status Counters Skeleton */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                                <Skeleton className="w-10 h-10 rounded-xl mb-3" />
                                <Skeleton className="h-2 w-20 mb-2" />
                                <Skeleton className="h-8 w-16" />
                            </div>
                        ))}
                    </div>

                    {/* Table Skeleton */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-6 w-24 rounded-full" />
                        </div>
                        <div className="p-6 space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex items-center justify-between py-2">
                                    <div className="space-y-2">
                                        <Skeleton className="h-4 w-64" />
                                        <Skeleton className="h-3 w-32" />
                                    </div>
                                    <div className="flex gap-8">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-4 w-24" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
