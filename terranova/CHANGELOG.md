# Changelog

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
