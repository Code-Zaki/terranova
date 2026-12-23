# Terranova

> Build Your Own World.

Game 2D sandbox pixel art klasik (terinspirasi mekanik gameplay Growtopia, seluruh aset dibuat mandiri).
Repositori ini berisi Phase 0 (fondasi) ditambah implementasi awal Visual Direction v2 dan mekanik Punch:
dunia awal yang bisa dijelajahi, karakter beranimasi, Punch dengan jangkauan grid, blok yang dapat dihancurkan
(progres hit tersimpan), drop dan pickup, kamera dan zoom, kontrol desktop dan mobile. Fitur lain (inventory penuh,
farming, crafting, ekonomi, bot, penyimpanan IndexedDB, ekspansi) belum ada.

## Menjalankan secara lokal

Prasyarat: Node.js 20.19 atau lebih baru (disarankan 22; lihat `.nvmrc`).

```bash
npm ci            # pasang dependensi dari package-lock.json
npm run dev       # server pengembangan di http://localhost:5173
npm run verify    # typecheck + lint + format + tes + build
```

Untuk mencoba di ponsel pada jaringan Wi-Fi yang sama: `npm run dev -- --host`, lalu buka alamat yang tercetak.

## Kontrol

| Aksi           | Desktop                                | Mobile (landscape)                             |
| -------------- | -------------------------------------- | ---------------------------------------------- |
| Bergerak       | A / D atau panah kiri-kanan            | Tombol kiri dan kanan                          |
| Lompat         | Spasi, W, atau panah atas              | Tombol lompat                                  |
| Punch          | Klik blok (tahan untuk mengulang)      | Sentuh blok untuk memilih target, tombol Pukul |
| Zoom (0,5x-2x) | Roda mouse                             | Cubit dua jari                                 |
| Grid jangkauan | Tombol G atau `?grid=1`                | `?grid=1`                                      |
| Panel debug    | F3 (sembunyikan); klik panel = ringkas | -                                              |

Berjalan dan berlari otomatis: kecepatan terbentuk dari lamanya arah ditahan. Jangkauan Punch: 3 tile kiri/kanan
dan 2 tile atas/bawah dari tile jangkar (titik tengah hitbox pada setengah tinggi); klik di luar jangkauan ditolak
dan harus mendekat dulu. Di ponsel dalam mode portrait muncul layar instruksi memutar perangkat.

Parameter query: `?grid=1` grid jangkauan, `?touch=1` memaksa kontrol sentuh di desktop, `?scene=test` scene uji
Phase 0 (periksa ketajaman tile dan garis celah; ketuk untuk berganti skala bulat/pecahan).

## Skrip

| Skrip                  | Fungsi                                                       |
| ---------------------- | ------------------------------------------------------------ |
| `npm run dev`          | Server pengembangan Vite                                     |
| `npm run build`        | Typecheck lalu build produksi ke `dist/`                     |
| `npm run preview`      | Menyajikan hasil build                                       |
| `npm run typecheck`    | `tsc --noEmit` (mode strict)                                 |
| `npm run lint`         | ESLint, termasuk aturan batas `src/core`                     |
| `npm run format`       | Prettier (tulis); `format:check` untuk pemeriksaan           |
| `npm test`             | Vitest (seluruh tes)                                         |
| `npm run assets`       | Membangun ulang atlas, swatch, style sheet, dan docs aset    |
| `npm run assets:check` | Memastikan file aset yang di-commit sinkron dengan generator |
| `npm run verify`       | Semua pemeriksaan di atas berurutan                          |

## Meninjau palet warna (gerbang Phase 1)

Phase 1 hanya dimulai setelah Anda menyetujui palet. Berkas untuk ditinjau:

- `public/assets/palette-swatch.png` — lembar swatch bernomor (81 warna dasar + 15 ramp kustomisasi karakter)
- `public/assets/preview-scene.png`, `preview-debug-grid.png`, `character-sheet.png` — pratinjau yang dihasilkan generator
- `docs/PALETTE.md` — tabel nomor, kunci, hex, dan peran tiap warna

Mengubah palet: edit `tools/assets/palette.json`, lalu `npm run assets`. Generator menolak warna di luar palet.

## Deploy ke Vercel

1. Buat repositori GitHub baru, lalu dorong isi folder ini:
   ```bash
   git init && git add . && git commit -m "Phase 0: Fondasi"
   git branch -M main
   git remote add origin <URL-REPO-ANDA>
   git push -u origin main
   ```
2. Di [vercel.com](https://vercel.com): **Add New → Project → Import** repositori tersebut.
3. Pengaturan terbaca otomatis dari `vercel.json` (framework Vite, `npm ci`, `npm run build`, output `dist`).
   Klik **Deploy**.
4. Setiap push ke branch lain menghasilkan URL preview. Aset di `public/assets` sudah di-commit, sehingga build
   Vercel tidak membutuhkan generator aset.

## Struktur proyek

Lihat `docs/ARCHITECTURE.md`. Ringkas:

```
src/core/         simulasi murni (tanpa DOM/PixiJS)
src/config/       konfigurasi dan validasi
src/data/         skema, definisi item/blok, tabel ID
src/i18n/         teks Bahasa Indonesia
src/persistence/  SaveRepository + implementasi in-memory
src/render/       PixiJS (atlas, terrain autotile, karakter, latar, overlay)
src/game/         perangkaian: input, UI (hotbar, kontrol sentuh), loop permainan
src/ui/           HTML/CSS (panel debug, layar galat)
src/platform/     akses API browser (jam sistem)
tools/assets/     generator aset dan palet
public/assets/    hasil generator (di-commit)
docs/             arsitektur, keputusan, aset, performa, GDD
tests/            Vitest
```

## Dokumen

- `docs/ARCHITECTURE.md` — arsitektur dan aturan lapisan
- `docs/DECISIONS.md` — log keputusan dan asumsi Phase 0
- `docs/ASSETS.md`, `docs/PALETTE.md`, `docs/SPRITES.md` — pipeline aset, palet, dan frame
- `docs/PERFORMANCE.md` — cara mengukur performa dan menguji dengan CPU throttle
- `docs/GDD/` — salinan GDD v1.0.1 (referensi, tidak diubah)
- `CHANGELOG.md`
