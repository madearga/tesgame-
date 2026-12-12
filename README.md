# SELAT 99

**Bali → Lombok, menjelang malam.** Terbang di lima jalur, susun combo cincin emas, lalu pilih: pindah jalur atau pakai satu-satunya roll untuk menerobos badai?

Arcade terminal berbasis [Vercel Labs tui](https://github.com/vercel-labs/tui). Tidak perlu build.

## Main

Gunakan Node.js 24+ dan terminal UTF-8 berwarna minimal 72 kolom × 22 baris. Gunakan font monospace dengan dukungan karakter blok.

```sh
npm ci
npm start
```

| Tombol | Aksi |
| --- | --- |
| Enter | Lepas landas / ulang setelah kalah |
| ↑ ↓ atau W S | Geser satu jalur per ketukan |
| Spasi | Roll selama 0,48 detik |
| P | Jeda / lanjut |
| Q atau Ctrl+C | Keluar |

## Baca langit

- Ujung hidung `▶` menentukan kapan kamu melewati gerbang. Sayap tidak kena benturan. Tetap di tengah untuk cincin pertama, lalu naik satu jalur.
- `( o )` memberi 100 poin × combo, maksimum ×9. Jalur kosong aman tetapi memutus combo.
- `[ X ]` memutus combo dan mengurangi satu dari tiga nyawa. Roll tepat sebelum melintas untuk menjaga nyawa dan combo. Tiga cincin mengisi ulang roll.
- Setiap lima gerbang kecepatan naik. Akhirnya hanya jalur cincin yang bebas badai. Cincin berikutnya selalu berjarak paling jauh dua jalur.

Jika terminal terlalu kecil, permainan otomatis berhenti sementara. Perbesar lalu tekan P. Rekor disimpan saat kalah atau keluar di `$XDG_STATE_HOME/selat-99/best` (default `~/.local/state/selat-99/best`). Tanda `*` pada REKOR berarti penyimpanan bermasalah.

## Pengembangan

`npm test` menjalankan tes simulasi tanpa terminal. `flight.js` berisi aturan permainan, sedangkan `app.js` menangani tampilan, input dan rekor.
