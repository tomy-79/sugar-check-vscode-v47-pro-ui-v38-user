# Sugar Check! — Versi User Aman untuk GitHub & Vercel (v47-v38)

Folder ini **bebas dari hardcoded API key** sehingga aman di-push ke repository GitHub publik tanpa diblokir oleh GitHub Secret Scanning.

## Langkah Deploy ke Vercel (Agar Gulu AI + Gemini Otomatis Aktif untuk Semua User)
1. Upload / push semua file di folder ini ke repository GitHub kamu.
2. Buka [vercel.com](https://vercel.com), import repository GitHub tersebut.
3. Masuk ke **Settings -> Environment Variables** pada proyek Vercel kamu, lalu tambahkan:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** *(tempel API key kamu di sini)*
4. Klik **Redeploy** (atau **Deploy**).
5. Setelah selesai, buka URL Vercel kamu — badge Gulu AI otomatis berubah menjadi **Gemini Aktif** untuk semua user tanpa perlu memasukkan API key di browser.

## Jika Frontend Tetap di GitHub Pages & Backend di Vercel
1. Tetap deploy folder ini ke Vercel (langkah 1–4 di atas).
2. Buka `app.js` baris ke-9, isi `GULU_PUBLIC_API_BASE` dengan URL Vercel kamu:
   ```js
   const GULU_PUBLIC_API_BASE = 'https://nama-project-kamu.vercel.app';
   ```
3. Push `app.js` ke GitHub Pages.
