# LaporKu

## 1. Nama Aplikasi dan Alamat Vercel
- **Nama Aplikasi:** LaporKu — Sistem Pelaporan Fasilitas & Sarana Prasarana Sekolah
- **Alamat Vercel:** `https://lapor-ku-mu.vercel.app`

## 2. Cara Menjalankan di Laptop dan Variabel Lingkungan
1. Clone repositori proyek dari GitHub lalu buka foldernya di terminal (VS Code):
   ```bash
   git clone [https://github.com/fatmaayuuxiirpl-dev/LaporKU.git](https://github.com/fatmaayuuxiirpl-dev/LaporKU.git)
   cd LaporKU
   ```
2. Pasang dependencies proyek:
   ```bash
   npm install
   ```
3. Buat file `.env.local` di root proyek dan isi variabel lingkungan berikut (**tanpa menuliskan nilainya di repositori**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_ADMIN_EMAIL`
   - `ADMIN_PASSWORD`
   - `SESSION_SECRET`
4. Jalankan server pengembangan lokal:
   ```bash
   npm run dev
   ```
   Akses aplikasi di browser melalui `http://localhost:3000`.

## 3. Daftar Halaman dan Fungsinya
- **Beranda (`/`)**: Halaman utama LaporKu untuk akses cepat ke pembuatan laporan, daftar laporan, pelacakan kode, dan portal petugas.
- **Buat Laporan (`/buat-laporan` atau form pelaporan)**: Formulir pengiriman laporan kerusakan fasilitas/sarpras sekolah beserta lokasi, kategori, dan uraian masalah.
- **Daftar Laporan (`/laporan`)**: Menampilkan daftar laporan yang masuk dengan fitur pencarian (kode laporan, judul kerusakan, lokasi, uraian) serta filter kategori dan status.
- **Lacak Kode (`/lacak` atau pelacakan kode)**: Mencari dan memantau status tindak lanjut laporan berdasarkan kode laporan.
- **Login Petugas (`/login`)**: Halaman autentikasi masuk akun petugas/admin LaporKu.
- **Panel Admin (`/admin`)**: Dashboard pengelolaan laporan bagi petugas untuk melihat rekap jumlah laporan (`Baru`, `Diproses`, `Selesai`), mengubah status laporan, dan menghapus laporan.
- **Detail Laporan Admin (`/admin/laporan/[id]`)**: Halaman rincian laporan tertentu di sisi admin.
- **Kelola Kategori (`/admin/kategori`)**: Halaman manajemen kategori fasilitas/laporan oleh admin.

## 4. Aturan Bisnis dan Lapisan Penerapannya
- **Validasi input login & kredensial admin**: Input email/username dan password tidak boleh kosong; kecocokan kredensial admin diperiksa terhadap variabel lingkungan di sisi server (`lib/auth.ts` dan `app/login/actions.ts`).
- **Manajemen status laporan (`baru`, `diproses`, `selesai`)**: Laporan baru diawali status `baru` dan hanya diperbarui/dihapus melalui alur pengelolaan admin yang terhubung ke tabel laporan di basis data Supabase.
- **Pelacakan dan penyaringan laporan publik**: Pencarian teks, filter kategori, dan filter status diterapkan untuk menyaring daftar laporan yang tampil kepada pengguna.

## 5. Keamanan: Kunci yang Dipakai dan Hal yang Ditutup RLS
- **Kunci & kredensial yang dipakai**:
  - `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` untuk koneksi client publik ke Supabase.
  - `ADMIN_PASSWORD` dan `SESSION_SECRET` (dengan penandatanganan HMAC-SHA256 dan `crypto.timingSafeEqual` di modul server `lib/auth.ts`) untuk memverifikasi kredensial admin dan menandatangani cookie sesi `httpOnly`.
- **Hal yang ditutup / diatur RLS (Row Level Security)**:
  - Kebijakan RLS pada tabel di Supabase mengontrol akses baca/tulis (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) agar operasi sensitif atau data terbatas tidak bebas diakses tanpa aturan kebijakan yang sesuai.

## 6. Masalah yang Ditemui, Gejala, Penyebab, dan Perbaikannya
- **Masalah**: Error TypeScript `ts(2307)` / `ts(2304)` pada import modul Supabase di halaman detail admin (`app/admin/laporan/[id]/page.tsx`) serta tampilan daftar laporan di Vercel sempat tertahan/kosong saat deployment awal.
- **Gejala**: Muncul pesan Cannot find module / Cannot find name `supabasePublic` saat proses edit/build, dan pada halaman `/laporan` di Vercel sempat muncul `Menampilkan 0 dari 0 laporan` / `Memuat daftar laporan...`.
- **Penyebab**: Path import berubah menjadi `@/lib/supabasePublic` alih-alih `@/lib/supabase` dengan named export `supabasePublic`, serta konfigurasi environment variables / redeploy dan pengecekan data/RLS di lingkungan deployment.
- **Perbaikan**: Mengembalikan import ke `import { supabasePublic } from "@/lib/supabase"`, membungkus komponen pemakai `useParams()` dengan `<Suspense>`, memastikan variabel lingkungan terpasang lalu melakukan redeploy di Vercel, dan menstandardisasi login admin memakai `ADMIN_PASSWORD` di sisi server.

## 7. Bagian yang Belum Selesai
- **Push commit terbaru ke GitHub & sinkronisasi deploy akhir**: Commit lokal sudah dibuat, namun `git push` sempat terkendala resolusi host `github.com` saat jaringan bermasalah sehingga perlu di-push ulang ketika koneksi normal.
- **Verifikasi akhir alur produksi di Vercel**: Pengujian menyeluruh login admin dengan `ADMIN_PASSWORD` di lingkungan production Vercel setelah redeploy serta pengisian/verifikasi data awal tabel di Supabase agar daftar laporan tampil penuh.