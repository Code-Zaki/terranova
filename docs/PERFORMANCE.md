# Mengukur performa

## Panel debug

Panel di kiri atas menampilkan FPS, waktu frame rata-rata, **p95**, viewport, DPR, dan renderer. F3 menyembunyikan
panel; ketuk panel untuk mode ringkas. Target Phase 1 (usulan): p95 frame time <= 16,7 ms di perangkat 60 Hz yang
memadai; angka perangkat rendah dicatat sebagai baseline.

## Simulasi perangkat lambat (CPU throttle)

Chrome/Edge desktop: DevTools -> tab **Performance** -> ikon roda gigi -> **CPU: 4x slowdown** (atau 6x).
Muat ulang halaman dan catat FPS dan p95 dari panel debug.

Android: sambungkan ponsel dengan USB debugging, buka `chrome://inspect`, dan ukur langsung di perangkat.

## Yang dicatat per pengujian

Perangkat/peramban, DPR, mode skala (bulat/pecahan), FPS rata-rata, p95, dan apakah ada garis celah antar tile.
