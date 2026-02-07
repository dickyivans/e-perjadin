"use client";

import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: {
        paddingTop: 20,
        paddingBottom: 30,
        paddingHorizontal: 40,
        fontSize: 10,
        fontFamily: 'Times-Roman',
        lineHeight: 1.3,
    },
    headerContainer: {
        flexDirection: 'row',
        borderBottom: '2.5 solid black',
        paddingBottom: 5,
        marginBottom: 10,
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
        fontSize: 11,
        fontFamily: 'Times-Bold',
        textDecoration: 'underline',
        textAlign: 'center',
        marginBottom: 8,
        marginTop: 5,
    },
    table: { display: 'flex', width: 'auto', borderStyle: 'solid', borderWidth: 1 },
    tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#000', minHeight: 22 },
    tableRowLast: { flexDirection: 'row', minHeight: 22 },
    tableColIndex: { width: '5%', borderRightWidth: 1, borderRightColor: '#000', padding: 4, alignItems: 'center' },
    tableColLabel: { width: '42%', borderRightWidth: 1, borderRightColor: '#000', padding: 5 },
    tableColValue: { width: '53%', padding: 5 },
    tableText: { fontSize: 9, fontFamily: 'Times-Roman', lineHeight: 1.3 },
    signatureSection: { marginTop: 20, flexDirection: 'row', justifyContent: 'flex-end' },
    signatureBox: { width: '50%', alignItems: 'flex-start', paddingLeft: 20 },
    signatureText: { fontSize: 10, fontFamily: 'Times-Roman' },
    signatureName: { fontSize: 12, fontFamily: 'Times-Bold', marginTop: 45 },
    tableColMerged: {
        width: '47%',
        borderRightWidth: 1,
        borderRightColor: '#000',
        padding: 5,
        flexDirection: 'row'
    },
});

interface DetailPerjalanan {
    tiba: string;
    tanggalTiba: string;
    berangkatDari: string;
    berangkatKe: string;
    tanggalBerangkat: string;
}

