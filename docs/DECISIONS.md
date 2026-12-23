# Log keputusan Terranova

## Keputusan pengguna

| Tanggal    | Keputusan                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | Stack: TypeScript, Vite, PixiJS, UI HTML/CSS, Vitest; simulasi dipisah dari render/UI                     |
| 2026-12-15 | Prototype single-player dengan bot; visi jangka panjang MMO                                               |
| 2026-12-15 | Dunia awal 100x60, maksimum 300x180, ekspansi 20/40/60; tile 32 px; karakter ~32x48 berlapis              |
| 2026-12-15 | Target: Chrome, Edge, Android; iOS Safari tambahan; Gems/World Lock/Splicing = istilah internal sementara |
| 2026-12-16 | Urutan fase revisi (termasuk Phase 0) disetujui; mobile landscape saja; zoom 0,5x-2x via config           |
| 2026-12-16 | 1x = 20 baris tile; tile minimum 12 px CSS; berlari memengaruhi animasi dan kecepatan maksimum            |
| 2026-12-16 | Portrait di mobile menampilkan layar instruksi putar perangkat                                            |
| 2026-12-16 | Phase 1 hanya dimulai setelah palet disetujui                                                             |
| 2026-12-16 | Rancangan Teknis v0.4 disetujui sebagai acuan; mulai Phase 0                                              |

## Persetujuan palet (gerbang Phase 1)

| Status   | Tanggal | Catatan                                            |
| -------- | ------- | -------------------------------------------------- |
| Menunggu | -       | Draf v1 diserahkan di akhir Phase 0 untuk ditinjau |

Isi baris ini dengan tanggal dan catatan saat palet disetujui atau direvisi.

## Asumsi Phase 0 (keputusan kecil, pendekatan paling sederhana)

1. **Chunk 20x20** (usulan v0.4, Bagian 2.1): seluruh ukuran dunia kelipatan 20.
2. **Ekspansi** disimpan sebagai sisi (20/40/60). Geometri ekspansi menunggu keputusan Phase 2.
3. **Kategori item** (`block`, `seed`, `tool`, `consumable`, `clothing`, `special`) dan **`stackMax: 200`** pada
   item awal bersifat placeholder; ditetapkan di Phase 3.
4. **Item awal**: `basic_dirt`, `basic_grass`, `basic_stone` (Tanah, Rumput, Batu) sebagai data uji. Blok
   platform satu arah ditunda ke Phase 1 bersama dunia uji.
5. **Palet**: 32 warna dasar + 15 ramp kustomisasi. Ukuran ini usulan, bukan keputusan; dapat direvisi saat tinjauan.
6. **Karakter statis** disusun dari 6 lapisan (body, shoes, pants, shirt, face, hair). Animasi menunggu Phase 1.
7. **Atlas**: lebar 128 px, tinggi pangkat dua, ekstrusi 1 px.
8. **Scene uji** memakai klik/ketuk untuk berganti skala bulat dan pecahan; panel debug: F3 sembunyikan, ketuk
   untuk mode ringkas.
9. **Manajer paket npm** dengan `package-lock.json`; Node >= 20.19.
10. **Versi dependensi**: Vite 7, Vitest 3, TypeScript 5.9, ESLint 9, PixiJS 8, zod 3. Versi mayor yang lebih baru
    tersedia (Vite 8, Vitest 5, TypeScript 7, ESLint 10) tetapi tidak dipakai karena kompatibilitasnya belum
    diverifikasi bersama seluruh toolchain.
11. **Jam sistem** (`Date.now`) hanya di `src/platform`; `src/core` memakai `Clock` yang disuntikkan.
12. **Gambar kerja generator** memakai pustaka `pngjs`; perbandingan file aset dilakukan pada piksel hasil decode
    (bukan byte PNG) karena kompresi zlib dapat berbeda antar versi Node.

## Keterbatasan verifikasi Phase 0

Build, lint, dan seluruh tes otomatis dijalankan. Rendering di peramban dan perangkat nyata **belum diuji**
oleh pengembang (tidak ada peramban di lingkungan pembuatan); lihat daftar periksa di README dan
`docs/PERFORMANCE.md`.

## Asumsi implementasi Visual Direction v2 dan Punch (2026-12-19)

Keputusan pengguna yang berlaku: jangkauan 3 tile kiri/kanan dan 2 atas/bawah, tile jangkar = titik tengah hitbox pada
setengah tinggi, tanpa garis pandang, Punch 280 ms, progres hit tidak di-reset, drop di dunia dengan pickup,
grid jangkauan hanya debug, hold mengulang Punch.

Asumsi kecil (pendekatan paling sederhana, dapat diubah lewat config atau data):

1. **Frame Punch** `[100, 50, 50, 80]` ms dengan benturan di awal frame ketiga (150 ms, langkah ke-9 dari 17).
2. **Validasi ulang saat benturan**: bila pemain sudah menjauh atau blok hilang, tidak ada damage (`punchWhiffed`).
3. **Menahan klik pada tile yang sudah hancur** ditolak sekali (`no_target`) lalu berhenti.
4. **Tombol Pukul di mobile tanpa target terpilih** tidak melakukan apa pun.
5. **hitsToBreak awal**: tanah 3, rumput 3, batu 6 (placeholder sampai mining dibahas). Drop = item blok itu sendiri.
6. **Inventory**: 24 slot, hotbar menampilkan 6 slot pertama; UI inventory penuh menunggu Phase 3.
7. **Fisika pemain** (config `player`): hitbox 24x44, runSpeed 230, akselerasi 600, gesekan 1600, gravitasi 1800,
   lompat 580 (sekitar 2,9 tile), maxFall 900. Nilai awal untuk disetel lewat playtest. Karakter tidak naik undakan
   1 tile otomatis; pemain melompat.
8. **Berlari**: satu kurva akselerasi; berlari menyala pada 130 px/s dan padam di bawah 105 px/s; kecepatan
   maksimum 230 px/s. Tafsir "intensitas gerakan" sebagai lamanya arah ditahan menunggu konfirmasi pengguna.
9. **Dunia awal** 100x60: permukaan landai (selisih antar kolom <= 1) sekitar 58% tinggi, tanah 4 lapis di bawah
   rumput, batu di bawahnya, tiga spesies pohon dekoratif di permukaan datar. Layer background belum dipakai.
10. **Pohon** di dunia hanya dekorasi (tahap Mature Tree); farming dan lima tahap berfungsi menunggu Phase 4.
11. **Latar** pixel art resolusi rendah (piksel 2x), tegas dan tanpa blur (opsi A pada Visual Direction).
12. **Autotile** memakai 4 tetangga; sudut dalam (diagonal) belum ditangani.
13. **Rendering terrain**: sprite per chunk dengan culling. Bila profiling di perangkat menunjukkan beban tinggi,
    ganti ke tekstur chunk ter-cache (tidak mengubah data atau simulasi).
14. **Atlas karakter**: 8 lapisan x 28 frame (224 sprite 32x48), 1024x512. Frame tetap 32x48 sesuai standar.
15. **Hotbar dan tombol** tidak menampilkan fitur yang belum berfungsi (tidak ada tombol pasang blok atau inventory
    penuh).
