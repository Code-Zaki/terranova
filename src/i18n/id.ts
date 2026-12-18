/** Kamus Bahasa Indonesia. Seluruh teks yang tampil ke pemain berasal dari sini. */
export const id = {
  'app.title': 'Terranova',
  'app.tagline': 'Build Your Own World.',
  'item.basic_dirt.name': 'Tanah',
  'item.basic_grass.name': 'Rumput',
  'item.basic_stone.name': 'Batu',
  'debug.fps': 'FPS',
  'debug.frameTime': 'Waktu frame',
  'debug.average': 'rata-rata',
  'debug.viewport': 'Viewport',
  'debug.renderer': 'Renderer',
  'debug.scene': 'Scene uji Phase 0',
  'debug.sceneMode.integer': 'skala bulat {scale}x',
  'debug.sceneMode.fractional': 'skala pecahan {scale}x',
  'debug.hint': 'Ketuk atau klik kanvas untuk mengganti skala. F3 menyembunyikan panel ini.',
  'error.startup.title': 'Terranova gagal dimulai',
  'error.startup.hint': 'Perbaiki masalah di bawah, lalu muat ulang halaman.',
} as const satisfies Record<string, string>;
