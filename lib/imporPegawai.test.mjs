// Jalankan: node --test lib/imporPegawai.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { jabatanRapi, namaRapi, pangkatRapi, susunImpor } from "./imporPegawai.ts";

const KEPALA = ["No.", "NIP", "Nama", "Pangkat / Golru", "Jabatan", "Eselon", "OPD / Unit Kerja", "Alamat"];
const b = (nip, nama, pangkat, jabatan, eselon = "", unit = "DINAS UJI") => ["1", ` ${nip} `, nama, pangkat, jabatan, eselon, unit, "Jl. Rahasia"];
const susun = (baris, sikat = []) => susunImpor([[], ["DAFTAR PEGAWAI"], KEPALA, ...baris], sikat);
const NIP = "199001012020011001";
const sikat = { nip: NIP, nama: "Budi Santoso, S.Kom.", pangkatGol: "Penata Muda Tk.I (III/b)", jabatan: "Kepala Bidang Uji dan Coba" };

test("ejaan SIPEDAS dirapikan", () => {
    assert.equal(namaRapi("BUDI SANTOSO S. Kom., M.Kom"), "Budi Santoso, S. Kom., M.Kom");
    assert.equal(namaRapi("M. ALI SE, ME"), "M. Ali, SE, ME");
    assert.equal(namaRapi("ROSA "), "Rosa");
    assert.equal(jabatanRapi("KEPALA SUBBAG PERENCANAAN, KEUANGAN DAN ASET"), "Kepala Subbag Perencanaan, Keuangan dan Aset");
    assert.equal(jabatanRapi("Pranata Komputer Ahli Muda"), "Pranata Komputer Ahli Muda");
    assert.deepEqual(["PENATA MUDA TK. I ( III/b )", " ( IX )", "PEMBINA (IV/a)"].map(pangkatRapi), ["Penata Muda Tingkat I (III/b)", "(Gol.IX)", "Pembina (IV/a)"]);
});

test("beda ejaan saja tidak dianggap perubahan, jenis jabatan terisi", () => {
    const { baris } = susun([b(NIP, "BUDI SANTOSO S.Kom", "PENATA MUDA TK. I ( III/b )", "KEPALA BIDANG UJI DAN COBA", "III B")], [sikat]);
    assert.deepEqual(baris[0].beda, []);
    assert.deepEqual(baris[0].dataJabatan, { nama: sikat.jabatan, jenis: "Jabatan Struktural", eselon: "III B" });
});

test("perubahan, pegawai baru, dan yang tidak ada di SIPEDAS dipisahkan", () => {
    const hilang = { ...sikat, nip: "198001012010011001", nama: "Citra" };
    const h = susun([b(NIP, "BUDI SANTOSO S.Kom", "PENATA ( III/c )", "Pranata Komputer Ahli Muda", "null"), b("200001012025041001", "ANI", "( VII )", "PENGADMINISTRASI UMUM", "---")], [sikat, hilang]);
    assert.deepEqual(h.baris[0].beda.map((x) => [x.kolom, x.baru, x.pilih]), [["pangkatGol", "Penata (III/c)", true], ["jabatan", "Pranata Komputer Ahli Muda", true]]);
    assert.deepEqual([h.baris[1].nipSikat, h.baris[1].dataJabatan.jenis, h.baris[1].dataJabatan.eselon], [null, "Jabatan Pelaksana", null]);
    assert.deepEqual(h.tidakAda, [hilang]);
});

test("NIP salah ketik dibetulkan hanya bila nama dan tanggal lahir sama", () => {
    const baris = [b("199001012021011001", "BUDI SANTOSO S.Kom", "( III/b )", sikat.jabatan)];
    const h = susun(baris, [sikat]);
    assert.deepEqual([h.baris[0].nipSikat, h.baris[0].beda[0].kolom, h.tidakAda.length], [NIP, "nip", 0]);
    assert.equal(susun(baris, [{ ...sikat, nip: "198501012020011001" }]).baris[0].nipSikat, null);
});

test("jabatan Plt. tidak ditimpa tanpa dipilih", () => {
    const { baris } = susun([b(NIP, "BUDI SANTOSO S.Kom", "( III/b )", "ANALIS STATISTIK")], [{ ...sikat, jabatan: "Plt. Kepala Bidang Uji" }]);
    assert.equal(baris[0].beda[0].pilih, false);
});

test("berkas yang salah ditolak", () => {
    assert.match(susunImpor([["a"]], []).error, /Kolom NIP/);
    assert.match(susun([b(NIP, "A", "( IX )", "X"), b("199001012020011002", "B", "( IX )", "X", "", "DINAS LAIN")]).error, /2 unit kerja/);
    assert.match(susun([b("123", "A", "( IX )", "X")]).error, /tidak lengkap/);
    assert.match(susun([b(NIP, "A", "( IX )", "X"), b(NIP, "B", "( IX )", "X")]).error, /dua kali/);
});
