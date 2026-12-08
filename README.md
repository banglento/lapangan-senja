[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/banglento/lapangan-senja/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/banglento/lapangan-senja/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Lapangan Senja — Street Soccer 5v5

Street soccer 5 lawan 5 di lapangan kampung saat senja. **Senja FC** (oranye)
melawan **Malam FC** (teal gelap) dalam pertandingan 2 menit: oper, tembak,
sprint, dan jaga stamina sampai peluit akhir.

## Cara main

- **WASD / panah** — gerakkan pemain yang dikontrol (lingkaran kuning)
- **X atau klik mouse** — oper ke rekan setim ke arah klik
- **Space, atau klik dekat gawang lawan** — tembak (bola naik, bayangan tetap di rumput)
- **Shift** — sprint (pakai stamina; habis berarti jalan pelan dulu)
- **Tab** — ganti ke pemain terdekat bola
- **R** — main lagi setelah peluit akhir

Kiper AI menjaga gawang, bek menekan pembawa bola, penyerang membuka ruang.
Tembakan jauh lebih lemah dari tembakan dekat — susun serangan, jangan asal
blast. Gol dirayakan penonton dengan sorakan "GOOOL!" dan confetti.

## Cara jalanin

```sh
node serve.ts
```

Lalu buka http://localhost:8080 di desktop Chrome. Game ini file statis
murni (vanilla JS + canvas, tanpa library dan tanpa network request).

## Screenshot

- `?shot=cover` — tengah pertandingan, 1-0, 01:23 tersisa
- `?shot=goal` — momen gol, GOOOL! + confetti, 2-1
- `?shot=end` — layar akhir pertandingan, skor 2-1

## Lisensi

MIT — lihat `LICENSE`.
