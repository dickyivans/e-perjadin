import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
    return (
        <div className="max-w-6xl mx-auto space-y-8 pb-10 px-4 md:px-0">
            {/* --- TOP BAR --- */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <Skeleton className="h-6 w-48" />
                <div className="flex gap-3">
                    <Skeleton className="h-10 w-32 rounded-xl" />
                    <Skeleton className="h-10 w-32 rounded-xl" />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">

                    {/* --- INFO UTAMA --- */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm relative overflow-hidden">
                        <div className="absolute top-8 right-8">
                            <Skeleton className="h-8 w-24 rounded-full" />
                        </div>

                        <div className="mb-4">
                            <Skeleton className="h-4 w-32 mb-2" />
                        </div>
                        <Skeleton className="h-10 w-3/4 mb-2" />
                        <Skeleton className="h-10 w-1/2 mb-8" />

                        <Skeleton className="h-5 w-48 mb-8" />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Skeleton className="h-24 w-full rounded-[2rem]" />
                            <Skeleton className="h-24 w-full rounded-[2rem]" />
                        </div>

                        {/* SEKSI TUJUAN */}
                        <div className="mt-4 p-6 bg-slate-50/80 rounded-[2rem] border border-slate-100 space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <div className="flex gap-2">
                                <Skeleton className="h-8 w-24 rounded-lg" />
                                <Skeleton className="h-8 w-24 rounded-lg" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                            <Skeleton className="h-20 w-full rounded-[2rem]" />
                            <Skeleton className="h-20 w-full rounded-[2rem]" />
                        </div>
                    </div>

                    {/* --- DOKUMEN --- */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm space-y-6">
                        <Skeleton className="h-6 w-48" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Skeleton className="h-24 w-full rounded-3xl" />
                            <Skeleton className="h-24 w-full rounded-3xl" />
                        </div>
                    </div>

                    {/* --- TRANSPORTASI & HOTEL --- */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm p-8 space-y-4">
                            <Skeleton className="h-6 w-40" />
                            <Skeleton className="h-24 w-full rounded-3xl" />
                        </div>

                        <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm p-8 space-y-4">
                            <Skeleton className="h-6 w-40" />
                            <Skeleton className="h-24 w-full rounded-3xl" />
                        </div>
                    </div>
                </div>

                {/* --- KOLOM KANAN --- */}
                <div className="space-y-6">
                    <div className="bg-[#0f172a] rounded-[2.5rem] p-8 shadow-xl relative overflow-hidden min-h-[400px]">
                        <Skeleton className="h-6 w-32 mb-6 bg-slate-700" />
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => (
                                <Skeleton key={i} className="h-16 w-full rounded-3xl bg-slate-800" />
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm space-y-4">
                        <Skeleton className="h-6 w-32 mx-auto" />
                        <Skeleton className="h-20 w-full rounded-[2rem]" />
                        <div className="space-y-4 pt-4 border-l-2 border-indigo-100 ml-4 pl-4">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
