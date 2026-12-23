# Changelog

## [0.1.0] - 2026-12-19 — Visual Direction v2 dan mekanik Punch

### Ditambahkan

- Palet v2 (81 warna dasar dalam 22 ramp + 15 ramp kustomisasi) menggantikan palet v1.
- Terrain dirt, grass, stone yang seamless: 16 frame autotile per material (dipilih dari 4 tetangga), 3 varian interior
  yang dipilih deterministik dari hash koordinat, 4 overlay retak. Tanpa bevel kisi.
- Karakter berlapis baru (8 lapisan, outline, wajah, motif tunas) dengan animasi idle, walk, run, jump, fall, dan
  Punch (3 arah x 4 frame). Tiga spesies pohon original x 5 tahap. Latar berlapis (langit berpita, matahari, awan,
  dua lapis perbukitan) dengan parallax. Ikon item, drop 16x16, ikon UI, efek percikan.
- Simulasi: dunia awal deterministik, fisika pemain (akselerasi, berjalan ke berlari otomatis dengan histeresis,
  lompat variabel, tabrakan AABB, platform satu arah), Punch dengan jangkauan grid, progres hit tersimpan, blok hancur
  menurut `hitsToBreak`, drop berfisika, pickup ke inventory, kamera dengan zoom efektif.
- Input: keyboard, mouse (klik dan tahan), sentuh (pilih target, tombol Pukul, cubit zoom), penjaga orientasi.
- UI: hotbar kaca biru, kontrol sentuh abu-biru transparan, indikator target valid/tidak valid, grid jangkauan debug.
- 187 tes otomatis (fisika, jangkauan, Punch, drop, kamera, autotile, seamless, outline, atlas, planner input).

### Diubah

- Atlas tunggal menjadi empat atlas (terrain, character, trees, misc) plus dua tekstur bukit.
- Data blok: field `autotile`, `hitsToBreak`, `drop`.
- Scene uji Phase 0 dipindah ke `?scene=test`.

## [0.0.1] - 2026-12-18 — Phase 0: Fondasi

### Ditambahkan

- Toolchain: Vite 7, TypeScript strict, ESLint 9 (dengan aturan batas `src/core`), Prettier, Vitest 3.
- `src/config`: konfigurasi (dunia, chunk, zoom, REF_ROWS, MIN_TILE_PX, simulasi) dengan validasi fail-fast.
- `src/core`: FixedStepLoop, Clock/ManualClock, EventBus, SeededRng, CommandPipeline, TileGrid dua layer
  berbasis chunk dengan koordinat bertanda, FrameStats.
- `src/data`: skema zod, definisi item/blok awal, IdTable, validasi referensi silang.
- `src/i18n`: kamus Bahasa Indonesia dengan translator fail-fast.
- `src/persistence`: `SaveRepository` dan `InMemorySaveRepository`.
- Pipeline aset (`tools/assets`): palet, PixelCanvas yang menolak warna di luar palet, atlas berekstrusi,
  lembar swatch, style sheet uji, dokumentasi otomatis.
- Scene uji PixiJS dan panel debug (FPS, frame time, p95).
- Dokumentasi: README, arsitektur, aset, performa, log keputusan; salinan GDD v1.0.1.
- Konfigurasi deploy Vercel (`vercel.json`).
