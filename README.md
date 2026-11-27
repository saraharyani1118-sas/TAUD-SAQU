# Sistem Monitoring Santri TAUD SAQU ANNAHL

Aplikasi web responsif dengan desain **Soft Pastel Education Dashboard** untuk memantau perkembangan belajar santri PAUD/TAUD dan taman mengaji **TAUD SAQU ANNAHL** bagi Admin, Pengajar (Ustadzah), dan Orang Tua/Wali Santri.

## Struktur Proyek

```text
src/
├── components/     # Komponen UI reusable (Modal, Chart pastel, SafeImage, Toast, ErrorBoundary)
├── firebase/       # Inisialisasi Firebase SDK & structured error handler
├── hooks/          # React Context & Hooks (useAuth, useAppData, useToast)
├── layouts/        # DashboardLayout responsif (Sidebar, Topbar, Notifikasi, Mobile Bottom Nav)
├── pages/          # Halaman per modul (Dashboard, Santri, Hafalan, Iqra, Tarbiyyah, Aktivitas, Absensi, SPP, Laporan, Pengaturan)
├── services/       # Layanan CRUD Firestore, Storage fallback, dan Demo Seeder
├── types/          # Definisi tipe TypeScript & referensi Surat/Tarbiyyah
└── utils/          # Formatter Rupiah/Tanggal, kompresi gambar, dan generator Laporan PDF (jsPDF)
```

## Menjalankan Secara Lokal

1. Pastikan Node.js versi LTS (v20 atau terbaru) telah terpasang.
2. Salin `.env.example` menjadi `.env.local` (opsional jika menggunakan konfigurasi dari proyek Firebase Anda):
   ```bash
   cp .env.example .env.local
   ```
3. Pasang dependensi dan jalankan server pengembangan:
   ```bash
   npm install
   npm run dev
   ```
4. Untuk menguji build produksi:
   ```bash
   npm run build
   ```

## Panduan Deployment GitHub ke Netlify

Proyek ini telah dilengkapi file `netlify.toml` dan `public/_redirects` agar navigasi SPA tetap berjalan saat halaman di-refresh.

1. **Push ke GitHub**:
   Pastikan berkas `.env` / `.env.local` tidak ikut terunggah (`.gitignore` sudah mengabaikan `.env*` kecuali `.env.example`).
2. **Hubungkan Repository di Netlify**:
   - Buka Netlify Dashboard → **Add new site** → **Import an existing project** → pilih **GitHub** dan repository Anda.
   - Netlify otomatis membaca `netlify.toml`:
     - **Build command**: `npm run build`
     - **Publish directory**: `dist`
     - **Node version**: `20`
3. **Tambahkan Environment Variables di Netlify**:
   Masuk ke **Site configuration → Environment variables**, lalu tambahkan variabel berikut dari Firebase Console (*Project Settings → Your Apps → Web App*):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_FIRESTORE_DATABASE_ID` (isi `(default)` atau ID database Firestore Anda)
4. **Daftarkan Domain Netlify di Firebase Authentication**:
   Buka **Firebase Console → Authentication → Settings → Authorized domains**, lalu tambahkan domain situs Netlify Anda (misalnya `taud-saqu-annahl.netlify.app`) agar login Google berjalan lancar.
