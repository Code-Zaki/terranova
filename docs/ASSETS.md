# Pipeline aset

Seluruh aset visual dibuat mandiri oleh generator di `tools/assets` (TypeScript, dijalankan lewat `tsx`).
Tidak ada aset Growtopia atau aset pihak ketiga.

## Alur

```
tools/assets/palette.json  --->  generator  --->  public/assets/atlas.png + atlas.json
                                     |            public/assets/palette-swatch.png
                                     |            public/assets/stylesheet.png
                                     +----------> docs/PALETTE.md, docs/SPRITES.md
```

- `npm run assets` menulis ulang semua keluaran. `npm run assets:check` hanya membandingkan.
- Keluaran di-commit ke repositori, jadi build Vercel tidak membutuhkan generator.
- Generator deterministik: seed tile tetap (`tile:dirt`, dst.), sehingga hasil identik di setiap mesin.

## Aturan

1. **Hanya warna palet.** `PixelCanvas` menerima kunci warna, bukan hex. Kunci di luar `palette.json` melempar
   galat. Tes juga memeriksa bahwa semua piksel buram pada semua PNG hasil adalah warna palet.
2. **Atlas berekstrusi.** Tiap frame diberi padding 1 px yang diisi dengan piksel tepinya, agar skala pecahan
   tidak memunculkan garis celah. Diuji per piksel.
3. **Dokumentasi frame** (GDD 15.3) dihasilkan otomatis di `docs/SPRITES.md`; palet di `docs/PALETTE.md`.
4. **Format atlas** kompatibel dengan spritesheet PixiJS (`frames`, `meta`).

## Menambah sprite

1. Gambar di `tools/assets/sprites/*.ts` memakai `PixelCanvas` (`rect`, `set`, `outline`, `blit`).
2. Daftarkan frame di `tools/assets/build.ts`.
3. Jalankan `npm run assets` lalu `npm test`.

## Karakter berlapis

Lapisan 32x48: `body`, `shoes`, `pants`, `shirt`, `face`, `hair` (urutan gambar dari bawah ke atas). Ramp warna
kustomisasi (kulit, rambut, baju, celana, sepatu) terpisah dari palet dasar untuk palette swap di Phase 6.
