# SELAT 99

Terbang dari Bali ke Lombok. Hadapi 12 formasi pesawat di atas selat, kumpulkan power-up dan kalahkan **Pari Hitam** sebelum nyawa habis. Satu misi berlangsung sekitar satu menit jika tembakanmu tepat sasaran.

![Cuplikan simulasi SELAT 99 tanpa panel skor](preview.gif)

## Main di terminal

Gunakan Node.js 24+ dan terminal UTF-8 berwarna minimal 72 kolom × 24 baris. Tidak perlu build.

Instal sekali dari GitHub:

```sh
npm install -g git+https://github.com/madearga/tesgame-.git
```

Lalu dari folder mana pun:

```sh
selat
```

Pastikan Git tersedia dan folder perintah global npm ada di `PATH`. Ulangi perintah instalasi untuk memperbarui game. Untuk menghapusnya, gunakan `npm uninstall -g selat-99`.

Game memakai [Vercel Labs tui](https://github.com/vercel-labs/tui). Untuk detail terbaik, gunakan Kitty atau Ghostty langsung tanpa tmux. Di terminal biasa, `tui` merender dua piksel per sel dengan karakter blok. Coba 144 × 44 atau lebih besar dan aktifkan truecolor. Jika gerak tersendat lewat SSH, jalankan secara lokal.

| Tombol | Aksi |
| --- | --- |
| Enter | Mulai / ulang setelah menang atau kalah |
| WASD / panah | Bergerak bebas. Tembakan otomatis. |
| Spasi | EMP saat penuh: bersihkan peluru lawan dan kebal selama 0,85 detik |
| P | Jeda / lanjut |
| Q atau Ctrl+C | Keluar |

Terminal tanpa protokol keyboard Kitty memperkirakan durasi tombol dari pengulangan input. Ketuk untuk koreksi kecil. Saat ukuran layar terlalu kecil, permainan otomatis dijeda. Perbesar lalu tekan P.

## Baca langit

Pesawat bertanda kuning membawa bonus. Terbang melewati kapsul untuk mengambilnya:

- **K · Kipas** — tiga tembakan menyebar.
- **A · Arus** — tembakan mengikuti sasaran di depan.
- **H · Hati** — tambah satu nyawa, maksimum lima.

K dan A saling menggantikan. Jatuhkan lawan dalam selang 1,8 detik untuk menjaga combo hingga ×9. EMP terisi perlahan dan mendapat tambahan setiap lawan jatuh. Saat bos muncul, perhatikan mata di tengahnya sebelum rentetan berikutnya.

Rekor disimpan saat selesai atau keluar di `$XDG_STATE_HOME/selat-99/best-arcade` (default `~/.local/state/selat-99/best-arcade`). Tanda `*` di samping TOP berarti penyimpanan bermasalah. Rekor slalom versi pertama tetap terpisah.

## Pengembangan

Dari folder proyek, jalankan `npm ci` lalu `npm start` untuk bermain tanpa instalasi global. `npm test` menjalankan simulasi, termasuk satu penerbangan lengkap hingga menang. `flight.js` mengatur permainan, `art.js` menggambar kanvas 192 × 108, dan `app.js` menghubungkan input, tampilan serta penyimpanan rekor.
