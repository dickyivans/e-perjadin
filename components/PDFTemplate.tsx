"use client";

import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: {
        padding: 30,
        fontSize: 10,
        fontFamily: 'Times-Roman',
        lineHeight: 1.3,
    },
    // Container Kop Surat
    headerContainer: {
        flexDirection: 'row',
        borderBottom: '2 solid black',
        paddingBottom: 5,
        marginBottom: 10,
        alignItems: 'center', // Menyeimbangkan logo dan teks secara vertikal
    },
    // Style untuk Logo
    logo: {
        width: 70,
        height: 70, // Sesuaikan proporsi logo Kabupaten Sanggau
        marginRight: 10,
    },
    // Pembungkus Teks Kop Surat
    headerTextWrapper: {
        flex: 1,
        textAlign: 'center',
        marginRight: 60, // Margin kanan agar teks tetap di tengah (offset lebar logo)
        fontFamily: 'Helvetica'
    },
    headerTitle1: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    headerTitle2: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    headerAddress: {
        fontSize: 8,
        lineHeight: 1.5
    },
    headerRightSection: {
        alignSelf: 'flex-end',
        marginBottom: 5,
    },
    headerRightRow: {
        flexDirection: 'row',
        marginBottom: 1,
    },
    headerRightLabel: {
        width: 70,
        fontSize: 9,
        fontFamily: 'Times-Roman',
    },
    headerRightValue: {
        fontSize: 9,
        fontFamily: 'Times-Roman',
    },
    title: {
        fontSize: 11,
        fontFamily: 'Times-Bold',
        textDecoration: 'underline',
        textAlign: 'center',
        marginBottom: 8,
        marginTop: 5,
    },
    table: {
        display: 'flex',
        width: 'auto',
        borderStyle: 'solid',
        borderWidth: 1,
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        minHeight: 20,
    },
    tableRowLast: {
        flexDirection: 'row',
        minHeight: 20,
    },
    tableColIndex: {
        width: '5%',
        borderRightWidth: 1,
        borderRightColor: '#000',
        padding: 3,
        justifyContent: 'flex-start',
        alignItems: 'center',
    },
    tableColLabel: {
        width: '42%',
        borderRightWidth: 1,
        borderRightColor: '#000',
        padding: 4,
        justifyContent: 'flex-start',
    },
    tableColValue: {
        width: '53%',
        padding: 4,
        justifyContent: 'flex-start',
    },
    tableColValueSplit: {
        width: '26.5%',
        borderRightWidth: 1,
        borderRightColor: '#000',
        padding: 4,
        justifyContent: 'flex-start',
    },
    tableText: {
        fontSize: 9,
        fontFamily: 'Times-Roman',
        lineHeight: 1.3,
    },
    signatureSection: {
        marginTop: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    signatureBox: {
        width: '48%',
        alignItems: 'center',
    },
    signatureText: {
        fontSize: 9,
        fontFamily: 'Times-Roman',
        textAlign: 'center',
        marginBottom: 2,
    },
    signatureName: {
        fontSize: 9,
        fontFamily: 'Times-Bold',
        textDecoration: 'underline',
        marginTop: 50,
        marginBottom: 2,
    },
});

interface SPDProps {
    data: {
        nomor: string;
        lembarKe: string;
        pegawai: Array<{
            nama: string;
            nip: string;
            jabatan: string;
            pangkat: string;
            golongan: string;
            tingkatBiaya: string;
        }>;
        tujuan: string;
        tempatBerangkat: string;
        tanggalBerangkat: string;
        tanggalKembali: string;
        lamanya: string;
        maksud: string;
        alatAngkut: string;
        instansi: string;
        akun: string;
    };
}

