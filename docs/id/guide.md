# Panduan Penggunaan Version Helper

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · [English](../en/guide.md) · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · [Deutsch](../de/guide.md) · [Español](../es/guide.md) · [Français](../fr/guide.md) · [Italiano](../it/guide.md) · [Português (Brasil)](../pt-BR/guide.md) · [Русский](../ru/guide.md) · [Tiếng Việt](../vi/guide.md) · [ไทย](../th/guide.md) · **Bahasa Indonesia** <!-- languages -->

Panduan ini untuk Anda yang baru pertama kali memakai Version Helper. Anda tidak perlu bisa pemrograman atau mengenal Git, dan semuanya dilakukan dengan mouse.

Teks seperti **“Simpan versi ini”** adalah tombol atau tulisan yang akan Anda lihat di layar. Di Windows, tampilannya hampir sama dengan gambar di sini.

> **Hanya ingin dasarnya dulu?** Baca bab 1 sampai 4, lalu Anda sudah bisa mulai. Sisanya bisa dibaca saat diperlukan.

1. [Apa gunanya untuk Anda](#1-apa-gunanya-untuk-anda)
2. [Memasang](#2-memasang)
3. [Pertama kali memakai](#3-pertama-kali-memakai)
4. [Pemakaian sehari-hari](#4-pemakaian-sehari-hari)
5. [Kembali ke masa lalu](#5-kembali-ke-masa-lalu)
6. [Salah ubah atau salah simpan](#6-salah-ubah-atau-salah-simpan)
7. [Mencoba cara lain](#7-mencoba-cara-lain)
8. [Mencadangkan ke cloud](#8-mencadangkan-ke-cloud)
9. [Pertanyaan umum](#9-pertanyaan-umum)
10. [Semua dalam satu halaman](#10-semua-dalam-satu-halaman)

## 1. Apa gunanya untuk Anda

Apakah di folder Anda juga ada “Laporan”, “Laporan akhir”, “Laporan akhir 2”, dan “Laporan benar-benar akhir”?

Dengan Version Helper, cukup simpan satu file. Setiap kali selesai satu tahap, klik **“Simpan versi ini”**, dan keadaan seluruh folder saat itu akan diingat. Kalau nanti ada yang rusak atau Anda berubah pikiran, Anda bisa kembali kapan saja.

Ini seperti titik simpan dalam permainan: setelah disimpan, Anda bebas mencoba apa pun.

| Kata yang akan Anda lihat | Artinya |
| --- | --- |
| Folder | Tempat menyimpan file Anda. Version Helper menjaga semua file di dalamnya. |
| Versi, disebut juga commit | Titik simpan, yaitu keadaan seluruh folder pada saat itu. |
| Cabang (Branch) | Jalur terpisah untuk isi yang sama, tempat Anda bisa mencoba dengan tenang. Baru dipakai di bab 7. |

**Apa bedanya dengan menyimpan seperti biasa?** Saat menyimpan di Word, hanya keadaan terakhir yang tersisa. Saat menyimpan versi di Version Helper, setiap keadaan tetap ada. Jadi lakukan keduanya: simpan dulu di Word, lalu simpan versi di Version Helper.

## 2. Memasang

Buka [halaman unduhan](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/id/README.md#unduh) dan unduh file pemasang yang sesuai dengan komputer Anda.

### Mac

Diperlukan chip M1 atau lebih baru dan macOS 13 atau lebih baru. Kalau ragu, buka menu Apple di kiri atas layar, lalu pilih “Mengenai Mac Ini”. Kalau tertulis “Chip”, bisa dipakai. Kalau tertulis “Prosesor”, Mac itu belum didukung.

1. Buka file yang diunduh, lalu seret “Version Helper for Git” ke “Aplikasi”.
2. Buka dari “Aplikasi”. Mac akan memberi tahu bahwa aplikasi tidak dibuka. Klik **“Selesai”**, jangan klik “Pindahkan ke Tong Sampah”.
3. Buka “Pengaturan Sistem”, masuk ke “Privasi & Keamanan”, gulir ke bawah sampai “Keamanan”, lalu klik **“Tetap Buka”**. Kalau ditanya lagi, klik **“Tetap Buka”** sekali lagi dan masukkan kata sandi Mac ini.

### Windows 10 atau 11

1. Klik dua kali file yang diunduh. Aplikasi akan terpasang dan terbuka sendiri. Kalau browser memperingatkan bahwa file ini jarang diunduh, pilih untuk tetap menyimpannya.
2. Kalau muncul layar perlindungan biru, klik **“Info selengkapnya”** (More info), lalu **“Tetap jalankan”** (Run anyway). Kalau **“Tetap jalankan”** tidak ada, pengaturan komputer itu tidak mengizinkannya dan aplikasi belum bisa dipasang.

> **Mengapa ada peringatan keamanan?** Hanya perangkat lunak dengan tanda tangan berbayar dari Apple dan Microsoft yang terbuka tanpa peringatan. Versi uji coba gratis ini belum punya tanda tangan, jadi langkah ini perlu dilakukan setiap kali memasang. Unduh hanya dari halaman di atas.

## 3. Pertama kali memakai

Cobalah dulu dengan folder latihan. Setelah terbiasa, pakailah untuk data penting.

### Langkah 1: Pilih folder

Buka Version Helper, lalu klik **“Pilih folder”** atau seret folder ke jendela.

<img src="guide/start.webp" width="760" alt="Layar awal, di tengahnya ada “Pilih folder”">

> Pilih folder yang isinya hanya satu urusan, misalnya buklet perjalanan. Jangan memilih seluruh folder “Dokumen” atau “Desktop”.

### Langkah 2: Mulai kelola

Klik **“Mulai kelola”**. Langkah ini tidak mengubah file Anda sama sekali.

<img src="guide/begin.webp" width="405" alt="Pertanyaan apakah ingin mulai mengelola, di kanan bawah ada “Mulai kelola”">

### Langkah 3: Simpan versi pertama

Sekarang Anda akan melihat layar ini. Ikuti nomor pada gambar:

<img src="guide/first.webp" width="760" alt="Layar untuk menyimpan versi, dengan tanda pada daftar file, kotak keterangan, dan “Simpan versi ini”">

- ① Semua file di dalam folder ada di sini dan sudah dicentang.
- ② Tulis keterangan singkat. Boleh juga dikosongkan, nanti terisi otomatis.
- ③ Klik **“Simpan versi ini”**.

Saat pertama kali menyimpan, nama Anda akan ditanyakan untuk mencatat siapa yang menyimpan versi itu. Email boleh dikosongkan. Klik **“OK”** dan selesai. Lain kali tidak akan ditanyakan lagi, dan nama bisa diubah di **“Pengaturan”**.

Sekarang Anda punya titik simpan pertama.

## 4. Pemakaian sehari-hari

Setiap kali hanya ada tiga hal yang dilakukan:

1. Buka file seperti biasa, ubah, lalu simpan.
2. Kembali ke Version Helper. File yang berubah akan muncul sendiri.
3. Tulis keterangan singkat, lalu klik **“Simpan versi ini”**.

<img src="guide/save.webp" width="760" alt="Layar setelah file diubah, dengan tanda pada file yang berubah, isi perubahannya, kotak keterangan, dan “Simpan versi ini”">

- ① File yang berubah. Hapus centang pada file yang tidak ingin disertakan kali ini.
- ② Apa yang berubah. Hijau berarti ditambahkan, merah berarti dihapus.
- ③ Tulis apa yang Anda ubah. Makin jelas, makin mudah dicari nanti.
- ④ Klik di sini dan titik simpan bertambah satu. Kalau ada centang yang dihapus, tulisan tombol menjadi seperti **“Simpan 1 file yang dipilih”**. Klik saja seperti biasa.

**Perubahan di Word, Excel, dan PDF juga bisa dilihat.** Di Word, kata yang berubah diberi tanda:

<img src="guide/word.webp" width="464" alt="Perubahan di proposal.docx: biaya berubah dari NT$5.650 menjadi NT$5.450, dan ada tambahan paragraf tentang pendaftaran">

Di Excel, sel yang berubah diberi tanda. Sel abu-abu bukan Anda yang mengubah, melainkan hasil rumus yang ikut berubah:

<img src="guide/excel.webp" width="464" alt="Perubahan di anggaran.xlsx: harga penginapan berubah dari 3.600 menjadi 3.200, dan ada tambahan baris asuransi">

Di PDF, kata yang berubah juga diberi tanda, lengkap dengan nomor halamannya:

<img src="guide/pdf.webp" width="464" alt="Perubahan di halaman 2 informasi.pdf: waktu kumpul berubah dari 7:30 menjadi 7:10, dan ada tambahan pengingat membawa kartu BPJS Kesehatan">

Yang dibandingkan hanya teks dan angka. Kalau Anda hanya mengubah font, warna, atau tata letak, yang muncul adalah **“Teks tidak berubah”**.

Kalau Anda menambahkan satu halaman di bagian awal file Word atau PDF, semua nomor halaman di daftar isi ikut bergeser. Kalau Anda menambahkan satu referensi, [3] yang ada setelahnya menjadi [4]. Nomor-nomor ini bukan Anda yang mengubah, jadi tidak ditandai satu per satu. Hanya ada satu baris di paling atas, misalnya **“5 nomor halaman di daftar isi ikut berubah.”**

Untuk beberapa file, perubahannya belum bisa dilihat, tetapi isinya tetap disimpan lengkap: file .doc dan .xls lama, file dengan kata sandi, serta PDF dari hasil pindai atau foto (satu halaman berupa satu gambar tanpa teks di dalamnya).

**Kapan sebaiknya menyimpan versi?** Saat satu bagian selesai, sebelum perubahan besar, sebelum diserahkan ke orang lain, dan di akhir hari kerja. Sering menyimpan tidak masalah.

**Apakah harus selalu terbuka?** Tidak. Buka saja saat ingin menyimpan versi. Klik folder Anda di **“Terakhir dibuka”** untuk kembali.

## 5. Kembali ke masa lalu

Klik **“Riwayat”** di kiri. Semua versi yang pernah disimpan ada di sini, yang terbaru paling atas. Klik sebuah versi untuk melihat di kanan file apa saja yang berubah. Klik nama file untuk melihat perubahannya:

<img src="guide/history.webp" width="760" alt="Layar riwayat, dengan tanda pada “Pergi ke versi ini” dan “Simpan salinan”">

- Untuk melihat keadaan seluruh folder saat itu, klik ① **“Pergi ke versi ini”**.
- Untuk mengambil kembali satu file saja, klik dulu nama filenya, lalu klik ② **“Simpan salinan”**. File saat itu disimpan sebagai file terpisah, dan file yang sekarang tidak berubah.

> **Sebelum pergi ke versi lain**, simpan dan tutup file yang sedang diedit. Kalau masih ada perubahan yang belum disimpan sebagai versi, Version Helper akan bertanya dulu apa yang ingin Anda lakukan.

### Lihat dulu, baru putuskan

Seluruh folder kembali sementara seperti saat itu. Buka filenya dan lihatlah dengan santai. Setelah selesai, pilih salah satu dari tiga cara ini:

<img src="guide/travel.webp" width="760" alt="Layar setelah pergi ke versi lama, dengan tanda pada “Ke versi terbaru”, “Pulihkan versi ini”, dan “Buat cabang dari sini”">

| Yang Anda inginkan | Klik | Yang terjadi |
| --- | --- | --- |
| Selesai melihat, kembali ke masa kini | ① **“Ke versi terbaru”** | Folder kembali ke keadaan terbaru. |
| Memakai lagi isi saat itu | ② **“Pulihkan versi ini”** | Isi folder diganti dengan isi saat itu dan disimpan sebagai versi baru. |
| Memulai sesuatu yang terpisah dari sana | ③ **“Buat cabang dari sini”** | Ada jalur baru, dan isi asli tidak terpengaruh. Cabang dijelaskan di bab 7. |

Ketiganya tidak menghilangkan versi yang lebih baru, jadi silakan mencoba dengan tenang.

### Mencari versi yang Anda perlukan

Meskipun versinya banyak, Anda tidak perlu melihat satu per satu. Di riwayat, ketik kata yang Anda ingat di kotak pencarian ①, dan versi yang cocok akan muncul. Klik salah satunya ②, lalu file itu terbuka di kanan dengan tanda pada kata yang dicari:

<img src="guide/find.webp" width="760" alt="Pencarian “Taroko”, dengan tanda pada kotak pencarian dan versi yang ditemukan">

- **Apa saja yang bisa dicari?** Label, keterangan, nama file, siapa yang menyimpan, dan teks yang ditambahkan atau dihapus di setiap versi, termasuk isi file Word, Excel, dan PDF.
- **Hanya ingat tanggalnya?** Ketik “24/12”, “Desember”, atau “minggu lalu”.
- **Terlalu banyak hasil?** Tambahkan satu kata lagi setelah spasi. Hanya versi yang cocok dengan semuanya yang muncul.

Untuk gambar, PDF hasil pindai, presentasi, serta file .doc dan .xls lama, carilah dengan nama file.

### Memberi label pada versi penting

Label (Tag) seperti pembatas buku: versi penting langsung terlihat. Setelah menyimpan, klik versi paling atas di riwayat, lalu klik ① **“Tambahkan label”**. Beri nama seperti “untuk-bu-guru”, lalu klik **“Tambahkan label”** sekali lagi.

<img src="guide/tag.webp" width="307" alt="Versi yang sudah diberi label, dengan tanda pada “Tambahkan label” dan “Hapus” di sebelah kanan label">

Untuk memberi label pada versi sebelumnya, klik dulu **“Pergi ke versi ini”**, lalu **“Tambahkan label”** akan muncul.

Nanti Anda bisa menemukannya dengan mengetik nama label di kotak pencarian, atau dengan memilih **“Versi berlabel”** di **“Tampilkan”**.

Kalau label tidak diperlukan lagi, klik ② **“Hapus”**. Hanya labelnya yang hilang, versi dan file tidak berubah.

## 6. Salah ubah atau salah simpan

Sebelum setiap langkah di bawah ini, Version Helper selalu meminta konfirmasi, jadi tidak perlu takut salah klik.

### File telanjur rusak dan ingin kembali seperti terakhir disimpan

Klik **“Simpan versi”** di kiri. Di sebelah kanan file itu, klik ① **“⋯”**, lalu ② **“Buang perubahan di file ini…”**.

<img src="guide/undo.webp" width="443" alt="Menu yang terbuka dari “⋯” di sebelah kanan file, berisi “Buang perubahan di file ini…”">

Isi yang dibuang masuk dulu ke Tong Sampah (Keranjang Sampah di Windows), jadi masih bisa diambil kembali kalau Anda berubah pikiran.

### File tidak sengaja terhapus

Caranya sama. File yang terhapus diberi keterangan **“Dihapus”**. Klik **“⋯”**, lalu **“Buang perubahan di file ini…”**, dan file akan kembali.

### Versi yang baru disimpan ternyata salah

Klik **“Riwayat”** di kiri, klik versi paling atas, lalu klik **“Urungkan penyimpanan ini”**. Isi file Anda tetap ada. Perbaiki seperlunya, lalu simpan lagi.

Versi yang sudah disinkronkan ke cloud tidak bisa diurungkan dengan cara ini. Ikuti cara di bab 5 untuk pergi ke versi sebelumnya, lalu klik **“Pulihkan versi ini”**.

## 7. Mencoba cara lain

Ingin mencoba menulis dengan cara lain tanpa mengacaukan isi yang sudah ada? Buatlah cabang (Branch).

Bayangkan sebuah persimpangan. Jalan aslinya bernama main. Apa pun yang Anda ubah di jalan cabang, main tetap sama. Kalau berhasil, bawa hasilnya kembali. Kalau tidak cocok, tinggal kembali ke main.

### Membuat cabang

Klik **“Cabang baru”** di kanan atas, beri nama, lalu klik **“Buat dan pindah”**.

<img src="guide/branch.webp" width="405" alt="Jendela cabang baru, dengan tanda pada nama cabang dan “Buat dan pindah”">

Setelah itu, ubah file dan simpan versi seperti biasa.

### Pindah ke jalur lain

Klik **“Cabang”** di kiri, lalu klik **“Pindah”** (Switch) pada cabang yang dituju.

File di folder akan berganti dengan isi cabang itu. Kalau sesuatu yang baru Anda tulis seperti hilang, lihat dulu nama yang tertulis di **“Cabang saat ini”** di bagian atas layar. Setelah pindah kembali, isinya akan muncul lagi.

### Sudah puas? Gabungkan

Klik **“Cabang”** di kiri:

<img src="guide/merge.webp" width="760" alt="Layar cabang, dengan tanda pada arah penggabungan dan “Mulai gabungkan”">

- ① Periksa arahnya: hasil dari cabang baru dimasukkan ke main.
- ② Klik **“Mulai gabungkan”** (Merge).

### Kedua sisi mengubah tempat yang sama

Version Helper akan meminta Anda memilih mana yang dipertahankan:

<img src="guide/conflict.webp" width="760" alt="Layar untuk memilih isi yang dipertahankan, dengan tanda pada kedua isi, “Terapkan pilihan”, dan “Selesaikan penggabungan”">

- ① Klik isi yang ingin dipertahankan.
- ② Klik **“Terapkan pilihan”**.
- ③ Klik **“Selesaikan penggabungan”**.

Kalau tidak yakin harus memilih yang mana, klik **“Batalkan penggabungan dan kembalikan seperti semula”**. Isi kedua sisi masih ada.

## 8. Mencadangkan ke cloud

Bab ini boleh dilakukan nanti saja. Dengan cadangan, file dan semua versi tetap bisa diambil kembali meskipun komputer Anda rusak.

1. Buat akun gratis di [GitHub](https://github.com/signup).
2. Klik **“Cadangan di cloud”** di kiri, lalu **“Cadangkan dengan GitHub”**.
3. Beri nama dengan huruf biasa (A–Z), klik **“Buat dan unggah”**, lalu masuk ke GitHub di browser yang terbuka.

<img src="guide/cloud.webp" width="760" alt="Layar cadangan di cloud, dengan tanda pada “Cadangkan dengan GitHub”">

Selanjutnya, setelah menyimpan versi atau menambahkan maupun menghapus label, klik **“Sinkronkan”** di kanan atas untuk memperbarui cloud.

> **Apakah orang lain bisa melihatnya?** Tidak, kecuali Anda mencentang **“Terbuka untuk semua orang”**. Setelah terbuka, orang lain bisa melihat semua versi lama, juga nama dan email yang pernah Anda isi.

**Melanjutkan di komputer lain:** pasang Version Helper di komputer baru, klik **“Unduh proyek dari cloud”**, lalu tempel alamat proyek Anda. Kalau perlu, Anda akan diminta masuk ke GitHub. Alamatnya tertulis di **“Cadangan di cloud”** pada komputer semula.

## 9. Pertanyaan umum

### Apakah file saya dikirim ke internet?

Tidak. Isi file hanya diunggah kalau Anda sendiri mengatur cadangan di cloud. Aplikasi memeriksa di internet apakah ada versi baru, tetapi hanya membaca informasi versi dan tidak pernah mengirim data Anda.

### Bagaimana cara memperbarui aplikasi?

Kalau ada versi baru, aplikasi akan bertanya saat dibuka:

<img src="guide/update.webp" width="405" alt="Pemberitahuan versi baru, dengan tanda pada kotak pembaruan otomatis dan tombol “Perbarui”">

Klik ② **“Perbarui”**. Selama mengunduh, Anda tetap bisa bekerja seperti biasa. Setelah siap, klik **“Mulai ulang dan perbarui”** untuk beralih ke versi baru. File, versi, dan pengaturan Anda tidak berubah.

Kalau tidak ingin ditanya setiap kali, centang ① dulu, lalu klik ②. Setelah itu aplikasi akan memperbarui sendiri. Untuk mengubahnya, atau untuk langsung memeriksa versi baru, buka **“Pembaruan”** di bagian paling bawah **“Pengaturan”**.

Setelah pembaruan di Mac, mungkin Anda ditanya lagi apakah aplikasi boleh memakai folder seperti “Dokumen”. Izinkan saja.

### File apa saja yang bisa dipakai?

Semua. Untuk file teks, gambar, Word, Excel, dan PDF, perubahannya bisa langsung dilihat di aplikasi. File lain juga disimpan lengkap. File yang sangat besar seperti video kurang cocok, karena setiap perubahan memakan ruang sebesar itu lagi. Selain itu, file di atas 100 MB tidak bisa dicadangkan ke GitHub.

### Bolehkah folder diganti namanya, dipindahkan, atau disalin ke USB?

Boleh, semua versi ikut terbawa. Setelah dipindahkan, cukup pilih lagi foldernya. Versi-versi itu disimpan di dalam folder, di folder tersembunyi bernama “.git”. Jangan dihapus.

### Bolehkah disimpan di iCloud, OneDrive, atau Dropbox?

Sebaiknya jangan, terutama kalau dipakai di dua komputer. Layanan ini memindahkan file sendiri dan kadang merusak riwayat versi. Untuk mencadangkan, pakailah cara di bab 8.

### Nama saya salah ketik. Bisa diubah?

Bisa. Klik **“Pengaturan”** di kiri bawah, perbaiki **“Nama Anda”**, lalu klik **“Terapkan”**. Versi yang disimpan setelah ini memakai nama baru. Versi sebelumnya tidak berubah.

Kalau hanya versi terbaru yang salah, tarik kembali dengan **“Urungkan penyimpanan ini”** seperti di bab 6, lalu simpan lagi. Versi itu akan memakai nama baru.

### Bisakah memakai bahasa lain?

Bisa. Ada bahasa Tionghoa tradisional, Tionghoa sederhana, Inggris, Jepang, Korea, Jerman, Spanyol, Prancis, Italia, Portugis (Brasil), Rusia, Vietnam, Thai, dan Indonesia. Klik **“Pengaturan”** di kiri bawah, pilih di **“Bahasa”** yang ada paling atas, lalu klik **“Terapkan”**. Tampilan langsung berganti. Kalau belum memilih folder, bahasa juga bisa diganti di bagian bawah layar awal.

Yang berubah hanya teks di layar. File, label, dan keterangan yang pernah Anda tulis tetap sama. Panduan ini juga tersedia dalam bahasa-bahasa tersebut, dan bisa diganti di bagian paling atas versi web.

### Apa itu “Mode Git lengkap”?

Mode ini untuk orang yang sudah mengenal Git dan menambahkan banyak fungsi lanjutan. Kalau layar tiba-tiba terlihat rumit, klik **“Pengaturan”** di kiri bawah, pilih **“Mode sederhana”**, lalu klik **“Terapkan”** untuk mengembalikannya. File Anda tidak terpengaruh.

### Bagaimana kalau tidak ingin memakainya lagi?

Cukup hapus aplikasinya. Semua file Anda tetap di tempatnya.

### Ke mana saya bisa bertanya?

Beri tahu kami di [halaman laporan masalah](https://github.com/boatman3132/version-helper-for-git/issues) apa yang Anda lakukan dan pesan apa yang muncul (perlu akun GitHub).

## 10. Semua dalam satu halaman

| Saya ingin | Di mana | Klik apa | Di Git |
| --- | --- | --- | --- |
| Mengingat keadaan sekarang | Simpan versi | **“Simpan versi ini”** | Commit |
| Melihat keadaan dulu | Riwayat | **“Pergi ke versi ini”** | Checkout |
| Kembali ke masa kini | Pesan kuning di atas | **“Ke versi terbaru”** | Switch |
| Memakai lagi isi lama | Riwayat, pergi dulu ke versi itu | **“Pulihkan versi ini”** | Restore |
| Memulai terpisah dari versi lama | Riwayat, pergi dulu ke versi itu | **“Buat cabang dari sini”** | Branch |
| Mengambil satu file lama saja | Riwayat, klik dulu nama filenya | **“Simpan salinan”** | Show |
| Mengembalikan file yang rusak atau terhapus | Simpan versi, ⋯ di kanan file | **“Buang perubahan di file ini…”** | Restore |
| Mengurungkan versi yang baru salah disimpan | Riwayat, versi paling atas | **“Urungkan penyimpanan ini”** | Undo |
| Mencari versi | Riwayat | Kotak pencarian di atas | Log |
| Memberi nama pada versi penting | Riwayat | **“Tambahkan label”** | Tag |
| Menghapus label | Riwayat, di kanan label | **“Hapus”** | Tag |
| Membuka jalur untuk mencoba cara lain | Kanan atas | **“Cabang baru”** | Branch |
| Pindah ke jalur lain | Cabang | **“Pindah”** | Switch |
| Membawa hasilnya kembali | Cabang | **“Mulai gabungkan”** | Merge |
| Memperbarui cadangan di cloud | Kanan atas | **“Sinkronkan”** | Sync |
| Mengubah nama atau bahasa | Kiri bawah | **“Pengaturan”** | Config |
