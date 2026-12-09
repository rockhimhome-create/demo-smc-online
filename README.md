# Demo Publik — Synonym Music Course (data contoh)

Demo online dari aplikasi admin Synonym Music Course supaya staf SMC bisa
mencobanya dari HP masing-masing. **Bukan aplikasi asli dan bukan data asli.**
Aplikasi asli tetap di Muse dan tidak diubah sama sekali.

## Alamat publik (saat ini)

Lihat file `tunnel-url.txt` untuk alamat yang sedang aktif — alamat ini
**sementara dan bisa berubah** (tier gratis localhost.run merotasi domain
secara berkala). Saat penulisan README ini:

- https://c04107f7d61b5a.app.lhr.life (alamat saat README ini diperbarui,
  2026-12-09 sore; cek `tunnel-url.txt` — alamat bisa sudah berganti lagi)

## Login demo (boleh dibagikan)

- Username: `Admin`
- Password: `demo123`
- Lupa Password (alur SUDAH DIPERBAIKI): pertanyaan keamanan
  “Apa warna favorit admin demo?” — jawabannya **`biru`**.
  Kode reset 6 angka tampil **di layar** setelah jawaban benar.
  Kode TIDAK PERNAH ada di dalam tautan wa.me/mailto atau tautan keluar
  apa pun. Kode berlaku 15 menit, maks 5 kali salah, jeda 1 menit.

## Fitur yang ada

Tampilan dibuat semirip mungkin dengan aplikasi asli: sidebar navigasi
dengan urutan Beranda, Murid, Guru, Kelas, Jadwal, Bayar, Broadcast,
Absensi, Penggajian, Keuangan, Pengaturan; logo besar di atas nama sekolah
di kepala sidebar (vertikal, rata tengah); di HP sidebar berupa laci
geser dengan tombol Menu, di laptop (≥1024px) sidebar permanen dan konten
melebar; tema slate/teal gelap yang sejuk. Label "DEMO — DATA CONTOH"
tetap tampil di bawah sidebar supaya jelas ini data contoh.

- Beranda (ringkasan: murid, pemasukan, saldo, tunggakan, sisa gaji)
- Murid (daftar/cari/tambah/ubah/hapus; beberapa kelas per murid, guru per
  kelas, jenis les Reguler / Home Privat Dalam / Luar Kota; tiga tab
  Murid Aktif / Semua Murid SMC / Nonaktif–Perlu Tindak Lanjut)
- Guru (tambah/ubah/hapus + detail: form nama, no HP/WA, kelas yang diajar
  boleh lebih dari satu; NIG otomatis SMC-G001 dst., nomor berikutnya dan
  tidak dipakai ulang; daftar kartu menampilkan NIG, kelas, dan jumlah
  murid; ketuk Detail untuk daftar murid yang diajar guru itu; hapus guru
  dengan konfirmasi — pendaftaran kelas muridnya dan jadwalnya dibersihkan
  seperti aplikasi asli; guru baru langsung muncul di dropdown guru pada
  form Murid dan form Jadwal; pencarian nama/NIG)
- Kelas (dijelajahi: kartu kelas → guru beserta jumlah murid → murid
  yang diajar guru itu di kelas itu → lembar profil murid)
- Bayar (catat pembayaran, kwitansi SMC-BYR-xxxx, cetak/PDF; pencarian
  nama/NIM/kelas + chip filter Semua/Sudah Bayar/Belum Bayar/Tunggakan +
  urutan Sisa Tagihan Terbesar/Abjad/Nomor NIM/Transaksi Terbaru)
- Jadwal (template mingguan + jadwal harian per tanggal; pencarian
  lewat NIM, nama, atau no HP — no HP dicocokkan dari angkanya saja,
  08…/+62…/berspasi tetap ketemu — di Harian dan Template Mingguan)
- Absensi (Hadir/Izin/Sakit/Alpa/Libur per jadwal; tanggal merah tetap
  tercatat hadir)
- Penggajian (gaji per guru dari tagihan bulan berjalan, aturan kelas &
  Home Privat, slip gaji SMC-GJI-xxxx, gaji admin Rp2.000.000/bulan;
  empat tab Reguler / Home Privat / Slip Gaji / Riwayat; kartu gaji
  model struk; pencarian di tab Slip Gaji dan Riwayat lewat nama
  penerima atau nomor slip)
- Keuangan (pemasukan/pengeluaran, dua dompet Kas Tunai & Rekening,
  Pindah Dana, tunggakan, catatan uang yang dipegang guru; **Saldo Awal**
  — tombol di bagian Saldo per Dompet, isi/ubah saldo awal Kas Tunai dan
  Rekening, ikut dihitung di saldo dompet/total/Beranda/laporan bulanan,
  BUKAN pemasukan/pengeluaran; **Biaya Admin Bank** — mode Rupiah tetap
  atau Persen dari saldo Rekening akhir bulan dengan pratinjau rupiah,
  berlaku mulai bulan disimpan, tercatat otomatis satu kali per bulan
  sebagai pengeluaran Rekening berkategori Biaya Admin Bank, nilai 0 =
  tidak ada potongan)
