# LENTERA — Penjaga Langit Malam

[![LENTERA](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/arrafi97/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/arrafi97/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Entri untuk bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) ($100, 50 tempat berbayar).

## Gamenya

**LENTERA — Penjaga Langit Malam**: kamu Kunang, penjaga lentera kecil yang terbang di atas desa pada malam hari. Tangkap bintang jatuh, hindari awan gelap yang membawa petir.

- **Satu aturan, sepuluh detik:** gerakkan Kunang, tangkap bintang. Bintang emas bernilai 50 poin tapi jatuh di dekat awan gelap — makin berani, makin besar skor.
- **Kedalaman:** kombo beruntun sampai x8 (bintang yang jatuh ke tanah memutus kombo), bonus "NYARIS!" +5 untuk bintang yang lolos tipis, dash (Spasi) dengan cooldown, pola spawn yang meningkat tiap gelombang — hujan, aliran, kipas, dan "gold rush" yang dijaga dua awan gelap.
- **Lengkap:** skor di atas, tiga lentera nyawa di pojok kanan, nomor gelombang + progres kuota di kiri, layar judul, jeda, dan game over yang menampilkan skor akhir, gelombang, bintang yang ditangkap, dan skor terbaik. Restart instan dengan R.
- **Tampilan:** langit malam ungu-oranye, bulan, desa dengan kubah masjid dan jendela hangat, kunang-kunang di sawah — semua digambar dengan kode, tanpa aset. Suara disintesis dengan WebAudio (melodi pentatonik + efek tangkap/kena/dash).

## Cara main

Buka `game/index.html` di desktop Chrome (atau jalankan `node serve.ts` lalu buka http://localhost:8080).

| Kontrol | Fungsi |
| --- | --- |
| Mouse / ← → ↑ ↓ / WASD | Terbang |
| Spasi / klik | Dash |
| P | Jeda |
| M | Suara on/off |
| R | Main lagi (instan) |

Tidak ada network request, tidak ada library — hanya file statis di `game/`.

## Struktur

```
main.ts            program hand-in: menyalin game/ + screenshots/ ke /output,
                   menulis dossier.json via vendor/makefun-game.ts
game/
  index.html       halaman game (canvas 1280x720)
  src/
    config.js      semua tuning: ukuran, kecepatan, skor, palet
    random.js      RNG ber-seed + helper (dipakai mode screenshot)
    audio.js       semua suara disintesis WebAudio, tanpa file audio
    input.js       keyboard + mouse
    world.js       simulasi: penjaga, bintang, awan, gelombang, partikel
    render.js      semua gambar: langit, desa, penjaga, HUD, layar menu
    shots.js       penggerak screenshot deterministik (?shot=...&seed=...)
    main.js        loop game + state machine (judul/main/jeda/game over)
screenshots/      4 render asli dari kode game (cover: gameplay gelombang 3)
```

## Screenshot

1. `1-cover.jpg` — gameplay gelombang 3 (skor, nyawa, kombo, bintang emas, awan gelap)
2. `2-start.jpg` — layar judul + cara main
3. `3-wave.jpg` — gelombang 5, banner + "NYARIS! +5"
4. `4-gameover.jpg` — game over dengan skor akhir 4860

## Verifikasi lokal

```sh
node take-shots.mjs   # render 4 screenshot (Playwright headless Chromium)
node playtest.mjs     # 17 cek: judul, gerak, tangkap, dash, jeda, kena, game over, restart
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # dua run -> dossier.json byte-identik
```

## Lisensi

MIT — lihat [LICENSE](LICENSE).