interface SPDProps {
    data: {
        nomor: string;
        kodeSurat: string;
        lembarKe: string;
        pegawai: Array<{
            nama: string;
            nip: string;
            jabatan: string;
            pangkatGol: string;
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
        tanggalDikeluarkan: string;
        penandatangan: {
            nama: string;
            nip: string;
            jabatan: string;
            pangkatGol: string;
        };
        detailPerjalanan: DetailPerjalanan[];
    };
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

export const SPDDocument = ({ data, kopData }: SPDProps) => (
    <Document>
        <Page size="FOLIO" style={styles.page}>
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

            {/* Info Nomor di pojok kanan atas */}
            <View style={{ alignSelf: 'flex-end', marginBottom: 5 }}>
                <View style={{ flexDirection: 'row' }}>
                    <Text style={{ width: 60, fontSize: 9 }}>Lembar</Text>
                    <Text style={{ fontSize: 9 }}>: {data.lembarKe}</Text>
                </View>
                <View style={{ flexDirection: 'row' }}>
                    <Text style={{ width: 60, fontSize: 9 }}>Kode No.</Text>
                    <Text style={{ fontSize: 9 }}>: 000.1.2.3</Text>
                </View>
                <View style={{ flexDirection: 'row' }}>
                    <Text style={{ width: 60, fontSize: 9 }}>Nomor</Text>
                    <View style={{ flexDirection: 'row' }}>
                        <Text style={{ fontSize: 9 }}>:</Text>
                        <Text style={{ fontSize: 9, paddingLeft: 25 }}> {data.nomor}</Text>
                    </View>
                </View>
            </View>

            <Text style={styles.title}>SURAT PERJALANAN DINAS (SPD)</Text>

            <View style={styles.table}>
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>1</Text></View>
                    <View style={styles.tableColLabel}><Text style={styles.tableText}>Pejabat Berwenang yang memberi tugas</Text></View>
                    <View style={styles.tableColValue}><Text style={styles.tableText}>Kepala {kopData?.nama || ""}</Text></View>
                </View>

                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>2</Text></View>
                    <View style={styles.tableColLabel}><Text style={styles.tableText}>Nama/NIP Pegawai yang ditugaskan</Text></View>
                    <View style={styles.tableColValue}>
                        {data.pegawai.map((p, i) => (
                            <Text key={i} style={styles.tableText}>{i + 1}. {p.nama} / NIP. {p.nip}</Text>
                        ))}
                    </View>
                </View>

                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>3</Text></View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>a. Jabatan, Pangkat dan Golongan</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>b. Tingkat Biaya Perjalanan Dinas</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        {data.pegawai.map((p, i) => (
                            <View key={i} style={{ marginBottom: 4 }}>
                                <Text style={styles.tableText}>{i + 1}. a. {p.jabatan} / {p.pangkatGol}</Text>
                                <Text style={[styles.tableText, { paddingLeft: 9 }]}>b. {p.tingkatBiaya}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>4</Text></View>
                    <View style={styles.tableColLabel}><Text style={styles.tableText}>Maksud Perjalanan Dinas</Text></View>
                    <View style={styles.tableColValue}><Text style={styles.tableText}>{data.maksud}</Text></View>
                </View>

                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>5</Text></View>
                    <View style={styles.tableColLabel}><Text style={styles.tableText}>Alat angkut yang dipergunakan</Text></View>
                    <View style={styles.tableColValue}><Text style={styles.tableText}>{data.alatAngkut}</Text></View>
                </View>

                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>6</Text></View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>a. Tempat berangkat</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>b. Tempat tujuan</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}>a. {data.tempatBerangkat}</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>b. {data.tujuan}</Text>
                    </View>
                </View>

                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>7</Text></View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>a. Lamanya Perjalanan Dinas</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>b. Tanggal berangkat</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>c. Tanggal harus kembali/tiba di tempat baru *)</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={styles.tableText}>a. {data.lamanya}</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>b. {data.tanggalBerangkat}</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>c. {data.tanggalKembali}</Text>
                    </View>
                </View>

                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>8</Text></View>
                    <View style={styles.tableColLabel}>
                        <Text style={styles.tableText}>Pembebanan Anggaran</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>a. Instansi</Text>
                        <Text style={[styles.tableText, { marginTop: 4 }]}>b. Akun/Kode Rekening</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={[styles.tableText, { marginTop: 15 }]}>a. {data.instansi}</Text>
                        <Text style={[styles.tableText, { marginTop: 4, fontFamily: 'Times-Bold' }]}>b. {data.akun}</Text>
                    </View>
                </View>

                <View style={styles.tableRowLast}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>9</Text></View>
                    <View style={styles.tableColLabel}><Text style={styles.tableText}>Keterangan lain-lain</Text></View>
                    <View style={styles.tableColValue}><Text style={styles.tableText}></Text></View>
                </View>
            </View>

            {/* TANDA TANGAN */}
            <View style={styles.signatureSection}>
                <View style={styles.signatureBox}>
                    <Text style={styles.signatureText}>Dikeluarkan di Sanggau</Text>
                    <Text style={styles.signatureText}>Tanggal {data.tanggalDikeluarkan}</Text>

                    <View style={{  }}>
                        <Text style={[styles.signatureText, { fontFamily: 'Times-Bold' }]}>
                            {data.penandatangan.jabatan.toUpperCase()}
                        </Text>
                        <Text style={[styles.signatureText, { fontFamily: 'Times-Bold' }]}>
                            KABUPATEN SANGGAU
                        </Text>
                    </View>

                    <Text style={[styles.signatureName, { marginTop: 40 }]}>
                        {data.penandatangan.nama}
                    </Text>

                    <Text style={styles.signatureText}>
                        {data.penandatangan.pangkatGol}
                    </Text>

                    <Text style={styles.signatureText}>
                        NIP. {data.penandatangan.nip}
                    </Text>
                </View>
            </View>
        </Page>

        {/*HALAMAN KEDUA*/}
        <Page size="FOLIO" style={styles.page}>
            <View style={styles.table}>
                {/* Baris I */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColMerged}>
                        <Text style={[styles.tableText, { width: '10.6%' }]}></Text>
                        <Text style={styles.tableText}></Text>
                    </View>

                    <View style={styles.tableColValue}>
                        <Text style={[styles.tableText, {marginLeft : 5}]}>I. Berangkat dari { data.tempatBerangkat|| ""}</Text>
                        <Text style={[styles.tableText, {marginLeft : 13}]}>ke { data.tujuan|| ""}</Text>
                        <Text style={[styles.tableText, {marginLeft : 13}]}>Pada Tanggal :  { data.tanggalDikeluarkan|| ""}</Text>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>
                            {data.penandatangan.jabatan.toUpperCase()}
                        </Text>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>
                            KABUPATEN SANGGAU
                        </Text>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}, {marginTop:30}]}>
                            {data.penandatangan.nama.toUpperCase()}
                        </Text>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>
                            NIP. {data.penandatangan.nip}
                        </Text>
                    </View>
                </View>

