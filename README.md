# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

## Deploy ke Vercel

1. Import repo di Vercel; framework Vite terdeteksi otomatis (`npm run build`, output `dist`).
2. Tambahkan Environment Variable `VITE_GOOGLE_CLIENT_ID`, `DATABASE_URL`, dan `SESSION_SECRET` untuk Production dan Preview. `DATABASE_URL` dan `SESSION_SECRET` hanya server-side (tanpa prefix `VITE_`).
3. Tambahkan domain Vercel (mis. `infokancuaca.vercel.app`, tanpa trailing slash dan tanpa path) ke **Authorized JavaScript origins** OAuth Client di Google Cloud Console, lalu aktifkan **Google Calendar API**.
4. Pastikan Vercel mendeteksi tiga Serverless Functions: `api/gnews.ts`, `api/resolve-news.ts`, dan `api/db.ts`.
5. Deploy. Cek `/gnews/rss?hl=id&gl=ID&ceid=ID:id` mengembalikan RSS, dan berita di halaman memuat artikel lokal.

## Database Neon (opsional)

Tanpa konfigurasi ini, jadwal dan peringatan tetap disimpan di `localStorage`. Jika dikonfigurasi, pengguna yang masuk dengan Google dapat menyinkronkan data ke Neon melalui `api/db.ts`.

1. Buat project di [Neon](https://neon.tech), lalu salin connection string PostgreSQL ke `DATABASE_URL`.
2. Jalankan isi `neon/schema.sql` di SQL Editor Neon untuk membuat tabel `plans` dan `alerts`.
3. Buat secret acak untuk sesi, misalnya:
   ```bash
   openssl rand -hex 32
   ```
4. Isi `.env.local`:
   ```env
   VITE_GOOGLE_CLIENT_ID=...
   DATABASE_URL=postgresql://...
   SESSION_SECRET=...
   ```
5. Jalankan ulang `npm run dev`. Tombol **Sign in with Google** muncul di header untuk sinkronisasi; login aplikasi ini memakai OAuth Client ID yang sama dengan Google Calendar.

Saat pengguna masuk pertama kali dan database akunnya masih kosong, jadwal/peringatan yang ada di `localStorage` browser tersebut dipindahkan ke database.

## Google Calendar (opsional)

Fitur "Simpan ke Google Calendar" membutuhkan OAuth Client ID:

1. Buat project di Google Cloud Console, aktifkan **Google Calendar API**.
2. Buat **OAuth Client ID** (Web application), tambahkan `http://localhost:5173` dan domain produksi ke **Authorized JavaScript origins**.
3. Salin `.env.example` menjadi `.env.local` dan isi `VITE_GOOGLE_CLIENT_ID`.
4. Jalankan ulang `npm run dev`.

Tanpa konfigurasi ini, fitur lain tetap berjalan normal; tombol Google Calendar akan menampilkan pesan bahwa client ID belum diatur.
