# SIKAT (Sistem Kendali Sub Kegiatan)

Aplikasi web untuk pengendalian anggaran sub kegiatan serta pengajuan dan pelaporan perjalanan dinas, dibangun menggunakan Next.js, Prisma, dan PostgreSQL.

## Daftar Isi
- [Prasyarat](#prasyarat)
- [Instalasi Lokal](#instalasi-lokal)
- [Struktur Proyek](#struktur-proyek)
- [Deployment ke Vercel](#deployment-ke-vercel)

---

## Prasyarat

Pastikan perangkat Anda sudah terinstal:
- [Node.js](https://nodejs.org/) (v20.x atau lebih baru)
- [NPM](https://www.npmjs.com/) (biasanya terinstal bersama Node.js)
- [Docker](https://www.docker.com/products/docker-desktop/) dan Docker Compose

---

## Instalasi Lokal

Ikuti langkah-langkah berikut untuk menjalankan proyek ini di lingkungan lokal Anda.

**1. Clone Repository**
```bash
git clone <URL_REPOSITORY_ANDA>
cd <NAMA_FOLDER_PROYEK>
```

**2. Instal Dependensi**
Install semua package yang dibutuhkan menggunakan npm.
```bash
npm install
```

**3. Jalankan Database Lokal**
Proyek ini menggunakan Docker untuk menjalankan database PostgreSQL lokal.
```bash
docker-compose up -d
```
Perintah ini akan membuat dan menjalankan container database di background.

**4. Konfigurasi Environment Variable**
Buat file baru bernama `.env.local` di root proyek, lalu tambahkan URL koneksi untuk database lokal.

```env
# .env.local
DATABASE_URL="postgresql://eperjadin:Ivqwu0LY9a71@localhost:5432/eperjadin_db"
```

**5. Jalankan Migrasi dan Seed Database**
Terapkan skema database dan isi data awal (jika ada) dengan perintah Prisma berikut.
```bash
# Menerapkan skema database
npx prisma migrate dev

# (Opsional) Mengisi data awal/dummy
npx prisma db seed
```

**6. Jalankan Aplikasi**
Setelah semua langkah di atas selesai, jalankan server development Next.js.
```bash
npm run dev
```
Aplikasi akan berjalan di [http://localhost:3000](http://localhost:3000).

---

## Struktur Proyek
Berikut adalah gambaran singkat tentang direktori utama dalam proyek ini:
- **`/app`**: Inti dari aplikasi Next.js 14+ dengan App Router.
  - **`/app/api`**: Berisi semua endpoint API backend.
  - **`/app/dashboard`**: Halaman-halaman yang memerlukan autentikasi.
- **`/components`**: Komponen React yang dapat digunakan kembali.
- **`/lib`**: Berisi fungsi helper dan inisialisasi library (Prisma, dll).
- **`/prisma`**:
  - **`schema.prisma`**: Mendefinisikan model database Anda.
  - **`/migrations`**: Folder yang berisi riwayat perubahan skema database.
  - **`seed.ts`**: Skrip untuk mengisi data awal ke database.

---

## Deployment ke Vercel

Berikut adalah panduan untuk mendeploy aplikasi ini ke Vercel.

**Langkah 1: Upload Proyek ke GitHub**
- Buat repository baru di [GitHub](https://github.com/new).
- Ikuti instruksi untuk menghubungkan folder lokal Anda dan push kodenya ke repository tersebut.

**Langkah 2: Import Proyek di Vercel**
- Login ke akun [Vercel](https://vercel.com/) Anda.
- Klik **"Add New... -> Project"**.
- Pilih repository GitHub yang baru saja Anda buat dan klik **"Import"**.
- Vercel akan otomatis mendeteksi proyek ini sebagai "Next.js" dan menampilkan pengaturan build. Anda tidak perlu mengubah apa pun di sini.

**Langkah 3: Buat dan Hubungkan Database Vercel Postgres**
- Setelah proyek diimpor, navigasikan ke tab **"Storage"**.
- Pilih **"Postgres"** dan klik **"Create Database"**.
- Pilih wilayah (region) yang paling dekat dengan Anda dan hubungkan database ke proyek Anda (pastikan dihubungkan ke branch `main`).

**Langkah 4: Konfigurasi Environment Variable**
- Setelah database terhubung, Vercel akan secara otomatis membuat dan mengatur `DATABASE_URL` untuk Anda di **Project Settings > Environment Variables**. Anda tidak perlu menyalin atau menambahkannya secara manual.

**Langkah 5: Trigger Deployment**
- Kembali ke tab **"Deployments"** di Vercel.
- Jika deployment pertama belum berhasil karena database belum siap, Anda bisa men-trigger deployment baru dengan mengklik menu (tiga titik) pada deployment terakhir dan memilih **"Redeploy"**.
- Atau, cukup lakukan push commit baru ke branch `main` di GitHub, dan Vercel akan otomatis memulai proses build dan deployment.

Proses build di Vercel akan menjalankan perintah `"build": "prisma generate && prisma migrate deploy && next build"` yang sudah dikonfigurasi di `package.json` untuk memastikan semuanya siap untuk produksi.