                {/* Render baris II - V berdasarkan detailPerjalanan atau kosong */}
                {[0, 1, 2, 3].map((index) => {
                    const detail = data.detailPerjalanan[index];
                    const romanNumerals = ['II', 'III', 'IV', 'V'];

                    return (
                        <View key={index} style={styles.tableRow}>
                            <View style={styles.tableColIndex}>
                                <Text style={styles.tableText}>{romanNumerals[index]}</Text>
                            </View>
                            {detail ? (
                                <>
                                    <View style={styles.tableColLabel}>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 5}, {fontSize : 9}]}>
                                            Tiba               : {detail.tiba}
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 5}, {fontSize : 9}]}>
                                            Pada Tanggal : {detail.tanggalTiba}
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}, {marginTop:40}]}>
                                            (...........................................................................)
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>NIP.</Text>
                                    </View>
                                    <View style={styles.tableColValue}>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 5}, {fontSize : 9}]}>
                                            Berangkat dari : {detail.berangkatDari}
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 5}, {fontSize : 9}]}>
                                            Ke                    : {detail.berangkatKe}
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 5}, {fontSize : 9}]}>
                                            Pada Tanggal   : {detail.tanggalBerangkat}
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}, {marginTop:25}]}>
                                            (...........................................................................)
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>NIP.</Text>
                                    </View>
                                </>
                            ) : (
                                <>
                                    <View style={styles.tableColLabel}>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>Tiba                 :  </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>Pada Tanggal   :  </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}, {marginTop:40}]}>
                                            (...........................................................................)
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>NIP.</Text>
                                    </View>
                                    <View style={styles.tableColValue}>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>Berangkat dari    :  </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>Ke                       :  </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>Pada Tanggal      :  </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}, {marginTop:25}]}>
                                            (...........................................................................)
                                        </Text>
                                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>NIP.</Text>
                                    </View>
                                </>
                            )}
                        </View>
                    );
                })}

                {/* Baris VI - Khusus dengan keterangan verifikasi */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>VI</Text></View>
                    <View style={styles.tableColLabel}>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>Tiba                 :  </Text>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>Pada Tanggal   :  </Text>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}, {marginTop:30}]}>
                            (...........................................................................)
                        </Text>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>NIP.</Text>
                    </View>
                    <View style={styles.tableColValue}>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>
                            Telah diperiksa, dengan keterangan bahwa perjalanan tersebut
                            diatas benar dilakukan atas perintahnya dan semata-mata untuk
                            kepentingan jabatan dalam waktu sesingkat-singkatnya
                        </Text>
                    </View>
                </View>

                {/* Baris VII - Catatan Lain-Lain */}
                <View style={styles.tableRow}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>VII</Text></View>
                    <View style={styles.tableColValue}>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>
                            Catatan Lain-Lain
                        </Text>
                    </View>
                </View>

                {/* Baris VIII - Perhatian (tanpa border bawah) */}
                <View style={styles.tableRowLast}>
                    <View style={styles.tableColIndex}><Text style={styles.tableText}>VIII</Text></View>
                    <View style={[{ width: '95%', padding: 5 }]}>
                        <Text style={[{ fontFamily: 'Times-Roman' }, {marginLeft : 13}, {fontSize : 9}]}>
                            PERHATIAN: Pejabat berwenang yang menerbitkan SPD, pejabat/pegawai/pihak lain yang melakukan
                            perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba, serta bendahara pengeluaran
                            bertanggung jawab berdasarkan peraturan-peraturan Keuangan Negara apabila negara menderita rugi
                            akibat kesalahan, kelalaian, dan kealpaanya.
                        </Text>
                    </View>
                </View>
            </View>

            {/* TANDA TANGAN */}
            <View style={styles.signatureSection}>
                <View style={styles.signatureBox}>
                    <Text style={styles.signatureText}>Sanggau, {data.tanggalDikeluarkan}</Text>

                    <View style={{  }}>
                        <Text style={[styles.signatureText, { fontFamily: 'Times-Roman' }]}>
                            {data.penandatangan.jabatan.toUpperCase()}
                        </Text>
                        <Text style={[styles.signatureText, { fontFamily: 'Times-Roman' }]}>
                            KABUPATEN SANGGAU
                        </Text>
                    </View>

                    <Text style={[styles.signatureName, { marginTop: 50 }]}>
                        {data.penandatangan.nama}
                    </Text>

                    <Text style={styles.signatureText}>
                        {data.penandatangan.pangkatGol}
                    </Text>

                    <Text style={styles.signatureText}>
                        NIP. {data.penandatangan.nip}
                    </Text>
                </View>
            </View>
        </Page>
    </Document>
);