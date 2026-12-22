import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import DashboardShell from "./DashboardShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const session = await getSession();
    if (!session) redirect("/login?expired=1");

    return (
        <DashboardShell
            versi={new Date().getTime()}
            ringkasAwal={(await cookies()).get("sidebar")?.value === "ringkas"}
            user={{
                nip: session.nip,
                nama: session.nama,
                jabatan: session.jabatan,
                role: session.role,
                unitKerja: session.perangkatDaerah.nama,
            }}
        >
            {children}
        </DashboardShell>
    );
}
