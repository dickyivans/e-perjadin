import { type ReactNode } from "react";
import { type LaporanDinas, uraiButir, uraiTeks } from "@/lib/laporanDinas";
import { KERTAS, Kop, TABEL, tgl } from "../../../pengadaan/[id]/dokumen/Surat";

type Dinas = Parameters<typeof Kop>[0]["dinas"];

const huruf = (n: number) => (n >= 26 ? String.fromCharCode(96 + Math.floor(n / 26)) : "") + String.fromCharCode(97 + (n % 26));
const P = "mb-2 text-justify";

function Daftar({ butir, angka }: { butir: string[]; angka?: boolean }) {
    return (
        <ol className="mb-2 space-y-1">
            {butir.map((b, i) => <li key={i} className="grid grid-cols-[1.9rem_1fr] text-justify"><span>{angka ? i + 1 : huruf(i)})</span><span className="min-w-0 break-words">{b}</span></li>)}
        </ol>
    );
}

/** Subjudul "# " diberi huruf dan isinya menjorok, dengan daftar bernomor angka. */
function Teks({ isi }: { isi: string }) {
    let sub = -1;
    return uraiTeks(isi).map((b, i) => {
        if (b.jenis === "sub") {
            sub++;
            return <h5 key={i} className="mb-1 grid break-after-avoid grid-cols-[1.9rem_1fr] font-bold"><span>{huruf(sub)})</span><span>{b.teks}</span></h5>;
        }
        const kolom = b.jenis === "tabel" ? Math.max(...b.baris.map((x) => x.length)) : 0;
        return (
            <div key={i} className={sub >= 0 && b.jenis !== "tabel" ? "pl-[1.9rem]" : ""}>
                {b.jenis === "paragraf" && <p className={P}>{b.teks}</p>}
                {b.jenis === "daftar" && <Daftar butir={b.butir} angka={sub >= 0} />}
                {b.jenis === "tabel" && (
                    <table className={`${TABEL} mb-3 text-[10.5pt] [&_td]:break-words`}>
                        <thead><tr>{Array.from({ length: kolom }, (_, k) => <th key={k}>{b.baris[0][k]}</th>)}</tr></thead>
                        <tbody>{b.baris.slice(1).map((r, n) => <tr key={n}>{Array.from({ length: kolom }, (_, k) => <td key={k}>{r[k]}</td>)}</tr>)}</tbody>
                    </table>
                )}
            </div>
        );
    });
}

function Bab({ no, judul, children }: { no: string; judul: string; children: ReactNode }) {
    return (
        <section className="mb-3">
            <h3 className="mb-1.5 grid break-after-avoid grid-cols-[1.9rem_1fr] font-bold"><span>{no}.</span>{judul}</h3>
            <div className="pl-[1.9rem]">{children}</div>
        </section>
    );
}

function Sub({ no, judul, children }: { no: number; judul: string; children: ReactNode }) {
    return (
        <section>
            <h4 className="mb-1.5 grid break-after-avoid grid-cols-[1.9rem_1fr] uppercase"><span>{no}.</span>{judul}</h4>
            <div className="pl-[1.9rem]">{children}</div>
        </section>
    );
}

export default function LembarLaporan({ isi, dinas, pelaksana }: { isi: LaporanDinas; dinas: Dinas; pelaksana: { nip: string; nama: string }[] }) {
    let nomor = 0;
    const tujuan = uraiButir(isi.tujuan);
    return (
        <article aria-label="Lembar laporan" className={KERTAS} style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: "12pt" }}>
            <Kop dinas={dinas} />
            <div className="mb-6 text-center font-bold">
                <h2>LAPORAN</h2>
                <p>TENTANG</p>
                <p className="text-balance">{isi.judul.toUpperCase().replace(/\bS\.D\./g, "s.d.")}</p>
            </div>
            <Bab no="A" judul="PENDAHULUAN">
                <Sub no={1} judul="Latar Belakang"><Teks isi={isi.latarBelakang} /></Sub>
                <Sub no={2} judul="Dasar Kegiatan"><Daftar butir={uraiButir(isi.dasar)} /></Sub>
                <Sub no={3} judul="Maksud dan Tujuan">
                    <Teks isi={isi.maksud} />
                    {tujuan.length > 0 && <><p className={`${P} break-after-avoid`}>Adapun tujuan kegiatan ini adalah:</p><Daftar butir={tujuan} angka /></>}
                </Sub>
            </Bab>
            <Bab no="B" judul="KEGIATAN YANG DILAKSANAKAN">
                <p className={P}>Kegiatan dilaksanakan dengan rincian sebagai berikut:</p>
                {isi.kegiatan.map((k, i) => (
                    <div key={i}>
                        <p className="mb-1 break-after-avoid font-bold">{k.tanggal && tgl(k.tanggal, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
                        <Teks isi={k.uraian} />
                    </div>
                ))}
                <Teks isi={isi.catatanKegiatan} />
            </Bab>
            <Bab no="C" judul="HASIL YANG DIPEROLEH">
                {isi.hasil.map((h, i) => h.judul.trim() ? <Sub key={i} no={++nomor} judul={h.judul}><Teks isi={h.isi} /></Sub> : <Teks key={i} isi={h.isi} />)}
            </Bab>
            <Bab no="D" judul="KESIMPULAN"><Daftar butir={uraiButir(isi.kesimpulan)} /></Bab>
            <Bab no="E" judul="RENCANA TINDAK LANJUT"><Daftar butir={uraiButir(isi.tindakLanjut)} /></Bab>
            {/* Penutup ikut pindah halaman bersama tanda tangan */}
            <div className="break-inside-avoid">
            <Bab no="F" judul="PENUTUP"><Teks isi={isi.penutup} /></Bab>
            <div className="mt-8 ml-auto w-[22rem] max-w-full">
                <p>Dibuat di {isi.tempat}</p>
                <p>pada tanggal {tgl(isi.tanggal)}</p>
                <p className="mb-4">Yang Melaksanakan Perjalanan Dinas,</p>
                {pelaksana.map((p) => (
                    <div key={p.nip} className="mb-6 grid break-inside-avoid grid-cols-[1fr_auto] items-end gap-3">
                        <div><p>{p.nama}</p><p>NIP {p.nip}</p></div><span aria-hidden="true">....................</span>
                    </div>
                ))}
            </div>
            </div>
            {isi.foto.length > 0 && (
                <section className="break-before-page pt-4">
                    <h3 className="mb-4 text-center font-bold">DOKUMENTASI KEGIATAN</h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                        {isi.foto.map((f) => (
                            <figure key={f.url} className="break-inside-avoid text-center text-[10.5pt]">
                                {/* eslint-disable-next-line @next/next/no-img-element -- foto sudah diperkecil saat diunggah, tidak perlu optimasi berbayar */}
                                <img src={f.url} alt={f.keterangan || "Dokumentasi kegiatan"} className="aspect-[4/3] w-full object-cover" />
                                <figcaption className="mt-1">{f.keterangan}</figcaption>
                            </figure>
                        ))}
                    </div>
                </section>
            )}
        </article>
    );
}
