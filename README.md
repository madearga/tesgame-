# SELAT 99

Terbang dari Bali ke Komodo lewat tiga rute. Hadapi 12–16 formasi pesawat di setiap rute, kumpulkan power-up, dan kalahkan tiga bos: **Pari Hitam**, **Naga Alas**, lalu **Gurita Komodo**. Satu rute berlangsung sekitar satu menit jika tembakanmu tepat sasaran. Operator radio **Rantau** menemani di panel bawah dan memberi peringatan singkat.

![Cuplikan simulasi SELAT 99 tanpa panel skor](preview.gif)

## Tiga rute

| Rute | Langit | Formasi khas | Bos |
| --- | --- | --- | --- |
| 1 · Bali–Lombok | Pesisir gunung, pelabuhan, senja | Baris, tukik, vee, pengawal | Pari Hitam: kipas peluru, tembakan terkunci tiap gelombang ketiga |
| 2 · Alas–Sumbawa | Sabana kering, api rumput, palem | Tawon menyambar, capit, pengangkut pecah, pengawal | Naga Alas: mengunci barisan, menyambar maju, lalu menembak tiga kali |
| 3 · Komodo–Flores | Malam badai, pulau karang, hujan | Pengorbit, penabrak, ranjau, pengangkut | Gurita Komodo: inti berlapis baja, hanya terbuka sebentar |

Rute dibuka berurutan. Layar jeda menampilkan **RUTE SELESAI**, lalu Enter memulai rute berikutnya dengan skor dan nyawa baru. Jika kalah, Enter mengulang rute yang sama; skor kembali ke nilai saat rute itu dimulai, jadi mengulang tidak menambah rekor. Setelah bos ketiga, kampanye selesai dan Enter memulai dari Bali lagi. Rekor terbaik disimpan seperti sebelumnya.

Setiap rute punya indikator di baris atas: `LV 2/3 ALAS / SUMBAWA`, nama area yang sedang dilewati, dan jumlah formasi. Saat rute dimulai, spanduk menampilkan nama rute dan bosnya.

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
| Enter | Mulai / rute berikutnya / ulang rute / ulang kampanye |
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

K dan A saling menggantikan. Jatuhkan lawan dalam selang 1,8 detik untuk menjaga combo hingga ×9. EMP terisi perlahan dan mendapat tambahan setiap lawan jatuh.

Kenali ancaman baru:

- **Tawon** menyambar cepat sambil menembak dua kali.
- **Capit** masuk dari atas dan bawah lalu mengunci di tengah; hindari badan pesawatnya.
- **Pengangkut** pecah menjadi dua pesawat kecil saat hancur.
- **Pengorbit** bergerak naik-turun; sulit dibidik, jadi tunggu di titik terendahnya.
- **Penabrak** diam sebentar, lalu melesat lurus. Lihat kilaunya dan pindah baris.
- **Ranjau** menjatuhkan peluru lambat seperti tirai.

Saat bos muncul, perhatikan tanda sebelum serangan:

- Pari Hitam mengipas peluru dan sesekali menembak ke arahmu.
- Naga Alas mengunci barisanmu, lalu menyambar maju dan menembak tiga kali. Garis putih di depannya menandai jalur sambar.
- Gurita Komodo berlapis baja. Tembakan hanya melukai saat intinya terbuka dan berwarna terang. Saat tertutup, ia memutar peluru melingkar.

Panel radio di bawah layar menampilkan potret operator, nama Rantau, indikator sinyal, dan satu kalimat pendek saat rute dimulai, bos muncul, nyawa kritis, EMP penuh, rute selesai, atau kampanye tamat. Panel butuh tinggi minimal 28 baris. Di layar lebih pendek, kalimat radio tampil satu baris di kaki layar tanpa potret.

Rekor disimpan saat selesai atau keluar di `$XDG_STATE_HOME/selat-99/best-arcade` (default `~/.local/state/selat-99/best-arcade`). Tanda `*` di samping TOP berarti penyimpanan bermasalah. Rekor slalom versi pertama tetap terpisah.

## Pengembangan

Dari folder proyek, jalankan `npm ci` lalu `npm start` untuk bermain tanpa instalasi global. `npm test` menjalankan simulasi: menang ketiga rute, transisi antar rute, ulang rute tanpa menambah skor, pemicu radio, mekanik bos, dan potret operator. `flight.js` mengatur kampanye, formasi dan bos, `art.js` menggambar kanvas 192 × 108 serta potret, dan `app.js` menghubungkan input, tampilan, panel radio, dan penyimpanan rekor.

Untuk memeriksa satu rute tanpa bermain dari awal, beri nomor rute: `node app.js 2` langsung mulai di Alas–Sumbawa, `node app.js 3` di Komodo–Flores.
