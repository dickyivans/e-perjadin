"use client";

import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image, Svg, Polygon } from '@react-pdf/renderer';
import { terbilang } from '@/lib/terbilang';

const styles = StyleSheet.create({
    page: {
        paddingTop: 10,
        paddingBottom: 10,
        paddingHorizontal: 40,
        fontSize: 9,
        fontFamily: 'Helvetica',
        lineHeight: 1.3,
    },
    headerContainer: {
        flexDirection: 'row',
        borderBottom: '2.5 solid black',
        paddingBottom: 5,
        marginBottom: 5,
        alignItems: 'center',
    },
    logo: {
        width: 70,
        height: 70,
        marginRight: 15,
    },
    headerTextWrapper: {
        flex: 1,
        textAlign: 'center',
        marginRight: 60,
    },
    headerTitle1: { fontSize: 12, fontFamily: 'Helvetica-Bold' },
    headerTitle2: { fontSize: 14, fontFamily: 'Helvetica-Bold', marginTop: 2 },
    headerAddress: { fontSize: 8, lineHeight: 1.4, marginTop: 4, fontFamily: 'Helvetica' },
    title: {
        fontSize: 10,
        fontFamily: 'Helvetica-Bold',
        textDecoration: 'underline',
        textAlign: 'center',
        marginBottom: 10,
    },
    row: {
        marginBottom: 5,
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    label: {
        width: 100, // Adjusted for "Untuk pembayaran"
        fontSize: 9,
        fontFamily: 'Helvetica',
    },
    separator: {
        width: 10,
        fontSize: 9,
        fontFamily: 'Helvetica',
    },
    value: {
        flex: 1,
        fontSize: 9,
        fontFamily: 'Helvetica',
        paddingRight: 60,
    },
    signatureSection: {
        marginTop: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    signatureBox: {
        width: '24%',
        alignItems: 'center',
    },
    signatureText: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        marginBottom: 2,
        textAlign: 'center',
    },
    signatureTextblank: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        marginBottom: 2,
        textAlign: 'center',
        color: 'white',
    },
    signatureTextItalic: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        fontStyle: 'italic',
        marginBottom: 2,
        textAlign: 'center',
    },
    signatureBendaharaText: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        marginBottom: 2,
        textAlign: 'left',
    },
    signatureName: {
        fontSize: 9,
        fontFamily: 'Helvetica-Bold',
        marginTop: 60,
        textDecoration: 'underline',
        textAlign: 'center',
    },
    signatureNip: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        textAlign: 'center',
    },
    // Rincian Styles
    rincianContainer: {
        marginLeft: 110, // Indent to align with value
        marginTop: 5,
        marginBottom: 10,
    },
    rincianRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    rincianLabel: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        width: 120,
    },
    rincianCalc: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        flex: 1,
    },
    rincianTotal: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        textAlign: 'right',
        width: 80,
    }
});

export interface KuitansiData {
    nomor: string;
    tahunAnggaran: string;
    kodeRekening: string;
    sudahTerimaDari: string;
    uangSejumlah: number;
    untukPembayaran: string;
    tempat: string;
    tanggal: string;

    rincian?: {
        biayaTambahanList: Array<{  // Changed from single object to array
            label: string;
            jml: number;
            satuan: string;
            harga: number;
            total: number;
        }>;
        penginapan: { jml: number; satuan: string; harga: number; persen?: number; total: number };
        penginapan30?: { jml: number; satuan: string; harga: number; persen?: number; total: number }; // malam tanpa hotel
        transport: { jml: number; satuan: string; harga: number; total: number };
    };

    bendahara: {
        nama: string;
        nip: string;
        pangkatGol: string;
        jabatan: string;
    };
    kepala: {
        nama: string;
        nip: string;
        pangkatGol: string;
    };
    penerima: {
        nama: string;
        nip: string;
        jabatan: string;
        pangkatGol: string;
    };
    pptK?: {
        nama: string;
        nip: string;
        pangkatGol: string;
        jabatan?: string;
    };
    isAggregate?: boolean;
}

interface KuitansiProps {
    items: KuitansiData[];
    kopData?: {
        nama: string;
        alamat?: string | null;
        kodepos?: string | null;
        telp?: string | null;
        faks?: string | null;
        website?: string | null;
        email?: string | null;
    } | null;
}

