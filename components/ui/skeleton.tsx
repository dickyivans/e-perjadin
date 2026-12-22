import { cn } from "@/lib/utils"

/** Satu balok isi yang sedang dimuat. Kilaunya diatur kelas .kerangka di globals.css. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("kerangka block rounded-md", className)} />
}
