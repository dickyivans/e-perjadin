import type { LucideIcon } from "lucide-react";

/** Judul bagian Ringkasan beserta angka utamanya. */
export default function Strip({ id, icon: Icon, judul, metrik }: { id: string; icon: LucideIcon; judul: string; metrik: [string, string | number][] }) {
    return (
        // Menurut lebar kartunya, bukan layar, karena kartu ini juga dipakai setengah lebar
        <div className="@container rounded-lg bg-white"><div className="flex flex-col gap-4 px-5 py-4 @4xl:flex-row @4xl:items-center">
            <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-white" aria-hidden="true"><Icon className="size-[18px]" /></span>
                <h2 id={id} className="text-base font-semibold text-slate-900">{judul}</h2>
            </div>
            <dl className="flex flex-wrap gap-x-6 gap-y-2 @4xl:ml-auto @4xl:gap-x-0 @4xl:divide-x @4xl:divide-slate-200">
                {metrik.map(([label, nilai]) => (
                    <div key={label} className="flex items-baseline gap-2 @4xl:px-5 @4xl:last:pr-0">
                        <dt className="text-xs text-slate-600">{label}</dt>
                        <dd className="whitespace-nowrap text-lg font-bold tabular-nums text-slate-900">{nilai}</dd>
                    </div>
                ))}
            </dl>
        </div></div>
    );
}
