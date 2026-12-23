# Arsitektur Terranova (Phase 0)

Mengikuti Rancangan Teknis v0.4. Prinsip utama: **simulasi game dipisah dari rendering dan UI** agar multiplayer
dapat ditambahkan kemudian.

## Lapisan dan aturan impor

| Lapisan           | Isi                                                      | Boleh mengimpor             |
| ----------------- | -------------------------------------------------------- | --------------------------- |
| `src/core`        | clock, event bus, RNG, loop langkah tetap, command, grid | hanya `src/core`            |
| `src/config`      | konfigurasi dan validasi                                 | -                           |
| `src/data`        | skema (zod), definisi item/blok, tabel ID                | `src/core` (konstanta tile) |
| `src/i18n`        | kamus Bahasa Indonesia, translator fail-fast             | -                           |
| `src/persistence` | antarmuka `SaveRepository`, implementasi in-memory       | -                           |
| `src/boot`        | pemeriksaan startup (config + data + terjemahan)         | config, data                |
| `src/render`      | PixiJS: atlas, scene uji                                 | core, data                  |
| `src/ui`          | HTML/CSS: panel debug, layar galat                       | core (tipe), i18n           |
| `src/platform`    | akses API browser (jam sistem)                           | core                        |

`src/core` ditegakkan oleh ESLint (`eslint.config.js`) dan diuji di `tests/lint/coreBoundary.test.ts`:
tidak boleh mengimpor `pixi.js`, `render`, `ui`, `platform`, `audio`; tidak boleh memakai `window`, `document`,
`localStorage`, `fetch`, dst.; dan tidak boleh memakai `Math.random`, `Date.now`, `new Date`, `performance.now`
(sumber waktu dan acak disuntikkan lewat `Clock` dan `SeededRng` agar simulasi deterministik).

## Inti simulasi (`src/core`)

- **FixedStepLoop** — akumulator langkah tetap (60 Hz), batas langkah per frame, pembuangan kelebihan waktu,
  `alpha` untuk interpolasi render.
- **Clock / ManualClock** — waktu disuntikkan; `systemClock` hidup di `src/platform`.
- **EventBus** — event bertipe, urutan listener terjamin.
- **SeededRng** (sfc32) — deterministik, state dapat disimpan, `fork(label)` untuk aliran independen.
- **CommandPipeline** — semua perubahan state lewat command `{ type, actorId, payload }`: validasi, apply,
  lalu event dikirim hanya jika apply sukses. Jalur yang sama untuk pemain, bot, dan kelak pemain jarak jauh.
- **TileGrid** — dua layer (foreground/background), chunk 20x20 dengan `Uint16Array`, alokasi lazy, data meta
  jarang per tile, pelacakan dirty/version per chunk. Koordinat bertanda: titik (0,0) tetap dan batas dunia dapat
  bernilai negatif (disiapkan untuk ekspansi ke kiri/atas pada Phase 2B). Tile di luar batas = `OUT_OF_BOUNDS`.
- **FrameStats** — rata-rata, FPS, p95 dengan ring buffer.

## Data

Definisi item dan blok ada di `src/data/definitions/*.json`, divalidasi zod saat startup (fail-fast) beserta
referensi silang (blok harus terhubung ke Item Database, sprite harus ada di atlas, terjemahan harus ada).
Runtime memakai ID numerik (`IdTable`, 0 = udara); save kelak menyimpan tabel numerik-ke-string.

## Ukuran dunia dan chunk

`chunkSize = 20` karena seluruh ukuran yang ditetapkan (100, 60, 300, 180, 20, 40, 60) adalah kelipatan 20.
Dunia awal = 5x3 chunk, maksimum = 15x9 chunk. `validateConfig` menolak ukuran yang bukan kelipatan chunk.

## Simulasi game (`src/core/game`)

`Simulation` memiliki state (grid, pemain, drop), `CommandPipeline` (`setMove`, `setJump`, `punch`), dan bus event
(`punchStarted`, `blockHit`, `blockBroken`, `punchWhiffed`, `dropSpawned`, `itemPickedUp`). Satu `step()` = 1/60 detik:
fisika pemain, Punch (benturan pada langkah ke-9, divalidasi ulang), fisika drop, pickup. Render hanya membaca state
(dengan interpolasi `alpha`) dan mendengarkan event untuk retak, percikan, dan pembangunan ulang chunk.
Jangkauan Punch dihitung oleh `core/interaction/range` (berbasis tile); fungsi yang sama dipakai validasi command dan
penggambar grid debug.

## Atlas

`terrain` (autotile + retak), `character` (8 lapisan x 28 frame), `trees`, `misc` (drop, ikon, ikon UI, efek, matahari,
awan), serta `bg-hills-far/near.png` sebagai tekstur terpisah yang diulang. Nama frame: lihat `docs/SPRITES.md`.

## Belum ada

Inventory penuh, farming, splicing, crafting, ekonomi, bot, IndexedDB, ekspansi dunia, audio.

Gerak karakter, kamera/zoom, blok yang dapat diubah, inventory, penyimpanan IndexedDB, ekspansi dunia,
audio. Lihat Rancangan Teknis v0.4 Bagian 4 untuk urutan fase.