export const SPDDocument = ({ data }: SPDProps) => (
    <Document>
        <Page size="FOLIO" style={styles.page}>
            {/* KOP SURAT */}
            {/* KOP SURAT DENGAN LOGO */}
            <View style={styles.headerContainer}>
                {/* Pastikan file ada di /public/logo-sgu.png */}
                <Image
                    src="/logo-sgu.png"
                    style={styles.logo}
                />

                <View style={styles.headerTextWrapper}>
                    <Text style={styles.headerTitle1}>PEMERINTAH KABUPATEN SANGGAU</Text>
                    <Text style={styles.headerTitle2}>DINAS KOMUNIKASI DAN INFORMATIKA</Text>
                    <Text style={styles.headerAddress}>
                        Jalan Jend. Sudirman No.10 Sanggau Kode Pos 78512 {'\n'}
                        Telepon: (0564) 2020984 Faks: (0564) 2020984 {'\n'}
                        Laman diskominfo.sanggau.go.id, Pos-el diskominfo@mail.sanggau.go.id
                    </Text>
                </View>
            </View>

            <View style={{ alignSelf: 'flex-end', marginBottom: 5 }}>
                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                    <Text style={{ width: 60, fontSize: 10, lineHeight: 1.2 }}>Lembar</Text>
                    <Text style={{ fontSize: 10, lineHeight: 1.2 }}>:</Text>
                </View>

                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                    <Text style={{ width: 60, fontSize: 10, lineHeight: 1.2 }}>Kode No.</Text>
                    <Text style={{ fontSize: 10, lineHeight: 1.2 }}>: 000.1.2.3</Text>
                </View>

                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                    <Text style={{ width: 60, fontSize: 10, lineHeight: 1.2 }}>Nomor</Text>
                    <Text style={{ fontSize: 10, lineHeight: 1.2 }}>:      /DISKOMINFO-SP</Text>
                </View>
            </View>

            {/* TITLE */}
            <Text style={styles.title}>LEMBAR PERJALANAN DINAS (SPD)</Text>

            {/* TABEL */}
            <View style={styles.table}>
                {/* BARIS 1 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>1</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Pejabat Berwenang yang memberi tugas</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}></Text>
                    </View>
                </View>

                {/* BARIS 2 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>2</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Nama/NIP Pegawai yang melaksanakan Perjalanan Dinas</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        {data.pegawai.map((pegawai, index) => (
                            <Text key={index} style={[styles.tableText, { marginBottom: index < data.pegawai.length - 1 ? 4 : 0 }]}>
                                {index + 1}  {pegawai.nama} / NIP. {pegawai.nip}
                            </Text>
                        ))}
                    </View>
                </View>

                {/* BARIS 3 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>3</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>a. Jabatan, Pangkat dan Golongan</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>b. Tingkat Biaya Perjalanan Dinas</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        {data.pegawai.map((pegawai, index) => (
                            <View key={index} style={{ marginBottom: index < data.pegawai.length - 1 ? 6 : 0 }}>
                                <Text style={styles.tableText}>
                                    {index + 1}.  a. {pegawai.jabatan} / {pegawai.pangkat} ({pegawai.golongan})
                                </Text>
                                <Text style={[styles.tableText, { marginTop: 2, paddingLeft: 11 }]}>
                                    b. {pegawai.tingkatBiaya}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* BARIS 4 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>4</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Maksud Perjalanan Dinas</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}>{data.maksud}</Text>
                    </View>
                </View>

                {/* BARIS 5 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>5</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Alat angkut yang dipergunakan</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}>{data.alatAngkut}</Text>
                    </View>
                </View>

                {/* BARIS 6 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>6</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>a. Tempat berangkat</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>b. Tempat tujuan</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}>a. {data.tempatBerangkat}</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>b. {data.tujuan}</Text>
                    </View>
                </View>

                {/* BARIS 7 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>7</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>a. Lamanya Perjalanan Dinas</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>b. Tanggal berangkat</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>c. Tanggal harus kembali/tiba di tempat baru *)</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}>a. {data.lamanya}</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>b. {data.tanggalBerangkat}</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>c. {data.tanggalKembali}</Text>
                    </View>
                </View>

                {/* BARIS 8 - Pengikut dengan 2 kolom */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>8</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Pengikut  :</Text>
                    </View>
                    <View style={{ width: '53%', flexDirection: 'row' }}>
                        <View style={styles.tableColValueSplit}>
                            <Text style={[styles.tableText, { fontFamily: 'Times-Bold', textAlign: 'center' }]}>Tanggal Lahir</Text>
                        </View>
                        <View style={{ width: '26.5%', padding: 4 }}>
                            <Text style={[styles.tableText, { fontFamily: 'Times-Bold', textAlign: 'center' }]}>Keterangan</Text>
                        </View>
                    </View>
                </View>

                {/* BARIS 8 - Pengikut dengan 2 kolom */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}></Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        {[1, 2, 3, 4].map((num) => (
                            <Text key={num} style={[styles.tableText, { marginTop: num === 1 ? 3 : 8 }]}>
                                {num}.
                            </Text>
                        ))}
                    </View>
                    <View style={{ width: '53%', flexDirection: 'row' }}>
                        <View style={styles.tableColValueSplit}>
                            <Text style={[styles.tableText, { fontFamily: 'Times-Bold', textAlign: 'center' }]}></Text>
                        </View>
                        <View style={{ width: '26.5%', padding: 4 }}>
                            <Text style={[styles.tableText, { fontFamily: 'Times-Bold', textAlign: 'center' }]}></Text>
                        </View>
                    </View>
                </View>

                {/* BARIS 9 */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>9</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Pembebanan Anggaran</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>a. Instansi</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>b. Akun/Kode Rekening</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={[styles.tableText, { marginTop: 15 }]}>{data.instansi}</Text>
                        <Text style={[styles.tableText, { marginTop: 3 }]}>{data.akun}</Text>
                    </View>
                </View>

                {/* BARIS 10 */}
                <View style={styles.tableRowLast}>
                    <View style={styles.tableColIndex}>
                        <Text style={styles.tableText}>10</Text>
                    </View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Keterangan lain-lain</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}></Text>
                    </View>
                </View>
            </View>

            {/* TANDA TANGAN */}
            <View style={{ marginTop: 20, alignItems: 'flex-end' }}>
                <View style={{ width: '50%', alignItems: 'flex-start' }}>
                    <Text style={styles.signatureText}>Dikeluarkan di Sanggau</Text>
                    <Text style={styles.signatureText}>Tanggal       Januari 2026</Text>
                    <Text style={[styles.signatureText, { marginTop: 5, textTransform: 'uppercase' }]}>KEPALA DINAS KOMUNIKASI DAN INFORMATIKA</Text>
                    <Text style={[styles.signatureText, { textTransform: 'uppercase' }]}>KABUPATEN SANGGAU</Text>

                    <Text style={[styles.signatureName, { marginTop: 40 }]}>JONI IRWANTO</Text>
                    <Text style={styles.signatureText}>Pembina Utama Muda</Text>
                    <Text style={styles.signatureText}>NIP. 197306061992021001</Text>
                </View>
            </View>
        </Page>
    </Document>
);