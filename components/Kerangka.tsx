import { Skeleton } from "@/components/ui/skeleton";

// Tampilan selama halaman dimuat. Bentuknya mengikuti halaman aslinya supaya isi tidak melompat saat datang.

function Bungkus({ children, className = "max-w-7xl" }: { children: React.ReactNode; className?: string }) {
    return (
        <div role="status" className={`mx-auto space-y-4 ${className}`}>
            <span className="sr-only">Memuat halaman</span>
            {children}
        </div>
    );
}

function Judul({ judul, ket }: { judul?: string; ket?: string }) {
    if (!judul) return <div className="space-y-2 py-1"><Skeleton className="h-6 w-72 max-w-full" /><Skeleton className="h-4 w-48" /></div>;
    return (
        <div>
            <h1 className="text-xl font-bold text-slate-900">{judul}</h1>
            {ket && <p className="text-sm text-slate-600">{ket}</p>}
        </div>
    );
}

const lebar = ["w-4/5", "w-3/5", "w-11/12", "w-2/3", "w-3/4"];

/** Baris tabel, untuk <tbody> halaman yang mengambil datanya sendiri. */
export function BarisKerangka({ kolom, baris = 6 }: { kolom: number; baris?: number }) {
    return Array.from({ length: baris }, (_, i) => (
        <tr key={i} className="border-t border-slate-100">
            {Array.from({ length: kolom }, (_, j) => (
                <td key={j} className="px-5 py-4">
                    {i + j === 0 && <span role="status" className="sr-only">Memuat data</span>}
                    <Skeleton className={`h-4 ${lebar[(i + j * 2) % lebar.length]}`} />
                    {j === 0 && <Skeleton className="mt-2 h-3 w-2/5" />}
                </td>
            ))}
        </tr>
    ));
}

function Tabel({ kolom = 5 }: { kolom?: number }) {
    return (
        <div className="overflow-hidden rounded-lg bg-white">
            <table className="w-full table-fixed">
                <tbody><BarisKerangka kolom={kolom} /></tbody>
            </table>
        </div>
    );
}

/** Halaman daftar: judul, saringan, lalu tabel. */
export function KerangkaDaftar({ judul, ket, kolom, className }: { judul: string; ket?: string; kolom?: number; className?: string }) {
    return (
        <Bungkus className={className}>
            <Judul judul={judul} ket={ket} />
            <div className="grid gap-3 rounded-lg bg-white p-4 md:grid-cols-[8rem_1fr_7rem]">
                <Skeleton className="h-11" /><Skeleton className="h-11" /><Skeleton className="h-11" />
            </div>
            <Tabel kolom={kolom} />
        </Bungkus>
    );
}

function Isian({ jumlah }: { jumlah: number }) {
    return Array.from({ length: jumlah }, (_, i) => (
        <div key={i} className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-11" /></div>
    ));
}

/** Halaman satu data atau satu formulir. */
export function KerangkaRincian({ judul, ket, className = "max-w-4xl" }: { judul?: string; ket?: string; className?: string }) {
    return (
        <Bungkus className={className}>
            <Judul judul={judul} ket={ket} />
            <div className="grid gap-x-6 gap-y-5 rounded-lg bg-white p-5 sm:grid-cols-2"><Isian jumlah={6} /></div>
            <div className="space-y-3 rounded-lg bg-white p-5">
                <Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-11/12" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-5/6" />
            </div>
        </Bungkus>
    );
}

/** Formulir perjalanan dinas: tiga kolom dan bilah simpan. */
export function KerangkaPengajuan({ judul }: { judul: string }) {
    return (
        <Bungkus className="max-w-[100rem]">
            <div className="flex h-12 items-center gap-4"><Skeleton className="size-11" /><h1 className="text-xl font-bold text-slate-900">{judul}</h1></div>
            <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                {["Anggaran", "Perjalanan", "Pelaksana dan pejabat"].map((nama, i) => (
                    <div key={nama} className={`space-y-4 rounded-lg bg-white p-5 ${i === 2 ? "md:col-span-2 xl:col-span-1" : ""}`}>
                        <h2 className="text-base font-semibold text-slate-900">{nama}</h2>
                        <Isian jumlah={[5, 4, 3][i]} />
                    </div>
                ))}
            </div>
        </Bungkus>
    );
}

/** Lembar cetak A4. */
export function KerangkaSurat({ judul }: { judul?: string }) {
    return (
        <Bungkus className="max-w-4xl">
            <Judul judul={judul} />
            <div className="space-y-8 rounded-lg bg-white p-8 sm:p-12">
                <div className="flex flex-col items-center gap-3 border-b border-slate-200 pb-6"><Skeleton className="h-5 w-64 max-w-full" /><Skeleton className="h-4 w-80 max-w-full" /></div>
                <div className="space-y-3">{lebar.concat(lebar).map((l, i) => <Skeleton key={i} className={`h-4 ${l}`} />)}</div>
                <div className="flex justify-between pt-6"><Skeleton className="h-16 w-36" /><Skeleton className="h-16 w-36" /></div>
            </div>
        </Bungkus>
    );
}

function KepalaBagian() {
    return <div className="flex items-center gap-3 rounded-lg bg-white px-5 py-4"><Skeleton className="size-9" /><Skeleton className="h-5 w-32" /><Skeleton className="ml-auto h-6 w-2/5" /></div>;
}

const batang = ["h-2/5", "h-3/5", "h-1/2", "h-4/5", "h-2/3", "h-1/3", "h-3/4", "h-1/2", "h-3/5", "h-2/5", "h-2/3", "h-1/2"];

function Grafik({ className = "" }: { className?: string }) {
    return (
        <div className={`rounded-lg bg-white p-5 ${className}`}>
            <Skeleton className="h-5 w-48 max-w-full" />
            <div className="mt-5 flex h-44 items-end justify-between gap-2">{batang.map((t, i) => <Skeleton key={i} className={`w-full max-w-6 rounded-b-none rounded-t-lg ${t}`} />)}</div>
        </div>
    );
}

/** Bagian bawah Ringkasan: rencana kas, pengadaan, SPJ, kinerja. */
export function KerangkaKeuangan() {
    return (
        <div role="status" className="space-y-4">
            <span className="sr-only">Memuat rencana kas, pengadaan, SPJ, dan kinerja</span>
            <Grafik />
            <div className="grid gap-4 lg:grid-cols-2"><KepalaBagian /><KepalaBagian /></div>
            <Tabel kolom={4} />
        </div>
    );
}

export function KerangkaRingkasan() {
    return (
        <Bungkus>
            <Skeleton className="h-7 w-56" />
            <KepalaBagian />
            <div className="grid gap-4 lg:grid-cols-5">
                <div className="space-y-5 rounded-lg bg-white p-5 lg:col-span-3">
                    <Skeleton className="h-5 w-40" />
                    {lebar.slice(0, 4).map((l, i) => <div key={i} className="space-y-2"><Skeleton className={`h-4 ${l}`} /><Skeleton className="h-3 w-1/3" /></div>)}
                </div>
                <Grafik className="lg:col-span-2" />
            </div>
            <KepalaBagian />
        </Bungkus>
    );
}