const formatCurrency = (amount: number) => `Rp ${Math.round(amount).toLocaleString('id-ID')}`;

const RincianRow = ({ number, label, jml, satuan, harga, persen, total }: any) => {
    if (total <= 0) return null;
    return (
        <View style={[styles.rincianRow, { flexDirection: 'row', alignItems: 'center', marginBottom: 2 }]}>
            <Text style={{ fontSize: 9, width: 120 }}>{number ? `${number}. ${label}` : label}</Text>
            <Text style={{ fontSize: 9, width: 35, textAlign: 'right', fontWeight: 'bold' }}>{jml}</Text>
            <Text style={{ fontSize: 9, width: 30, textAlign: 'left', paddingLeft: 2, fontWeight: 'bold' }}>{satuan}</Text>
            <Text style={{ fontSize: 9, width: 10, textAlign: 'center', fontWeight: 'bold' }}>x</Text>
            <Text style={{ fontSize: 9, width: 20, textAlign: 'center', fontWeight: 'bold' }}>Rp</Text>
            <Text style={{ fontSize: 9, width: 30, textAlign: 'left', fontWeight: 'bold' }}>{Math.round(harga).toLocaleString('id-ID')}</Text>
            <Text style={{ fontSize: 9, width: 30, textAlign: 'center', fontWeight: 'bold' }}>{persen ? `${persen}%` : ''}</Text>
            <Text style={{ fontSize: 9, width: 10, textAlign: 'center', fontWeight: 'bold' }}>=</Text>
            <Text style={{ fontSize: 9, width: 20, textAlign: 'center', fontWeight: 'bold' }}>Rp</Text>
            <Text style={{ fontSize: 9, flex: 1, textAlign: 'right', fontWeight: 'bold' }}>{Math.round(total).toLocaleString('id-ID')}</Text>
        </View>
    );
};

