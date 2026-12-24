# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · [Español](../es/README.md) · [Français](../fr/README.md) · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · **Bahasa Indonesia** <!-- languages -->

Simpan setiap versi folder Anda dan kembali ke masa lalu kapan saja. Dibuat untuk orang yang sama sekali tidak mengerti pemrograman: semuanya dilakukan dengan mouse, tanpa mengetik perintah apa pun.

Tidak perlu lagi menyimpan “akhir”, “akhir 2”, dan “benar-benar akhir”. Kalau ada yang rusak, kembali saja seperti sebelumnya. Mencoba cara lain pun tidak akan mengacaukan file asli.

## Unduh

| Komputer Anda | File pemasang |
| --- | --- |
| Mac (chip Apple M1 atau lebih baru, macOS 13 atau lebih baru) | **[Unduh untuk Mac](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 atau 11 (64-bit) | **[Unduh untuk Windows](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

Gratis, dan Git tidak perlu dipasang terpisah. Mac dengan chip Intel saat ini belum didukung.

Tampilan tersedia dalam 14 bahasa: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. Saat pertama kali dibuka, aplikasi mengikuti bahasa komputer Anda. Setelah itu bisa diganti di “Pengaturan”.

**Baru pertama kali?** Ikuti [panduan bergambar](guide.md) langkah demi langkah, mulai dari pemasangan. Anda juga bisa [mengunduh versi PDF](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/id/VersionHelper-guide.pdf) untuk dicetak atau dibagikan.

> **Ini versi uji coba.** Cobalah dulu dengan folder latihan. Di Windows, pemasangan dan pembaruan otomatis sudah dipastikan berjalan di komputer sungguhan, tetapi fungsi lainnya belum diuji sepenuhnya. Kalau ada masalah, silakan [beri tahu kami](https://github.com/boatman3132/version-helper-for-git/issues).

![Riwayat: semua versi yang disimpan ada di sini dan bisa dilihat kembali kapan saja](history.webp)

### Memasang di Mac

1. Buka file yang diunduh, lalu seret “Version Helper for Git” ke “Aplikasi”.
2. Buka dari “Aplikasi”. Mac akan memberi tahu bahwa aplikasi tidak dibuka. Klik **“Selesai”**, jangan klik “Pindahkan ke Tong Sampah”.
3. Buka “Pengaturan Sistem”, masuk ke “Privasi & Keamanan”, gulir ke bawah sampai “Keamanan”, lalu klik **“Tetap Buka”**. Kalau ditanya lagi, klik **“Tetap Buka”** sekali lagi dan masukkan kata sandi Mac ini.

Ini hanya perlu saat pertama kali membuka aplikasi setelah setiap pemasangan.

### Memasang di Windows

1. Klik dua kali file yang diunduh. Aplikasi akan terpasang dan terbuka sendiri. Kalau browser memperingatkan bahwa file ini jarang diunduh, pilih untuk tetap menyimpannya.
2. Kalau muncul layar perlindungan biru, klik **“Info selengkapnya”** (More info), lalu **“Tetap jalankan”** (Run anyway).
3. Setelah itu, Anda juga bisa mengklik kanan folder mana pun dan memilih “Buka dengan Version Helper” (di Windows 11, klik dulu pilihan paling bawah di menu untuk menampilkan opsi lainnya).

Di beberapa komputer Windows 11, Smart App Control sedang aktif. Fitur ini memblokir sepenuhnya perangkat lunak tanpa tanda tangan dan tidak menyediakan **“Tetap jalankan”**. Saat ini aplikasi belum bisa dipasang di komputer seperti itu.

### Mengapa ada peringatan keamanan?

Hanya perangkat lunak yang pengembangnya membayar tanda tangan Apple dan Microsoft yang terbuka tanpa peringatan. Versi uji coba gratis ini belum punya tanda tangan. Unduh hanya dari halaman ini. Seluruh kodenya terbuka di sini, jadi kalau ragu, mintalah teman yang mengerti pemrograman untuk memeriksanya.

### Pembaruan

Kalau ada versi baru, aplikasi akan bertanya saat dibuka. Klik “Perbarui”, dan aplikasi akan mengunduh lalu beralih ke versi baru dengan sendirinya. Proyek dan pengaturan tetap tersimpan. Anda juga bisa memilih untuk selalu memperbarui otomatis, atau mematikan pemeriksaan di “Pengaturan”.

Versi 0.3.1 dan sebelumnya belum punya fungsi ini. Unduh file pemasang yang baru, lalu pasang sekali lagi.

## Mulai memakai

1. Pilih atau seret sebuah folder, lalu klik “Mulai kelola”.
2. Setelah mengubah file, lihat perubahannya di “Simpan versi”, tulis keterangan singkat, lalu klik “Simpan versi ini”. Pertama kali, nama Anda akan ditanyakan, dan nanti bisa diubah di “Pengaturan”.
3. Untuk kembali ke masa lalu, pilih versi di “Riwayat” dan klik “Pergi ke versi ini” untuk melihat keadaannya dulu. Setelah selesai, Anda bisa kembali ke versi terbaru. Kalau yakin ingin memakai lagi isi saat itu, klik “Pulihkan versi ini”.
4. Versi penting bisa diberi label. Kalau versinya sudah banyak, cari saja di “Riwayat”: label, keterangan, nama file, tanggal, dan isi yang berubah semuanya bisa ditemukan, termasuk teks di file Word, Excel, dan PDF.

Gambar setiap langkah, serta cara memakai cabang, mengurungkan perubahan, dan cadangan di cloud, ada di [panduan](guide.md).

![Simpan versi: di kiri file yang berubah, di kanan isi perubahannya](save.webp)

Untuk file teks, gambar, Word (.docx), Excel (.xlsx), dan PDF, perubahannya bisa langsung dilihat. Di Word dan PDF, kata yang berubah diberi tanda. Di Excel, terlihat sel mana yang berubah dan dari nilai apa menjadi apa:

<img src="guide/excel.webp" width="464" alt="Perubahan di anggaran.xlsx: harga penginapan berubah dari 3.600 menjadi 3.200, dan ada tambahan baris asuransi">

File Anda tetap di komputer sendiri, dan aplikasi tidak mengumpulkan data apa pun. Isi file hanya diunggah kalau Anda sendiri mengatur “Cadangan di cloud”, dan hanya ke tempat yang Anda tentukan. Aplikasi memeriksa di GitHub apakah ada versi baru, tetapi hanya membaca informasi versi. Ini bisa dimatikan di “Pengaturan”.

## Dua mode

Klik “Pengaturan” di kiri bawah untuk berganti mode (pintasan: Command + koma di Mac, Ctrl + koma di Windows). Kedua mode memakai riwayat yang sama, jadi bisa diganti kapan saja tanpa memengaruhi file.

- **Mode sederhana** (bawaan): hanya fungsi yang paling sering dipakai, tidak perlu mengenal Git.
- **Mode Git lengkap**: semua yang ada di mode sederhana, ditambah fungsi lanjutan seperti menyiapkan file, menyisihkan perubahan, dan rebase, semuanya tetap dengan mouse.

![Pengaturan: mengubah nama, memilih mode, dan menentukan cara memperbarui saat ada versi baru](modes.webp)

<details>
<summary>Daftar fungsi (dengan istilah Git)</summary>

Ada di kedua mode:

| Di aplikasi | Di Git |
| --- | --- |
| Mulai kelola (cabang utamanya bernama main) | init（主分支為 main） |
| Simpan versi ini (file bisa dipilih) | add + commit |
| Buang perubahan (isinya masuk dulu ke Tong Sampah) | restore |
| Urungkan penyimpanan terakhir | reset --soft |
| Pergi ke versi ini | checkout |
| Pulihkan versi ini (sebagai versi baru, riwayat tidak dihapus) | restore + commit |
| Membuat, berpindah, mengganti nama, dan menghapus cabang | branch / switch |
| Menggabungkan cabang dan memilih bagian mana yang dipertahankan | merge |
| Riwayat berupa garis waktu dan diagram | log --graph |
| Mencari di riwayat (label, keterangan, nama file, tanggal, isi yang berubah) | log --grep / -S |
| Menyimpan salinan file lama | show |
| Menambahkan dan menghapus label (cloud ikut diperbarui saat sinkron) | tag / tag -d |
| Mengabaikan file | .gitignore |
| Cadangan di cloud, sinkronisasi, mengunduh proyek | remote / fetch / merge / push / clone |

Hanya di mode Git lengkap:

| Di aplikasi | Di Git |
| --- | --- |
| Menyiapkan dan mengeluarkan file (seluruhnya atau sebagian) | stage / unstage / hunk |
| Menambahkan ke commit terakhir | commit --amend |
| Menyisihkan perubahan dan mengambilnya lagi | stash |
| Memilih cara menggabungkan (termasuk menjadi satu commit) | merge --no-ff / --ff / --squash |
| Rebase cabang | rebase |
| Merapikan commit: mengubah keterangan, urutan, menyatukan, menghapus | rebase -i |
| Menerapkan ke cabang saat ini | cherry-pick |
| Balikkan commit ini | revert |
| Reset ke sini (tiga cara) | reset --soft / --mixed / --hard |
| Fetch, pull, push, push paksa | fetch / pull / push / push --force-with-lease |
| Beberapa remote, push label, menghapus cabang dan label di remote | remote / push --tags / push --delete |
| Log aktivitas (bisa mengambil kembali commit yang sudah tidak ada di cabang mana pun) | reflog |
| Melihat siapa yang mengubah tiap baris, riwayat satu file | blame / log |

Tidak termasuk: submodul (submodule), beberapa folder kerja (worktree), pencarian biner (bisect), menyiapkan per baris, dan jendela perintah.

</details>

## Masalah dan saran

Buka [halaman laporan masalah](https://github.com/boatman3132/version-helper-for-git/issues), klik “New issue”, lalu tulis apa yang Anda lakukan dan pesan apa yang muncul (perlu akun GitHub). Sebelum mengambil tangkapan layar, pastikan tidak ada hal pribadi yang terlihat.

## Lisensi

Kode ini memakai [lisensi MIT](../../LICENSE), jadi siapa pun boleh memakai, mengubah, dan menyebarkannya kembali. Git dan perangkat lunak lain yang disertakan punya lisensi masing-masing, lihat [lisensi pihak ketiga](../../THIRD-PARTY-NOTICES.md).

Ini bukan perangkat lunak resmi Git dan tidak berhubungan dengan proyek Git. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## Untuk pengembang

- `npm install`, `npm start`: mode pengembangan (Electron diunduh otomatis saat pertama kali dijalankan)
- `npm test`: pengujian fungsi inti
- `npm run test:ui`: pengujian yang mengoperasikan jendela sungguhan dengan mouse (atur `APP` untuk menguji aplikasi yang sudah dikemas)
- `npm run test:random`: mengubah file dan menekan berbagai fungsi secara acak, memeriksa bahwa tidak ada isi yang hilang dan tidak ada yang macet
- `npm run docs`: mengikuti panduan di jendela sungguhan dalam 14 bahasa, mengambil ulang gambar README dan panduan, lalu membuat PDF. Tambahkan kode bahasa untuk mengerjakan sebagian saja, misalnya `npm run docs -- en ja`
- Tambahkan `LIKE_WINDOWS=1` pada ketiga pengujian di atas untuk memakai nilai bawaan Git yang disertakan di versi Windows
- `npm run test:update`: benar-benar memperbarui aplikasi Mac yang sudah dikemas satu kali (harus dikemas dulu)
- `npm run build`: menguji, mengemas versi Mac dan Windows ke `dist/`, memeriksa bahwa kode keduanya sama, lalu menjalankan satu pembaruan otomatis (perlu Mac dengan chip Apple)
- Setelah dijalankan sekali, di Mac Anda bisa mengklik dua kali `開啟測試版.command` untuk menguji sambil mengubah kode. Saat kode berubah, aplikasi memperbarui diri dan kembali ke folder yang sama. Folder yang dibuka adalah folder sungguhan, jadi pakailah folder latihan

`src/core` berisi operasi Git, pencarian, dan pembaruan otomatis, `src/main` berisi jendela dan fungsi sistem, `src/renderer` berisi tampilan. `src/lang` berisi terjemahan, satu file per bahasa, dengan teks asli di kiri dan terjemahan di kanan. Setelah mengubahnya, jalankan `npm test` untuk memeriksa apakah ada yang terlewat. File `full.js` di `core` dan `renderer` adalah bagian tambahan untuk mode Git lengkap. Versi Mac dan Windows memakai seluruh kode yang sama.