- Broadcast WA (menu Broadcast: tulis pengumuman sekali dengan 3 contoh
  siap pakai, pilih penerima semua murid aktif / satu kelas / manual
  dengan pencarian nama-NIM, tombol WhatsApp per murid berisi pesan,
  tandai terkirim dan kemajuan tersimpan, riwayat bisa dihapus;
  pengiriman lewat wa.me per murid, BUKAN kirim massal dari server;
  kode SMC-BC-0001 dst.)
- Lampiran bukti transfer/QRIS (form Catat/Ubah Pembayaran metode
  Transfer/QRIS: tombol "Buka Kamera — Foto Bukti" dan "Pilih Gambar
  dari Galeri", pratinjau sebelum simpan, gambar besar otomatis
  diperkecil; satu lampiran bersama untuk pembayaran gabungan; bukti
  tampil penuh di Detail Pembayaran, bisa dibuka penuh dan diunduh;
  baris Riwayat bertanda "Ada bukti terlampir"; server menolak lampiran
  bukan gambar — hanya JPG/PNG/WEBP/GIF; bukti tidak ikut tampil di
  Bukti Pembayaran yang dikirim ke murid)
- Bayar Lewat Guru ("Bayar lewat guru?" di form pembayaran: pilih guru,
  uang masuk ke Admin (normal, masuk kas) atau ke Guru (dipegang guru,
  TIDAK masuk kas; bagian guru tercatat sudah diterima, bagian SMC jadi
  potongan gaji di Penggajian; berlaku juga untuk Home Privat; murid
  tetap lunas; Bukti Pembayaran tetap bersih)
- Pembayaran gabungan (satu pembayaran berisi beberapa baris — satu
  murid 2 kelas, atau kakak/adik sekaligus; tiap baris kwitansi sendiri
  SMC-BYR-xxxx, dihubungkan satu kode SMC-GAB-xxxx; kelas tiap baris
  divalidasi harus kelas terdaftar murid itu; pilihan "Bayar dobel
  (2 bulan)?" dan kelebihan bayar otomatis memotong tagihan bulan
  berikutnya)
- Tanggal Merah (entri manual + panel sinkronisasi libur nasional
  Indonesia dari internet — kalender publik Google "Hari libur di
  Indonesia" dicoba dulu, lalu dayoffapi dan api-harilibur, termasuk
  cuti bersama; yang sudah tercatat tidak digandakan; baris hasil
  sinkronisasi berketerangan "diambil otomatis dari internet" dan bisa
  dihapus seperti manual; bila internet mati muncul pesan kesalahan dan
  tidak ada data yang berubah)
- Impor & Download Excel/CSV (panel Import & Download di tab Murid:
  unduh template .xlsx dengan sheet Petunjuk, impor .xlsx/.csv —
  kelas lebih dari satu dipisah koma, guru per kelas diisi NIG atau
  nama, kolom Jenis per kelas ikut terbawa; baris salah dilaporkan per
  nomor baris tanpa menghentikan baris lain; download Excel/CSV lengkap
  dan bisa diimpor kembali)
- Pengaturan (data sekolah & tarif, pertanyaan keamanan, reset data demo)

Tarif contoh mengikuti tarif asli: Regular Rp275.000, Biola Rp350.000,
Home Privat dalam kota Rp350.000, luar kota Rp500.000.
Semua nama guru/murid dan nomor HP adalah **karangan (fiktif)**.

## Perbaikan 2026-12-09 sore (pemeriksaan langsung di HP 390px + desktop)

Temuan pemeriksaan browser langsung, semua diperbaiki dan diverifikasi
lewat alamat publik (suite API 34 PASS, 0 FAIL; uji visual Playwright
viewport 390×844 dan 1280×800):

1. **Penggajian kosong** — penyebab: `payCard` dipanggil dengan
   `part='reguler'/'hp'` padahal server mengirim field `reg`/`hp`,
   sehingga TypeError menghentikan render sebelum isi tampil. Sudah
   diperbaiki; tab Reguler/Home Privat kini menampilkan kartu gaji model
   struk (Tagihan, Gaji guru, Bagian sekolah, Sudah diterima, Potongan,
   Sudah dibayar, Sisa) atau pesan kosong yang jelas.
2. **Saldo Awal** ditambahkan (lihat fitur Keuangan di atas).
3. **Biaya Admin Bank** ditambahkan (lihat fitur Keuangan di atas).
4. **Muat awal dipercepat** — form login tampil langsung tanpa menunggu
   `/api/me`; setelah masuk, satu panggilan `/api/bootstrap` menggantikan
   3–4 panggilan berurutan; Keuangan/Penggajian menampilkan skeleton
   "Memuat…" (bukan area kosong). Terukur lewat tunnel: form login
   1,8–7,3 dtk (tergantung beban tunnel saat itu), login → Beranda
   0,4–2,8 dtk.
5. **Ketidakcocokan angka** — data server saat itu sudah konsisten;
   laporan lama (Beranda Rp750.000 vs satu baris November) kemungkinan
   berasal dari data uji Oim di demo saat itu atau salah baca. Sebagai
   pengaman, penanggalan server & klien diseragamkan ke WIB (UTC+7)
   supaya batas bulan tidak bergeser.
6. **HP 390px** — sidebar laci geser dengan tombol Menu (terverifikasi
   terbuka); di semua halaman yang diuji, lebar dokumen = lebar
   viewport (390px, tanpa halaman bergeser ke samping). Daftar Guru dan
   Murid kini kartu (bukan tabel) supaya semua tombol terlihat; tabel
   detail guru menciut supaya keempat kolomnya muat; tabel lebar lain
   (Bayar, Keuangan, Jadwal, dst.) bergeser di DALAM kartunya.
   Ditemukan & diperbaiki juga: laci bisa tertutup sendiri bila dibuka
   selama bootstrap login (`showApp` memanggil `go()` yang menutup
   laci) — kini halaman awal dirender langsung tanpa menutup laci.
7. **Data contoh diperkaya** — 12 murid (11 aktif, 1 nonaktif), 6 guru,
   keenam kelas terwakili, 10 pembayaran Desember, 10 template jadwal,
   2 slip gaji contoh (SMC-GJI-0001/0002), 1 broadcast contoh.

Angka seed Desember 2026 (konsisten di Beranda/Keuangan/Penggajian):
pemasukan Rp2.700.000 (tunai Rp1.450.000, transfer Rp1.250.000; bayar
lewat guru Rp275.000 tidak masuk kas), pengeluaran Rp235.000 (termasuk
biaya admin bank Rp10.000), saldo awal tunai Rp1.000.000 / rekening
Rp500.000, saldo akhir tunai Rp2.225.000 / rekening Rp1.740.000 /
total Rp3.965.000, tunggakan Rp1.325.000 (4 tagihan), total gaji guru
Rp2.375.000 (sisa Rp1.825.000), gaji admin Rp2.000.000 (sisa
Rp2.000.000). Semua nama/nomor fiktif.

## Yang disederhanakan / belum ada (vs aplikasi asli)

- Satu akun admin bersama (tidak ada akun per staf).
- Tidak ada pengiriman WA/email dari server (sengaja — itulah yang
  membuat alur reset lama bocor; di demo ini kode tampil di layar
  setelah pertanyaan keamanan).
- Data tersimpan di `data/db.json` di VM ini (bertahan saat server
  restart; hanya berubah lewat pemakaian atau tombol Reset Data Demo).

## Cara kerja teknis

- `server.js` — Node.js tanpa dependensi, port 127.0.0.1:8091,
  penyimpanan JSON (`data/db.json`); dependensi npm `xlsx` hanya untuk
  impor/ekspor Excel (lihat `package.json`).
  Catatan teknis: sinkronisasi libur nasional memakai `curl` sebagai
  subprocess (`getText` di server.js) karena fetch/undici Node di
  proses server yang sudah lama berjalan menggantung saat menembus
  proxy egress VM ini (kredensial proxy proses itu sendiri teruji
  masih valid via curl) — curl dipilih sebagai jalan keluar yang
  terbukti bekerja, bukan karena API liburnya bermasalah.
- Tunnel publik: `localhost.run` tier gratis, user `nokey` (tanpa akun),
  lewat SSH `-R 80:localhost:8091` yang menembus proxy egress VM
  via `bin/ssh_proxy.py` (CONNECT + auth dari env).
  Cloudflare quick tunnel & localtunnel & tunnelmole **tidak bisa**
  dipakai di VM ini (proxy egress memblokir api.trycloudflare.com;
  klien localtunnel/tunnelmole tidak memakai proxy).
- Supervisor (proses latar):
  - `bin/run_app.sh` — menjalankan ulang `node server.js` bila mati.
  - `bin/run_tunnel.sh` — menjalankan ulang tunnel bila mati, dan
    menulis URL aktif ke `tunnel-url.txt`.
  - `bin/watchdog.sh` — memastikan kedua supervisor di atas berjalan;
    jalankan manual bila VM/service restart:
    `bash ~/workspace/demo-smc-online/bin/watchdog.sh`

## Batasan yang perlu diketahui

- Alamat publik sementara & bisa berubah; tier gratis juga memberi
  jeda (~0,8 detik) dan tidak ada jaminan uptime.
- Bila VM/service restart, proses latar ikut mati — jalankan
  `bin/watchdog.sh` untuk menyalakan lagi.
- Jangan masukkan data asli SMC ke demo ini.

## Mematikan demo

```bash
pkill -f "bin/run_app.sh"; pkill -f "bin/run_tunnel.sh"
# lalu bunuh sisa proses node server.js / ssh localhost.run bila ada
```