export const KuitansiDocument = ({ items, kopData }: KuitansiProps) => {
    // Bagi items menjadi kelompok 2
    const chunks: KuitansiData[][] = [];
    for (let i = 0; i < items.length; i += 2) {
        chunks.push(items.slice(i, i + 2));
    }

    return (
        <Document>
            {chunks.map((chunk, pageIndex) => (
                <Page key={pageIndex} size="FOLIO" style={styles.page}>
                    {chunk.map((data, index) => (
                        <View key={index} wrap={false}>
                            {/* KOP SURAT */}
                            <View style={styles.headerContainer}>
                                <Image src="/logo-sgu.png" style={styles.logo} />
                                <View style={styles.headerTextWrapper}>
                                    <Text style={styles.headerTitle1}>PEMERINTAH KABUPATEN SANGGAU</Text>
                                    <Text style={styles.headerTitle2}>{kopData?.nama?.toUpperCase() || "PERANGKAT DAERAH"}</Text>
                                    <Text style={styles.headerAddress}>
                                        {kopData?.alamat || "Alamat belum diatur"}
                                        {kopData?.kodepos ? ` Kode Pos ${kopData.kodepos}` : ""} {'\n'}
                                        {kopData?.telp ? `Telp: ${kopData.telp} ` : ""}{kopData?.faks ? `Faks: ${kopData.faks}` : ""} {'\n'}
                                        {kopData?.website ? `Laman: ${kopData.website} ` : ""}{kopData?.email ? `Email: ${kopData.email}` : ""}
                                    </Text>
                                </View>
                            </View>

                            <Text style={styles.title}>
                                BUKTI PEMBAYARAN
                            </Text>

                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                                <View style={{ flexDirection: 'row' }}>
                                    <Text style={{ fontSize: 9 }}>NOMOR</Text>
                                    <View style={{ flexDirection: 'row' }}>
                                        <Text style={{ fontSize: 9, marginLeft: 5 }}>:</Text>
                                        <Text style={{ fontSize: 9, paddingLeft: 25 }}> {data.nomor}</Text>
                                        <Text style={{ fontSize: 9 }}> / {data.tahunAnggaran}</Text>
                                    </View>
                                </View>
                                <View>
                                    <Text style={{ fontSize: 9 }}>Kode Rekening : {data.kodeRekening}</Text>
                                </View>
                            </View>

                            <View style={{ marginTop: 10 }}>
                                <View style={styles.row}>
                                    <Text style={styles.label}>Sudah terima dari</Text>
                                    <Text style={styles.separator}>:</Text>
                                    <Text style={styles.value}>{data.sudahTerimaDari}</Text>
                                </View>

                                {/* Banyaknya uang - jajar genjang */}
                                <View style={[styles.row, { alignItems: 'center' }]}>
                                    <Text style={styles.label}>Banyaknya uang</Text>
                                    <Text style={styles.separator}>:</Text>
                                    {(() => {
                                        const teks = `${terbilang(Math.round(Number(data.uangSejumlah))).trim()} Rupiah`;
                                        // Tinggi tetap (2 kuitansi per halaman); teks panjang diperkecil agar muat satu baris
                                        const h = 30;
                                        const fontSize = teks.length > 80 ? 7 : teks.length > 65 ? 8 : 9;
                                        return (
                                            <View style={{ flex: 1, paddingRight: 20 }}>
                                                <View style={{ height: h, position: 'relative' }}>
                                                    <Svg width="100%" height={h} viewBox={`0 0 400 ${h}`} preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0 }}>
                                                        <Polygon points={`20,0 400,0 380,${h} 0,${h}`} fill="none" stroke="black" strokeWidth="2" />
                                                    </Svg>
                                                    <Text style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, fontFamily: 'Helvetica-BoldOblique', fontSize, textAlign: 'center', paddingTop: (h - fontSize) / 2, paddingHorizontal: 24 }}>
                                                        {teks}
                                                    </Text>
                                                </View>
                                            </View>
                                        );
                                    })()}
                                </View>

                                <View style={styles.row}>
                                    <Text style={styles.label}>Untuk pembayaran</Text>
                                    <Text style={styles.separator}>:</Text>
                                    <Text style={styles.value}>{data.untukPembayaran}
                                        {data.rincian && !data.isAggregate && (<Text style={{ fontSize: 9, marginBottom: 2 }}> dengan rincian :</Text>)}
                                    </Text>
                                </View>

                                {/* RINCIAN - hidden for aggregate receipts */}
                                {data.rincian && !data.isAggregate && (() => {
                                    let nextNumber = data.rincian.biayaTambahanList.length;
                                    const penginapanNumber = data.rincian.penginapan.total > 0 ? ++nextNumber : 0;
                                    const adaHotel = data.rincian.penginapan.total > 0;
                                    // Ada hotel: malam tanpa hotel jadi sub-baris dari "Uang Penginapan" (tanpa nomor)
                                    const penginapan30Number = !adaHotel && (data.rincian.penginapan30?.total ?? 0) > 0 ? ++nextNumber : 0;
                                    const transportNumber = ++nextNumber;
                                    return (
                                        <View style={{ marginLeft: 110, marginRight: 70, marginBottom: 5 }}>
                                            {data.rincian.biayaTambahanList.map((item, idx) => (
                                                <RincianRow
                                                    key={`biaya-${idx}`}
                                                    number={(idx + 1).toString()}
                                                    label={item.label}
                                                    jml={item.jml}
                                                    satuan={item.satuan}
                                                    harga={item.harga}
                                                    total={item.total}
                                                />
                                            ))}

                                            <RincianRow
                                                number={penginapanNumber.toString()}
                                                label="Uang Penginapan"
                                                {...data.rincian.penginapan}
                                            />
                                            {data.rincian.penginapan30 && (
                                                <RincianRow
                                                    number={adaHotel ? "" : penginapan30Number.toString()}
                                                    label={adaHotel ? "" : "Uang Penginapan"}
                                                    {...data.rincian.penginapan30}
                                                />
                                            )}
                                            <RincianRow
                                                number={transportNumber.toString()}
                                                label="Uang Transportasi"
                                                {...data.rincian.transport}
                                            />

                                            <View style={{ borderTop: 2, borderColor: '#000', marginTop: 2, paddingTop: 2, flexDirection: 'row', alignItems: 'center' }}>
                                                {/* spacer agar = Rp sejajar dengan baris di atas */}
                                                <Text style={{ fontSize: 9, flex: 1 }}></Text>
                                                <Text style={{ fontSize: 9, width: 19, textAlign: 'right', fontWeight: 'bold' }}>=</Text>
                                                <Text style={{ fontSize: 9, width: 19, textAlign: 'right', fontWeight: 'bold', paddingRight: 1 }}>Rp</Text>
                                                <Text style={{ fontSize: 9, width: 50, textAlign: 'right', fontWeight: 'bold' }}>
                                                    {Number(data.uangSejumlah).toLocaleString('id-ID')}
                                                </Text>
                                            </View>
                                        </View>
                                    );
                                })()}

                                {/* Jumlah - jajar genjang */}
                                <View style={[styles.row, { alignItems: 'center' }]}>
                                    <Text style={styles.label}>Jumlah</Text>
                                    <Text style={styles.separator}>:</Text>
                                    <View style={{ flex: 1, paddingRight: 200 }}>
                                        <View style={{ height: 30, position: 'relative' }}>
                                            <Svg width="100%" height="30" viewBox="0 0 400 30" style={{ position: 'absolute', top: 0, left: 0 }}>
                                                <Polygon points="20,0 400,0 380,30 0,30" fill="none" stroke="black" strokeWidth="2" />
                                            </Svg>
                                            <Text style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, fontFamily: 'Helvetica-BoldOblique', fontSize: 9, textAlign: 'center', paddingTop: 9 }}>
                                                Rp. {Number(data.uangSejumlah).toLocaleString('id-ID')},-
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>

                            {/* TANDA TANGAN */}
                            <View style={styles.signatureSection}>
                                <View style={[styles.signatureBox, { alignItems: 'flex-start' }]}>
                                    <Text style={styles.signatureBendaharaText}>LUNAS DIBAYAR <Text style={[{ marginLeft: 20 }]}> :</Text></Text>
                                    <Text style={styles.signatureBendaharaText}>Tgl.</Text>
                                    <Text style={styles.signatureBendaharaText}>Bendahara Pengeluaran</Text>
                                    <View style={{ width: '100%', alignItems: 'center' }}>
                                        <Text style={styles.signatureName}>{data.bendahara.nama}</Text>
                                        <Text style={styles.signatureNip}>{data.bendahara.pangkatGol}</Text>
                                        <Text style={styles.signatureNip}>NIP. {data.bendahara.nip}</Text>
                                    </View>
                                </View>

                                <View style={styles.signatureBox}>
                                    <Text style={styles.signatureTextblank}>aaa</Text>
                                    <Text style={styles.signatureTextItalic}>Mengetahui / Setuju Dibayar :</Text>
                                    <Text style={styles.signatureText}>Kepala Perangkat Daerah</Text>
                                    <Text style={styles.signatureName}>{data.kepala.nama}</Text>
                                    <Text style={styles.signatureNip}>{data.kepala.pangkatGol}</Text>
                                    <Text style={styles.signatureNip}>NIP. {data.kepala.nip}</Text>
                                </View>

                                {data.pptK && !data.isAggregate && (
                                    <View style={styles.signatureBox}>
                                        <Text style={styles.signatureTextblank}>aaa</Text>
                                        <Text style={styles.signatureText}>Pejabat Pelaksana Teknis</Text>
                                        <Text style={[styles.signatureText]}>Kegiatan,</Text>
                                        <Text style={styles.signatureName}>{data.pptK.nama}</Text>
                                        <Text style={styles.signatureNip}>{data.pptK.pangkatGol}</Text>
                                        <Text style={styles.signatureNip}>NIP. {data.pptK.nip}</Text>
                                    </View>
                                )}

                                <View style={styles.signatureBox}>
                                    <Text style={styles.signatureTextblank}>aaa</Text>
                                    <Text style={styles.signatureText}>{data.tempat}, {data.tanggal}</Text>
                                    <Text style={styles.signatureText}>Yang Menerima,</Text>
                                    <Text style={[styles.signatureName, { marginTop: 60 }]}>{data.penerima.nama}</Text>
                                    <Text style={styles.signatureNip}>{data.penerima.pangkatGol}</Text>
                                    {data.penerima.nip ? <Text style={styles.signatureNip}>NIP. {data.penerima.nip}</Text> : null}
                                </View>
                            </View>

                            {/* Garis pemisah antar kwitansi dalam satu halaman */}
                            {index === 0 && chunk.length === 2 && (
                                <View style={{ borderBottom: '1 dashed black', marginVertical: 10 }} />
                            )}
                        </View>
                    ))}
                </Page>
            ))}
        </Document>
    );
};