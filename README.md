# Demo Publik — Synonym Music Course (data contoh)

Demo online dari aplikasi admin Synonym Music Course supaya staf SMC bisa
mencobanya dari HP masing-masing. **Bukan aplikasi asli dan bukan data asli.**
Aplikasi asli tetap di Muse dan tidak diubah sama sekali.

## Alamat publik (tetap)

- https://demo-smc-online-production.up.railway.app — alamat tetap di
  Railway (paket Trial gratis; login demo Admin/demo123). Dipasang
  2026-12-09 15:20 WIB, terverifikasi HTTP 200 dan login berhasil.

Alamat cadangan localhost.run (app.lhr.life) **dihapus 2026-12-10 atas permintaan Oim** — demo publik kini hanya di Railway.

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
  urutan Sisa Tagihan Terbesar/Abjad/Nomor NIM/Transaksi Terbaru;
  **pilihan tarif Normal/Diskon** di form tunggal dan gabungan — nominal
  terisi otomatis sesuai diskon (Regular Rp200.000, Biola Rp254.545,
  HP luar kota Rp363.636) tapi tetap bisa diubah manual; **tunggakan
  menumpuk** — kekurangan bulan lewat terbawa dan terus menumpuk, kartu
  murid menunggak bertuliskan "Menunggak N bulan sejak <bulan pertama
  utang>", kelebihan bayar jadi kredit bulan depan dan bulan itu tetap
  Lunas)
- Jadwal (template mingguan + jadwal harian per tanggal; pencarian
  lewat NIM, nama, atau no HP — no HP dicocokkan dari angkanya saja,
  08…/+62…/berspasi tetap ketemu — di Harian dan Template Mingguan;
  **Buat Jadwal Harian** — form murid → kelas → guru berurutan, sesi
  1–4 dengan jam selesai otomatis (1 sesi 45 menit), server menolak
  jadwal yang ruangan/guru/muridnya bertumpuk jamnya (yang tepat
  bersambung boleh); **Pindah Jadwal** — tanggal/jam/ruangan/alasan
  baru, pertemuan asal dicatat Izin/Sakit tanpa mengurangi sisa
  pertemuan, jadwal pengganti langsung dibuat, tampil ketersediaan
  ruangan 08:00–21:00)
- Absensi (Hadir/Izin/Sakit/Alpa/Libur per jadwal; pilihan Libur hanya
  di hari libur SMC aktif; **Kuota Pertemuan & Pengganti** — sisa
  pertemuan per kelas (1 bulan bayar = 4 pertemuan, 8 untuk seminggu
  2 kali; sisa belum terpakai terbawa dan terakumulasi), absensi
  berbobot jumlah sesi, Hadir/Alpa/Libur SMC menghabiskan pertemuan —
  jadwal jatuh libur SMC hangus kepakai kuota bulan itu tanpa kewajiban
  pengganti; pengganti wajib hanya Izin/Sakit/guru berhalangan; detail
  murid menampilkan sisa pertemuan per kelas)
- Penggajian (gaji per guru dari pembayaran murid yang masuk bulan itu
  (cash basis, sejak 2026-12-19 — lihat bagian akhir README), aturan kelas &
  Home Privat, slip gaji SMC-GJI-xxxx, gaji admin Rp2.000.000/bulan;
  empat tab Reguler / Home Privat / Slip Gaji / Riwayat; kartu gaji
  model struk; pencarian di tab Slip Gaji dan Riwayat lewat nama
  penerima atau nomor slip; **dokumen slip gaji** — ketuk "Lihat Slip
  Gaji" di kartu guru yang sudah dibayar atau "Lihat" di tab Slip Gaji:
  rincian per murid + bagian guru, potongan (sudah diterima lewat
  murid, potongan bagian SMC, slip lain bulan yang sama), total
  diterima, sisa gaji; bisa Cetak/Simpan PDF, Unduh PNG, dan kirim ke
  WA guru; **Aturan Gaji** — tambah/ubah/hapus aturan Reguler per
  kelas+guru dan Home Privat per kelas+guru+lokasi, mode Rupiah atau
  Persen dari tarif dengan pratinjau rupiah/persen, tambah bisa pilih
  banyak guru sekaligus, server menolak nominal melebihi tarif/duplikat/
  guru bukan pengajar kelas itu)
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
  (2 bulan)?" (di form tunggal maupun gabungan) dan kelebihan bayar
  otomatis memotong tagihan bulan berikutnya)
- Tanggal Merah & Libur SMC (tidak semua tanggal merah otomatis libur
  SMC: tiap tanggal berstatus Libur SMC aktif / bukan libur SMC yang
  ditentukan admin — tombol Nonaktifkan/Jadikan Libur SMC per baris,
  tambah hari libur sendiri, hapus; entri manual + panel sinkronisasi
  libur nasional Indonesia dari internet — kalender publik Google "Hari
  libur di Indonesia" dicoba dulu, lalu dayoffapi dan api-harilibur,
  termasuk cuti bersama; tanggal baru dari sinkronisasi masuk sebagai
  Libur SMC aktif, tanggal yang sudah tercatat tidak disentuh sehingga
  yang dinonaktifkan admin tidak dihidupkan lagi; bila internet mati
  muncul pesan kesalahan dan tidak ada data yang berubah)
- Impor & Download Excel/CSV (panel Import & Download di tab Murid:
  unduh template .xlsx dengan sheet Petunjuk, impor .xlsx/.csv —
  kelas lebih dari satu dipisah koma, guru per kelas diisi NIG atau
  nama, kolom Jenis per kelas ikut terbawa; baris salah dilaporkan per
  nomor baris tanpa menghentikan baris lain; download Excel/CSV lengkap
  dan bisa diimpor kembali)
- Pengaturan (data sekolah & tarif, pertanyaan keamanan, reset data demo;
  **Owner** — tautkan guru sebagai owner secara manual, kartu guru
  berlabel "Juga owner", kartu owner "Juga mengajar", persen owner
  90,09% bila tanpa aturan khusus; **Tarif bisa diubah** — tarif
  Regular/Biola/Home Privat, diskon, persen guru umum, persen owner,
  gaji admin; **Ganti Password** — wajib password saat ini, semua sesi
  dicabut setelah berhasil)

Tarif contoh mengikuti tarif asli: Regular Rp275.000, Biola Rp350.000,
Home Privat dalam kota Rp350.000, luar kota Rp500.000.
Murid contoh dan nomor HP adalah **karangan (fiktif)**; guru dan owner
contoh memakai **nama asli SMC atas perintah Oim** (murid tetap fiktif).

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
7. **Data contoh diperkaya** — 12 murid (11 aktif, 1 nonaktif), 9 guru,
   keenam kelas terwakili, 10 pembayaran Desember, 10 template jadwal,
   2 slip gaji contoh (SMC-GJI-0001/0002), 1 broadcast contoh.

Angka seed Desember 2026 (konsisten di Beranda/Keuangan/Penggajian):
pemasukan Rp2.700.000 (tunai Rp1.450.000, transfer Rp1.250.000; bayar
lewat guru Rp275.000 tidak masuk kas), pengeluaran Rp235.000 (termasuk
biaya admin bank Rp10.000), saldo awal tunai Rp1.000.000 / rekening
Rp500.000, saldo akhir tunai Rp2.225.000 / rekening Rp1.740.000 /
total Rp3.965.000, **tunggakan Rp0** — 4 tagihan Desember yang belum
dibayar (Rp1.325.000: Bagas HP luar kota Rp500.000, Nadia Gitar,
Fajar Vokal, Sinta Piano masing-masing Rp275.000) adalah tagihan bulan
berjalan ("Belum Bayar"), bukan tunggakan; tunggakan baru muncul bila
tagihan bulan lewat belum lunas. Total gaji guru Rp3.050.000 (sisa
Rp2.525.000), gaji admin Rp2.000.000 (sisa Rp2.000.000), total gaji
Rp5.050.000 (sisa Rp4.525.000). Murid/nomor fiktif; guru/owner nama asli.

**Owner contoh (nama asli, atas perintah Oim):**
Fonso (Piano, SMC-G007), Apray (Vokal, SMC-G004), dan Ary Pran (Gitar,
SMC-G006). Ketiganya memakai aturan Rupiah Rp250.000 per murid per
kelasnya (seperti aturan owner di aplikasi asli), sehingga persen owner
90,09% baru terasa bila aturan itu dihapus. Gaji Desember: Fonso
Rp500.000 (basis Rp550.000), Ary Pran Rp500.000 (basis Rp550.000),
Apray Rp500.000 (basis Rp550.000), Ari Nugroho Rp525.000 (basis
Rp700.000), Angga Rp475.000 (basis Rp850.000), Jojo Rp275.000 (basis
Rp550.000), Danu Rp137.500, Alex Rp137.500, Halim Rp0 (belum ada murid
contoh).

## Perbaikan 2026-12-10 (Fase 1 — samakan cara kerja dengan aplikasi asli)

Target Oim: demo harus sama persis dengan aplikasi asli dalam sistem,
cara kerja, dan tombol fitur (tampilan boleh sedikit berbeda). 10 butir
kritis diperbaiki, diuji lokal dengan suite API (bagian A 99 cek +
bagian B tunggakan 14 cek = **113 lolos, 0 gagal**), lalu di-push ke
GitHub dan diverifikasi di Railway:

1. **Tunggakan menumpuk** — buku besar per murid per kelas sejak bulan
   terdaftar; kekurangan bulan lewat menumpuk, label "Menunggak N bulan
   sejak …" di kartu murid dan tabel Bayar, kelebihan bayar jadi kredit
   bulan depan (dipakai sebagian pun sisanya tidak hilang).
2. **Kuota pertemuan** — sisa pertemuan per kelas di detail murid dan
   laporan Kuota Pertemuan & Pengganti; rollover terakumulasi, absensi
   berbobot sesi, Alpa menghabiskan pertemuan, pengganti untuk
   Izin/Sakit/tanggal merah (2 tanggal merah di hari yang sama dalam
   sebulan → 1 kewajiban).
3. **Pindah Jadwal** — form + endpoint + ketersediaan ruangan
   08:00–21:00; pertemuan asal dicatat Izin/Sakit, pengganti langsung
   dibuat, jadwal template yang dipindah tidak dobel di tanggal baru.
4. **Owner** — koleksi owners, tautan manual guru-owner, persen owner
   90,09%, label "Juga owner"/"Juga mengajar", seksi Owner di Pengaturan.
5. **Aturan gaji** — CRUD Reguler per kelas+guru dan Home Privat per
   kelas+guru+lokasi, mode Rupiah/Persen + pratinjau, validasi server.
6. **Tarif bisa diubah** — tarif, diskon, persen guru, persen owner,
   gaji admin + validasi server.
7. **Ganti Password** — wajib password lama, mencabut semua sesi.
8. **Dokumen slip gaji** — detail slip bisa dibuka, Cetak/PDF asli,
   Unduh PNG, kirim WA; tombol "Lihat Slip Gaji" di kartu guru yang
   sudah dibayar.
9. **Jadwal harian di UI** — alur murid → kelas → guru, validasi bentrok
   server (ruangan/guru/murid), sesi 1–4 + jam selesai otomatis.
10. **Diskon di form Bayar** — pilihan Normal/Diskon, nominal otomatis
    (Regular Rp200.000, Biola/HP dalam kota Rp254.545, HP luar kota
    Rp363.636), bisa diubah manual.
11. **Bayar dobel di form tunggal** — pilihan "Bayar dobel (2 bulan)?"
    juga ada di form Catat Pembayaran tunggal (sebelumnya hanya di form
    gabungan); dua kwitansi terpisah, bulan depan ikut lunas.

Fase 2 (kesenjangan menengah) dan Fase 3 (tampilan/kecil) menyusul
setelah Fase 1 terverifikasi di Railway.

## Perbaikan 2026-12-10 (Guru + Jadwal — dari catatan Oim)

Atas perintah Oim, dua kelompok kekurangan yang ia temukan sendiri
diperbaiki dan diuji lokal (21 cek koordinator, 0 gagal; cek visual
Playwright 390px + 1280px tanpa horizontal overflow):

**Form Tambah/Ubah Guru** — kini sama lengkapnya dengan aplikasi asli:
Alamat, Catatan, Status Aktif/Nonaktif (bawaan Aktif), dan tautan ke
Owner ("Bukan owner" / "Juga owner"; menautkan membuat entri owner,
melepas tautan menghapusnya — konsisten dengan seksi Owner di
Pengaturan). Detail Guru menampilkan alamat/catatan/status; daftar guru
memberi lencana "Nonaktif" dan "Juga owner". Validasi server: nama
wajib, minimal satu kelas, alamat max 300 karakter, catatan max 500
karakter, status hanya aktif/nonaktif. Guru contoh yang sudah owner
(Fonso, Apray, Ary Pran) tetap tertaut.

**Menu Jadwal** — 7 kekurangan + kerapian tampilan:
1. Ubah jadwal harian (tombol Ubah + PUT, validasi bentrok).
2. Hapus jadwal harian (tombol Hapus + DELETE; jadwal dari template
   ditandai dilewati supaya tidak hidup lagi di tanggal itu).
3. Ubah template mingguan (tombol Ubah + PUT, validasi bentrok).
4. Buat jadwal/template semua kelas sekaligus (checkbox, satu baris
   per kelas, simpan sekali; bila satu baris gagal, tidak ada yang
   tersimpan).
5. Tab Ketersediaan Ruangan per tanggal (jam terisi dan jam kosong
   08:00–21:00).
6. Pemilih murid yang belum punya jadwal + lencana Sudah/Belum Bayar
   bulan itu di form Buat Jadwal.
7. Terapkan Template ke Tanggal manual (jadwal yang pernah dihapus
   hidup lagi; yang bentrok tetap dilewati).
8. Halaman Jadwal kini memakai **tab di atas**: Jadwal Harian |
   Template Mingguan | Tanggal Merah | Ketersediaan Ruangan (form Buat
   Jadwal ikut di tab Jadwal Harian), mengikuti pola tab Murid/Bayar/
   Penggajian.

Catatan: sinkronisasi libur nasional tidak berubah kodenya; di VM ini
pengambilan dari sumber internet gagal (404), jadi perlu diverifikasi
ulang di Railway.

## Butir 6 — Pembagian Gaji jadi tab sendiri di Pengaturan (2026-12-10)

Pengaturan kini punya 4 tab: Akun & Sekolah | Tarif | **Pembagian Gaji** |
Owner. Semua pengaturan pembagian gaji yang dulu tersebar kini berkumpul
di tab Pembagian Gaji: persen guru umum (50%), persen guru-owner (90,09%),
gaji admin (Rp2.000.000/bulan) dengan popup "Ubah Pembagian Gaji", plus
daftar aturan "Pembagian per Kelas & Guru" (mode Rupiah/Persen + pratinjau)
dan aturan "Home Privat — Tarif & Pembagian per Guru", masing-masing dengan
tombol Tambah/Ubah/Hapus (hapus tetap `confirm()` native). Tab Tarif kini
hanya berisi Daftar Tarif + Diskon (form Diskon tetap memakai endpoint
`/api/settings/pricing` yang parsial). Menu Penggajian tetap berisi
perhitungan, Bayar Gaji, dan slip (tab Reguler/Home Privat/Slip Gaji/
Riwayat); panel aturannya diganti kartu tautan ke Pengaturan →
Pembagian Gaji. Nilai bawaan dan aturan contoh sudah sama dengan aplikasi
asli (Biola 75% untuk Ari Nugroho; Rp250.000/murid untuk guru-owner
Fonso, Apray, dan Ary Pran; Home Privat Piano Angga dalam kota Rp175.000
dari Rp350.000, luar kota Rp300.000 dari Rp500.000; Home Privat Piano
Fonso dalam kota Rp325.000 dari Rp350.000). Diuji lokal di server uji port
8092 (DATA_DIR sementara): 53 cek API + 36 cek UI Playwright + 8 cek
CRUD aturan lewat UI, 0 gagal; visual 390px dan 1280px tanpa horizontal
overflow dokumen (tabel Home Privat di 390px menggulir di dalam kartu,
seperti tabel lain di demo).

## Butir 3 — Data contoh guru & owner memakai nama asli (2026-12-10)

Atas perintah eksplisit Oim, 6 guru contoh fiktif diganti 9 guru asli SMC
(dengan NIG seperti aplikasi asli); murid contoh tetap fiktif (12 murid),
hanya guru pengajarnya yang dipetakan ulang: Drum → Danu/Alex/Halim,
Vokal → Apray, Biola → Ari Nugroho, Gitar → Ary Pran, Piano → Fonso/
Angga/Jojo, Bass → Jojo. Owner: Fonso, Apray, Ary Pran (ketiganya tertaut
sebagai guru-owner; label "Juga owner"/"Juga mengajar" tetap jalan).
Aturan gaji seed disamakan dengan aplikasi asli — Reguler: Biola/Ari
Nugroho 75%; Vokal/Apray, Gitar/Ary Pran, Piano/Fonso Rp250.000/murid;
Drum (Danu/Alex/Halim), Piano/Angga, Piano/Jojo, Bass/Jojo 50% (aturan
eksplisit, angkanya sama dengan persen umum); Home Privat: Angga Piano
dalam kota Rp175.000, luar kota Rp300.000; Fonso Piano dalam kota
Rp325.000 (Fonso luar kota belum ditetapkan di aplikasi asli). Umum:
guru 50%, guru-owner 90,09%, gaji admin Rp2.000.000/bulan. Jadwal,
pembayaran, absensi, broadcast, dan slip gaji contoh ikut dipetakan
ulang ke guru baru (slip: Alex Rp137.500 lunas, Apray Rp250.000
sebagian). Diuji lokal di server uji port 8092 (DATA_DIR sementara):
login Admin/demo123, 9 guru + 3 owner + 10 aturan reguler + 3 aturan
Home Privat + 12 murid + 47 slot jadwal Desember + 10 pembayaran +
gaji Desember Rp3.050.000 (sisa Rp2.525.000) + Beranda (11/12 murid
aktif, pemasukan Rp2.700.000, saldo Rp3.965.000, tunggakan Rp0) — semua
lolos, tanpa nama guru lama di respons API mana pun. Catatan: data live
di Railway masih memakai guru lama sampai di-reset terpisah — itu di
luar butir ini. Sisa di `public/app.js` (milik builder lain, tidak
disentuh): placeholder "mis. Rina, SMC-G001" dan teks "Biola 75% untuk
Yusuf Hamdani" masih menyebut nama lama.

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
- Hosting utama: Railway (Trial gratis, deploy otomatis dari repo
  GitHub rockhimhome-create/demo-smc-online; alamat tetap
  .up.railway.app; project "alluring-surprise", service
  "demo-smc-online"). Tunnel cadangan localhost.run (tier gratis,
  user `nokey`, SSH `-R 80:localhost:8091` via `bin/ssh_proxy.py`)
  **dihapus 2026-12-10 atas permintaan Oim** — skripnya masih ada di
  `bin/run_tunnel.sh` tapi tidak lagi dijalankan atau diawasi.
- Penyimpanan tetap: server membaca env `DATA_DIR` (bawaan `data/`
  di dalam repo). Di Railway, pasang Volume yang di-mount di `/data`
  dan set `DATA_DIR=/data` supaya data tidak hilang saat redeploy;
  saat Volume masih kosong, seed `data/db.json` dari repo disalin
  otomatis sebelum server membaca data. Tanpa `DATA_DIR`, perilaku
  lokal tidak berubah.
  Cloudflare quick tunnel & localtunnel & tunnelmole **tidak bisa**
  dipakai di VM ini (proxy egress memblokir api.trycloudflare.com;
  klien localtunnel/tunnelmole tidak memakai proxy).
- Supervisor (proses latar):
  - `bin/run_app.sh` — menjalankan ulang `node server.js` bila mati.
  - `bin/watchdog.sh` — memastikan supervisor aplikasi berjalan;
    jalankan manual bila VM/service restart:
    `bash ~/workspace/demo-smc-online/bin/watchdog.sh`
  - (`bin/run_tunnel.sh` sudah tidak dipakai sejak tunnel cadangan
    dihapus 2026-12-10.)

## Batasan yang perlu diketahui

- Alamat Railway tetap, tapi paket Trial gratis habis setelah 30 hari
  atau kredit $5 terpakai (sekitar 2027-01-08) — setelah itu pindah ke
  paket Free dan redeploy bila perlu (pengingat dibuat 2027-01-06).
  Paket gratis Railway tidur setelah 5–10 menit tanpa kunjungan dan
  bangun lagi saat dibuka (penjaga otomatis mengecek tiap 5 menit
  supaya tetap bangun). Tidak ada lagi alamat cadangan sejak
  2026-12-10.
- Bila VM/service restart, proses latar ikut mati — jalankan
  `bin/watchdog.sh` untuk menyalakan lagi.
- Jangan masukkan data asli SMC ke demo ini.

## Mematikan demo

```bash
pkill -f "bin/run_app.sh"
# lalu bunuh sisa proses node server.js bila ada
```

## Revisi 6 butir — reset demo ke kosong (2026-12-11)

Atas perintah Oim (chat 2026-12-11 09:51 WIB), demo di-reset total supaya
Oim bisa input murid dan keuangan sendiri dari nol. Commit
`977458afd4d2d6154ef979c78942f94c4be51dd3`, tayang di Railway (`?v=7`).

**Seed baru = kosong.** `seed()` di `server.js` dan `data/db.json` repo kini:
murid 0, pembayaran 0, pengeluaran 0, slip gaji 0, template/jadwal/absensi 0,
saldo awal Kas Tunai Rp0 / Rekening Rp0, biaya admin bank mode Rupiah nilai 0
(tidak berlaku), counter nomor kembali ke awal (murid SMC-0001, pembayaran
SMC-BYR-0001, gabungan SMC-GAB-0001, slip SMC-GJI-0001; broadcast dibiarkan
SMC-BC-0001). Yang dipertahankan: 9 guru asli, 3 owner (Fonso, Apray,
Ary Pran), 18 tarif, 10 aturan gaji reguler, 3 aturan Home Privat, 6 ruangan,
25 libur nasional, 1 broadcast contoh. Data live di Railway di-reset dengan
`POST /api/reset-demo` (memakai seed baru) lalu acara konser "GTC"
(2026-12-11, TRANSMART) dibuat ulang lewat API karena tidak ada di seed.
Angka live akhir terverifikasi: murid 0, pemasukan 0, pengeluaran 0,
saldo total Rp0, gaji 0. Angka seed lama (12 murid, pemasukan Rp2.700.000,
saldo Rp3.965.000) di bagian atas README ini sudah tidak berlaku.

**Fitur baru di revisi ini:**
- Murid: field "Nama Lengkap" (wajib) + "Nama Panggilan" (opsional);
  pencarian murid cocok dengan nama lengkap ATAU panggilan ATAU NIM/HP
  (daftar Murid + semua picker Jadwal/Bayar/Absensi/Kelas); kartu murid
  menampilkan panggilan sebagai subteks; export Excel/CSV kini 23 kolom
  ("Nama Panggilan" setelah "Nama"); import menerima 23/22/16 kolom.
- Alamat: textarea "Alamat (opsional)" di form Tambah/Ubah Murid (model
  dan export/import sudah punya alamat sebelumnya; yang belum ada hanya
  field di form).
- Biaya administrasi pendaftaran: setting baru `settings.biayaPendaftaran`
  default Rp100.000, diubah di Pengaturan → Tarif (kartu "Biaya
  Administrasi Pendaftaran"). Form Tambah Murid menampilkan info biaya +
  checkbox (default terceklis) + metode Tunai/Transfer/QRIS/Lainnya;
  bila setting 0, checkbox disembunyikan. Bila aktif, server mencatat
  pemasukan Keuangan kategori "Pendaftaran" (dompet ikut metode) — hanya
  Tambah Murid manual, BUKAN import. Di Laporan Bulanan masuk bucket
  "Pendaftaran" (bukan ke kelas murid); tidak memengaruhi tagihan,
  tunggakan, kredit, atau gaji; tidak memakai nomor kwitansi SMC-BYR;
  tidak muncul di Riwayat Bayar.
- Laporan Bulanan: tombol "Unduh Excel" dan "Unduh CSV" (endpoint baru
  `GET /api/laporan-bulanan?month=YYYY-MM&format=xlsx|csv`, auth sama
  seperti unduhan lain; memakai komputasi yang sama dengan tampilan layar
  sehingga angka dijamin cocok; XLSX 9 sheet, CSV berseksi). Tab Laporan
  Bulanan di Keuangan tidak diubah.
- Keuangan → Tambah/Ubah Pengeluaran: kategori baru Listrik, Wifi,
  Kebersihan, Cicilan Bank, PDAM Air, PBB. Biaya Admin Bank tetap
  otomatis saja (server tetap menolak manual).
- Endpoint baru `DELETE /api/slips/:id` (terima id atau nomor slip;
  tanpa tombol di UI) — ditambahkan untuk keperluan reset.

## Biaya admin/bunga per transaksi + data contoh + tombol Reset Demo (2026-12-11)

- **Biaya admin / bunga per transaksi** (bukan setting Pengaturan —
  keputusan Oim 2026-12-11 13:12: fleksibel, admin isi di form). Field
  "Biaya admin / bunga (Rp)" di form Tambah/Ubah Pengeluaran dan Bayar
  Gaji, tampil hanya bila metode = Transfer; opsional, boleh 0; form
  menampilkan total keluar (jumlah + biaya). Server membuat catatan
  pengeluaran terpisah dari Rekening berkategori "Biaya Admin / Bunga"
  yang tertaut ke sumbernya; ikut berubah/dihapus mengikuti sumber.
  Pembuatan manual kategori itu ditolak server (seperti Biaya Admin
  Bank). Biaya masuk saldo Rekening, total pengeluaran, daftar
  pengeluaran, dan Laporan Bulanan; tidak muncul di slip gaji guru atau
  bukti murid (hanya baris di layar detail slip admin). Gaji guru via
  transfer: gaji tetap tidak masuk Keuangan, biayanya tetap tercatat.
  Gaji admin via transfer: gaji + biaya sama-sama mengurangi Rekening.
  Tidak berlaku untuk pemasukan SPP via transfer, Bayar Lewat Guru
  tujuan Guru, dan Pindah Dana.
- **Data contoh dipulihkan** dari git (commit `cf60336`, sebelum
  `977458a`): `seed()` + `data/db.json` kembali ke seed lama (12 murid
  contoh, 11 aktif; income kas Des Rp2.700.000; pengeluaran Rp235.000;
  saldo Rp3.965.000). Seed kosong lama dipertahankan sebagai
  `emptySeed()`. Acara konser "GTC" tidak ikut pulih (seed git tidak
  punya acara; GTC itu acara Oim sendiri).
- **Tombol Reset Demo** di Pengaturan → Akun & Sekolah (kartu paling
  bawah, KHUSUS demo): modal menjelaskan yang dihapus vs dipertahankan,
  konfirmasi dengan mengetik RESET, memanggil
  `POST /api/reset-demo {empty:true}` lalu kembali ke halaman login.
  Endpoint `POST /api/reset-demo` kini dukung `{empty:true}` (kosong)
  dan bawaan (data contoh).

## Excel berwarna + Unduh PDF + Jenis Kelamin + Format Jam (2026-12-12)

Empat revisi Oim dari panggilan suara 13:28–13:39 WIB; demo saja,
fungsi/angka/data tidak berubah (aset `?v=17`).

- **Export Excel berwarna** (dependency baru `exceljs`; `xlsx`/SheetJS
  tetap dipakai membaca impor murid): Laporan Bulanan (9 sheet sama),
  Keuangan Pemasukan & Pengeluaran, rincian slip gaji, export murid, dan
  template impor kini berkepala judul sekolah + periode (kecuali
  export/template murid yang kepalanya tetap baris 1 supaya bisa diimpor
  kembali), kepala tabel ungu teks putih tebal rata tengah, baris
  selang-seling ungu lembut, baris total dibedakan, border tipis, lebar
  kolom pas isi, freeze panes, uang tetap angka berformat `Rp2.700.000`.
  CSV tetap teks polos.
- **Tombol Unduh PDF** di Laporan Bulanan (di samping Unduh Excel/CSV/
  Cetak): mengunduh langsung `laporan-bulanan-YYYY-MM.pdf` tanpa dialog
  cetak. PDF dibuat di browser (teks vektor Helvetica + logo dokumen
  tersemat, tanpa library tambahan) dengan tampilan sama seperti hasil
  cetak; bagian utuh tidak terpotong di tengah halaman, bagian panjang
  terpotong antarbaris dan kepala tabel berulang.
- **Jenis Kelamin** murid & guru: pilihan opsional Laki-laki/Perempuan
  di form Tambah/Ubah, tampil di Detail (kosong tampil "—"), ikut di
  kartu murid bila terisi. Export murid jadi 24 kolom; impor tetap
  menerima format lama 23/22/ringkas dan nilai L/P; nilai tidak dikenal
  dilaporkan per baris. Murid contoh fiktif terisi sesuai nama; 9 guru
  asli sengaja dikosongkan (tidak ditebak) untuk diisi admin.
- **Format Jam** di Pengaturan → Akun & Sekolah: pilihan 24 jam
  (bawaan) atau AM/PM, tersimpan per perangkat di localStorage
  (`smc-time-format`, seperti tema) sehingga desktop dan HP boleh
  berbeda. Semua pemilih jam bawaan browser diganti pemilih aplikasi
  sendiri (jadwal harian tambah/ubah, template mingguan, Pindah Jadwal,
  mode semua-kelas); menit 00–59, jam selesai otomatis tetap bekerja.
  Tampilan jam di daftar (Jadwal, Absensi, Beranda, ketersediaan
  ruangan) mengikuti format. Data tersimpan tetap `HH:MM` 24 jam.
- Perbaikan bug lama yang ketemu saat pengujian: Ubah/Hapus jadwal
  manual gagal ("Jadwal tidak ditemukan") karena kunci slot `man-<id>`
  tidak dicocokkan ke id slot; kini awalan `man-` dilepas di server.

## Impor Excel murid dropdown + NIM otomatis (2026-12-13)

Permintaan Oim saat trial pendaftaran awal ±500 murid; demo saja
(aset `?v=19`).

- Template impor murid dan export murid jadi 25 kolom dengan kolom
  **No** (nomor urut) di depan; impor mengabaikan kolom No. Template
  sudah bernomor 1–1.000 dan sheet Petunjuk diperbarui.
- Kolom pilihan di template bisa **diklik** (data validation dropdown
  standar Excel/LibreOffice/Google Sheets, baris 2–1001): Jenis
  Kelamin, Status, Kelas, Guru per kelas (nama guru pengajar kelas itu
  saat template dibuat), dan Jenis per kelas. Mengetik manual tetap
  boleh, mis. Kelas multi "Piano, Gitar" atau Guru ditulis NIG; nilai
  salah dilaporkan server per baris. Dependency langsung baru `jszip`
  dipakai menulis `showErrorMessage="0"` yang tidak bisa ditulis
  ExcelJS, supaya isian manual di luar daftar tidak ditolak Excel.
- Impor hanya mewajibkan **Nama** (dan kolom Nama di file). Kelas,
  guru, jenis, status, jenis kelamin, HP, dan kolom lain boleh kosong:
  status kosong = Aktif, jenis kosong = Reguler, murid tanpa kelas
  tetap dibuat untuk dilengkapi di web. Bila Kelas kosong tetapi kolom
  Guru/Jenis per kelas terisi, kelasnya disimpulkan dari kolom itu.
- **NIM kosong** diberi nomor otomatis berurutan dari counter (tidak
  memakai ulang nomor lama dan tidak menabrak NIM terisi di file).
  **NIM terisi** dipakai apa adanya; duplikat dengan murid lama atau
  baris lain ditolak per baris. Counter melewati NIM `SMC-<angka>`
  terisi terbesar yang berhasil masuk.
- Kompatibilitas: format lama 24/23/22/16 kolom dan file ringkas
  (mis. hanya kolom Nama) tetap diterima; export 25 kolom bisa
  diimpor kembali dengan NIM dipertahankan.

## Frekuensi les seminggu 2 kali (2026-12-13)

Permintaan Oim dari kasus nyata: murid les seminggu dua kali dan
bayar dobel untuk bulan itu; demo saja (aset `?v=20`).

- Tiap pendaftaran kelas murid punya pilihan **Frekuensi**:
  Seminggu 1 kali (bawaan, data lama tanpa field ini) atau
  Seminggu 2 kali. Pilihan ada di form Tambah Murid dan Ubah Murid
  per baris kelas, sejajar pilihan Guru dan Jenis les, dan tampil
  di kartu murid, detail murid, tabel Kelas, tagihan, kuota,
  penggajian, dan slip bila 2 kali seminggu.
- Tagihan bulanan kelas frekuensi 2 = tarif kategori x2 (varian
  diskon juga x2). Buku besar tagihan, tunggakan, kelebihan bayar
  (kredit), dan penggajian mengikuti tagihan itu otomatis; aturan
  pembagian nominal tetap (kelas/Home Privat) bagian gurunya ikut
  dobel, aturan persen/owner/umum mengikuti tagihan dobel. Murid
  frekuensi 1 tidak berubah perilakunya sama sekali.
- Kuota pertemuan kelas frekuensi 2 = 8 per bulan (sisa terbawa
  seperti sekarang); laporan kuota/absensi menyesuaikan. Jadwal
  tetap dibuat manual dua template mingguan seperti sebelumnya.
- Form Catat Pembayaran menampilkan frekuensi pada label kelas dan
  nominal terisi otomatis sesuai tagihan (dobel untuk frekuensi 2),
  tetap bisa diubah manual. Pembayaran menyimpan snapshot
  frekuensi; riwayat, detail, kwitansi (popup/cetak/PNG), dan
  baris gabungan menampilkan "Seminggu 2 kali" bila berlaku, tanpa
  membocorkan pembagian internal guru/SMC.
- Impor/ekspor Excel murid jadi 31 kolom: ditambah kolom
  **Frekuensi Drum/Vokal/Biola/Gitar/Piano/Bass** setelah kolom
  Jenis, dengan dropdown Seminggu 1 kali/Seminggu 2 kali (21
  dropdown di template, baris 2–1001). Kosong = Seminggu 1 kali;
  isian "2", "2x", "2 kali" juga diterima, nilai lain ditolak per
  baris. Format lama 25/24/23/22/16 kolom tetap bisa diimpor.
  Sheet Petunjuk diperbarui. Rincian slip gaji Excel menambah kolom
  Frekuensi.

### Perbaikan pemilih jadwal murid frekuensi 2 (2026-12-13 sore, aset `?v=21`)

Bug laporan Oim: setelah template Senin dibuat, nama murid seminggu
2 kali hilang dari pemilih Tambah Template sehingga template Rabu
tidak bisa dibuat. Pemilih murid form jadwal kini menghitung per
kelas: form template menampilkan murid selama jumlah template
mingguan kelas itu di bawah frekuensinya (dengan keterangan
"sudah 1 dari 2 jadwal"), form jadwal harian selama jadwal minggu
berjalan (Senin–Minggu, template terbentuk + slot manual) di bawah
frekuensinya; mode multi-kelas mengikuti hitungan yang sama.
Server menolak template mingguan yang melebihi frekuensi (tambah,
batch, dan ubah yang memindah murid/kelas) dengan pesan jelas;
mengubah hari/jam template sendiri tetap boleh. Jadwal harian
satu kali tidak dibatasi server (pertemuan pengganti tetap bisa
dibuat). Audit area lain (kuota/sisa pertemuan, Laporan Bulanan,
Beranda, teks Tagih via WhatsApp, Broadcast, Bayar Lewat Guru,
Home Privat frekuensi 2, kewajiban pengganti tanggal merah per
hari, Pindah Jadwal) terverifikasi sudah mengikuti frekuensi.
- Biaya pendaftaran dihitung per registrasi (keputusan Oim
  2026-12-13, aset `?v=22`): pengali = jumlah frekuensi semua
  kelas yang diambil (1 kelas 2x = Rp200.000; dua kelas masing-
  masing 1x = Rp200.000; 2 kelas salah satu 2x = Rp300.000;
  tanpa kelas tetap 1x), mengikuti pengaturan `biayaPendaftaran`.
  Label di form Tambah Murid menyesuaikan langsung
  ("… (2× registrasi)"), kotak centang tetap bisa dilepas, dan
  pencatatan Keuangan kategori Pendaftaran seperti sebelumnya.
- Pemilih murid form jadwal + angka Beranda tidak basi (laporan Oim
  2026-12-13 malam, aset `?v=23`): form Tambah Template/Jadwal
  Harian terbuka di kelas Piano sehingga murid kelas lain (mis.
  Drum frekuensi 2 belum bayar) tidak tampil dan kolom cari tidak
  menemukannya. Kini label pemilih memberi keterangan "Belum
  bayar", ada catatan petunjuk periksa pilihan Kelas, dan mengetik
  nama murid kelas lain memindahkan pilihan Kelas otomatis ke
  kelas murid itu. Peta kesiapan jadwal selalu diambil segar saat
  form dibuka. Angka Beranda (Murid Aktif dll.) hanya memakai data
  bootstrap pada render pertama; kunjungan berikutnya selalu ambil
  segar dari server, dan hitungan tab Murid disegarkan dari daftar
  murid tanpa saringan — tambah murid langsung tercermin tanpa
  muat ulang halaman.
- Mode "Buat template untuk semua kelas sekaligus" menghormati
  frekuensi (laporan Oim 2026-12-13 malam, aset `?v=24`): baris
  dibuat per jadwal yang belum terisi, bukan satu baris per kelas.
  Murid 1 kelas frekuensi 2 mendapat 2 baris berlabel "jadwal
  ke-1 dari 2" dan "jadwal ke-2 dari 2" (hari/jam/sesi/ruangan
  masing-masing); murid 2 kelas 1x+2x mendapat 3 baris; murid
  yang sudah punya 1 dari 2 template hanya ditawari sisa 1 baris
  ("jadwal ke-2 dari 2"). Simpan tetap atomik lewat
  `/api/templates/batch`: satu baris bentrok/melebihi frekuensi,
  tidak ada yang tersimpan.
  Pemilih Murid juga tetap tampil saat mode sekaligus dicentang,
  supaya murid bisa dicari/diganti tanpa melepas centang.

### Penggajian berbasis pembayaran masuk / cash basis (2026-12-19, aset `?v=25`)

Keputusan Oim: gaji guru tidak lagi dihitung dari tagihan bulan
berjalan (kas tidak menalangi tunggakan), melainkan dari pembayaran
murid yang benar-benar masuk. Aturannya:

- Bagian guru masuk gaji **bulan pembayaran diterima** (periode
  pembayaran), bukan bulan tagihan. Murid menunggak bulan ini tidak
  menghasilkan gaji bulan ini; pelunasan tunggakan bulan depan masuk
  gaji bulan depan berlabel "pelunasan tunggakan <bulan asal>".
- Tiap pembayaran dialokasikan FIFO ke bulan tagihan tertua yang
  belum tertutup untuk murid+kelas itu, dibatasi tarif satu bulan
  tagihan (frekuensi 2x = tarif x2).
- Bayar sebagian / harga diskon: bagian guru diskala sebanding jumlah
  teralokasi terhadap tarif acuan aturan (persen maupun nominal
  tetap), dihitung kumulatif per bulan tagihan sehingga pelunasan
  berikutnya tepat mencapai bagian penuh aturan itu. Contoh aturan
  nominal Rp250.000 dari tarif Rp275.000: bayar Rp200.000 menghasilkan
  Rp181.818, pelunasan Rp75.000 berikutnya menghasilkan Rp68.182.
- Kelebihan bayar/kredit dialokasikan ke bulan tagihan berikutnya
  berlabel "pembayaran di muka", tetapi bagian guru diakui saat uang
  masuk dan tidak dihitung lagi bulan berikutnya.
- Bayar lewat guru (uang dipegang guru) diskala sama dari alokasi
  pembayaran itu: bagian guru tercatat sudah diterima, bagian SMC
  jadi potongan gaji — tidak dobel.
- Biaya pendaftaran tidak masuk gaji. Pembayaran umum tanpa kelas
  (bukan pendaftaran) memakai persen umum/owner bila ada guru
  tercatat. Aturan per kelas+guru dan Home Privat tetap dipakai.
- Kartu gaji, rincian murid, slip + rincian Excel/WA, Beranda, dan
  Laporan Bulanan memakai hitungan yang sama (`payrollForMonth`).
  Label "Tagihan/Dasar tagihan" menjadi "Pembayaran masuk/Dasar
  pembayaran masuk"; rincian slip Excel menambah kolom Bulan Tagihan.

### Pindah Kelas (2026-12-20, aset `?v=26`)

Kasus Oim: murid bulan ini les Bass dan bulan ini habis, bulan depan
mau pindah Gitar. Tombol **Pindah Kelas** ada di daftar murid dan
detail murid: pilih kelas lama yang diganti, kelas baru, guru baru
(hanya pengajar kelas baru), jenis les, frekuensi, dan bulan mulai
berlaku (bawaan bulan depan). Murid/NIM tetap sama, tidak ada biaya
pendaftaran lagi, dan murid multi-kelas hanya kelas terpilih yang
pindah.

Model data: pendaftaran kelas adalah **segmen periode**
`{class, teacherId, type, freq, since, until, transferFrom?}` —
`since` bulan pertama tertagih, `until` bulan terakhir tertagih
(kosong = masih berjalan; data lama tanpa `until` berperilaku persis
seperti sebelumnya). Pindah kelas menutup segmen lama
(`until` = bulan sebelum bulan berlaku) dan membuka segmen baru
(`since` = bulan berlaku), jadi tagihan bulan berjalan tetap kelas
lama dan kelas lama tidak tertagih lagi sesudahnya. Pindah dua kali
termasuk kembali ke kelas semula (Bass → Gitar → Bass) didukung
karena segmen kelas yang sama boleh ada beberapa pada periode
berbeda. Form Ubah Murid hanya mengubah segmen yang belum ditutup;
segmen lama yang selesai selalu dipertahankan sebagai riwayat dan
tampil di detail murid ("Kelas & Riwayat Pindah Kelas").

Aturan bulan berlaku yang aman: tidak boleh di masa lalu, harus
sesudah bulan mulai kelas lama, kelas baru beda dari kelas lama dan
tidak sedang/akan diambil murid pada periode itu, guru baru harus
mengajar kelas baru, dan pindah ditolak bila sudah ada pembayaran
kelas lama yang teralokasi ke bulan >= bulan berlaku atau absensi
kelas lama di bulan >= bulan berlaku — supaya bulan yang sudah
tertagih/terbayar tidak berubah. Pembatalan/penyuntingan pindah
terjadwal yang belum berlaku belum ada; pindah terjadwal bisa
dipindah lagi dari kelas barunya untuk bulan sesudahnya.

Jadwal: template mingguan boleh punya batas `fromMonth`/`untilMonth`.
Saat pindah, template kelas lama dibatasi sampai bulan sebelum
pindah (jadwal lama berhenti terbentuk, riwayat jadwal/absensi lama
tidak dihapus) dan jadwal harian manual kelas lama mulai bulan
berlaku yang belum ada absensinya dihapus. Template kelas baru yang
dibuat sebelum bulan berlaku baru terbentuk mulai bulan itu, dan
tidak bentrok dengan template kelas lama di jam yang sama karena
rentang bulannya tidak tumpang tindih. Jadwal kelas baru dibuat
terpisah di menu Jadwal. Kuota pertemuan hanya bertambah pada bulan
segmen kelas itu berlaku.

Pembayaran & penggajian: buku besar per kelas mengalokasikan
pembayaran FIFO ke bulan tagihan tertua yang belum tertutup
(termasuk pelunasan tunggakan kelas lama sesudah pindah). Halaman
Bayar bulan sesudah pindah menampilkan baris "tunggakan kelas lama"
di samping tagihan kelas baru, dan pilihan kelas di form pembayaran
mengikuti bulan pembayaran. Alokasi penggajian cash-basis memakai
segmen yang menagih bulan tagihan itu, jadi pelunasan tunggakan Bass
di Januari masuk gaji guru Bass Januari berlabel "pelunasan
tunggakan 2026-12" dan pembayaran Gitar Januari masuk gaji guru
Gitar. Kelebihan bayar di luar semua bulan tagihan kelas lama tidak
menghasilkan bagian guru. Bayar dobel yang menyeberang bulan pindah
ditolak dengan penjelasan.

Permukaan lain mengikuti kelas yang berlaku: daftar murid menampilkan
chip kelas sekarang + penanda "→ Gitar mulai Januari 2027", saringan
kelas/menu Kelas/guru/Broadcast memakai kelas yang berlaku sekarang,
Laporan Bulanan menghitung aktif per kelas pada bulan laporan dan
murid pindah bukan murid baru, ekspor Excel menampilkan kelas yang
berlaku sekarang (impor lama tetap jalan), dan tunggakan kelas lama
tetap masuk tunggakan Keuangan/Beranda sampai dilunasi.

## Hutang guru/owner/admin (?v=27, 2026-12-22)

Penggajian punya tab "Hutang Guru/Owner": admin mencatat hutang pribadi
guru/owner/admin (tanggal, jumlah, keterangan kebutuhan), bisa diubah/
dihapus, sisa hutang tampil per orang dan hutang lunas ditandai Lunas.
Hutang tidak mengambil uang kas SMC — sekolah hanya mencatat dan
memotongkan dari gaji. Saat Bayar Gaji ada isian "Potong hutang" (bawaan
sebesar min(sisa hutang, sisa gaji), bisa diubah termasuk 0) dan nominal
dibayar bersih menyesuaikan; potongan dialokasikan ke hutang tertua dulu,
tampil di slip gaji (layar/cetak/PDF/PNG/WA/Excel) beserta keterangan dan
sisa hutang, dan tidak menjadi pemasukan kas/rekening. Bila hutang lebih
besar dari gaji, sisanya lanjut ke bulan berikutnya. Menghapus slip
mengembalikan sisa hutang. Laporan Bulanan memisahkan gaji dibayar bersih
dan potongan hutang; Beranda mengikuti sisa gaji sesudah potongan.

## Mutasi Bank (?v=28, 2026-12-22)

Keuangan → Saldo per Dompet punya tombol "Mutasi Bank" sejajar Saldo Awal
dan Biaya Admin Bank. Admin memilih bulan lalu menyalin tiga angka dari
cetakan mutasi bank: Bunga (pemasukan Rekening kategori Bunga Bank),
Pajak Bunga (pengeluaran Rekening kategori Pajak Bunga), dan Biaya Admin
(pengeluaran Rekening kategori Biaya Admin Bank). Nominal boleh bersen
2 desimal (mis. 603,24) supaya saldo Rekening cocok dengan mutasi sampai
sen. Mengubah isian bulan yang sama mengoreksi catatan, tidak dobel;
isian boleh dikosongkan per pos. Biaya admin yang diisi lewat Mutasi Bank
menggantikan potongan otomatis Biaya Admin Bank bulan itu (tidak dobel);
dikosongkan berarti potongan otomatis tetap berlaku, diisi 0 berarti
bulan itu memang tidak ada biaya admin. Tiga pos tampil sendiri-sendiri
di Keuangan, Laporan Bulanan (layar/cetak/PDF), dan unduhan Excel/CSV.

Tambahan ?v=29: form Mutasi Bank juga memuat daftar Biaya Transfer
antarbank per transaksi (tanggal, transfer ke siapa, biaya adminnya;
tambah/ubah/hapus baris). Tiap baris tercatat pengeluaran Rekening
kategori Biaya Transfer. Laporan Bulanan menampilkan ringkasan jumlah
transaksi dan totalnya beserta rincian satu per satu di layar, cetak,
PDF, Excel, dan CSV. Ini berbeda dari "Biaya Admin / Bunga" per
transaksi keluar yang sudah ada (tertaut ke pengeluaran/gaji sumbernya),
jadi tidak dobel.

Tambahan ?v=30: Laporan Bulanan membagi pengeluaran dua kelompok seperti
laporan admin — "Pengeluaran lewat Rekening Bank" dan "Pengeluaran lewat
Kas (Cash)" — masing-masing rincian per kategori dan total sendiri, lalu
Total Pengeluaran Gabungan. Pos Mutasi Bank (pajak bunga, biaya admin,
biaya transfer) masuk kelompok Rekening; gaji admin masuk kelompok
sesuai metode bayarnya. Tampil di layar, cetak, PDF, Excel, dan CSV;
total Rekening + total Kas selalu sama dengan total gabungan.

Tambahan ?v=31: di dalam Pengeluaran lewat Rekening Bank, pos potongan
admin bank dijadikan satu kelompok "Biaya Admin Bank" dengan total
adminnya, rincian di bawahnya: biaya admin bulanan, pajak bunga, dan
biaya transfer (jumlah transaksi, total, rincian per transaksi). Ini
subtotal dari baris Rekening yang sama, tidak dobel hitung dengan total
Rekening/Kas/gabungan.

Tambahan ?v=32: biaya transfer diisi sekali di form Bayar Gaji
(transfer) dan Tambah/Ubah Pengeluaran Rekening ("Biaya Transfer (Rp)",
boleh kosong sesama bank), otomatis jadi baris biaya transfer per
transaksi (kategori Biaya Transfer, kelompok Biaya Admin Bank, tampil
di Mutasi Bank bertanda otomatis dari penggajian/pengeluaran).
Mekanisme lama "Biaya admin / bunga" disatukan ke sini, catatan lama
dimigrasi kategorinya. Ubah/hapus slip/pengeluaran mengoreksi barisnya;
biaya transfer bukan potongan gaji. Daftar manual Mutasi Bank tetap
ada untuk rekonsiliasi. Tombol lama "Biaya Admin Bank" di Keuangan
disembunyikan (pengaturan/hitungan otomatis tidak dihapus).

Tambahan ?v=33: Upload PDF Mutasi Bank di popup Mutasi Bank. PDF mutasi
asli (maks 10 MB) dibaca di server tanpa dependensi tambahan — termasuk
e-statement BCA terenkripsi AES-256 berkatasandi kosong — hanya untuk
empat pos admin bank: BIAYA ADM, BUNGA (keterangan persis), PAJAK BUNGA,
dan SWITCHING DB TRANSFER KE <kode>; baris lain diabaikan total. Hasil
bacaan tampil sebagai pratinjau (bulan terdeteksi dari periode PDF, tiga
angka dan daftar biaya transfer bisa dikoreksi/dihapus/ditambah) dan
tidak ada yang tercatat sebelum admin menekan Simpan. Biaya transfer
yang cocok tanggal+jumlah dengan baris yang sudah tercatat (manual, dari
PDF sebelumnya, atau otomatis dari penggajian/pengeluaran) ditandai
"sudah tercatat" dan tidak ditambah lagi, kecuali admin mengubah
centangnya; baris baru dari PDF ditandai sumber PDF. PDF asli diarsipkan
per bulan di DATA_DIR/bank-statements/ (daftar arsip di popup Mutasi
Bank: bulan, nama berkas, tanggal upload, Lihat/Unduh; hanya admin
login; upload ulang bulan yang sama mengganti arsip setelah konfirmasi).
Berkas bukan PDF ditolak; PDF scan/tanpa teks/format tak dikenal
dilaporkan tidak terbaca dan admin mengisi manual, arsipnya tetap bisa
disimpan. Bulan transaksi PDF yang dipakai, jadi laporan bulan itu yang
terkoreksi walau mutasi diterima bulan berikutnya.

Tambahan ?v=34: slip gaji selalu menampilkan keterangan sisa hutang
belum lunas bila penerima (guru, owner-guru, admin gaji tetap) masih
punya sisa hutang, termasuk bila potongan bulan itu 0 — tertulis
"Sisa hutang belum lunas RpX (keterangan kebutuhan, tanggal hutang) —
bulan ini tidak dipotong". Bila dipotong sebagian tampil potongan +
sisa total sesudahnya; bila lunas total tampil sisa Rp0/Lunas. Angka
sisa adalah snapshot saat slip dibuat (tersimpan di slip), jadi slip
lama yang dibuka ulang tidak berubah walau hutang belakangan
ditambah/dilunasi. Slip lama sebelum fitur ini hanya menampilkan sisa
bila bisa dihitung pasti dari riwayat sampai slip itu (hutang
bertanggal s.d. tanggal bayar slip dikurangi potongan slip sampai
slip itu, dicocokkan dengan snapshot alokasi di slip lama); bila
riwayatnya tidak konsisten keterangan tidak ditampilkan. Tampil di
detail slip (layar/cetak/PDF), PNG, Excel rincian (termasuk slip
admin), kedua varian WA, dan daftar Riwayat slip. Hitungan gaji/kas
tidak berubah: potong 0 berarti bersih penuh dan sisa hutang utuh.

Tambahan ?v=35 (2026-12-24): logika libur tanggal merah diubah sesuai
keputusan Oim — libur ditentukan SMC, bukan semua tanggal merah otomatis
libur. Tiap tanggal di Jadwal > Tanggal Merah berstatus Libur SMC (aktif)
atau Bukan libur SMC; admin bisa menonaktifkan/mengaktifkan, menghapus,
dan menambah hari libur sendiri (centang "Jadikan libur SMC"). Contoh
live: 24 Des 2026 cuti bersama bukan libur SMC (hari biasa, pilihan
absensi Libur tidak muncul), 25 Des 2026 libur SMC (jadwal Tiara Vokal
16.00 tampil berketerangan Libur SMC). Sinkronisasi libur nasional tidak
menyentuh tanggal yang sudah tercatat, jadi yang dinonaktifkan admin
tidak hidup lagi; tanggal baru masuk sebagai Libur SMC aktif untuk
diperiksa/dinonaktifkan admin. Jadwal yang jatuh libur SMC kepakai/hangus
kuota pertemuan bulan itu (absensi Libur berbobot sesi, termasuk kuota 8
seminggu 2 kali), tidak terbawa ke bulan berikutnya dan tanpa kewajiban
pertemuan pengganti — aturan lama "libur tidak mengurangi jatah + 2
tanggal merah hari sama = 1 pengganti" dihapus; pengganti wajib tinggal
dari Izin/Sakit. Pindah jadwal dari hari libur ke bulan berikutnya boleh:
bulan asal tetap 3 les + 1 libur hangus (tidak dapat kredit), pertemuan
pindahan ikut kuota bulan tujuan (Januari tetap 4 termasuk pindahan,
bukan 5) karena pindahannya ditandai movedFromLibur, bukan pengganti
gratis. Alasan pindah Libur hanya untuk jadwal asal hari libur SMC, dan
tanggal tujuan tidak boleh libur SMC. 1 Jan 2027 tidak ditambahkan/
diputuskan di perubahan ini.

Tambahan ?v=37 (2026-12-24): Laporan SHU di Laporan Bulanan (layar/cetak
HTML yang sama, PDF, Excel sheet "Laporan SHU", CSV) sesuai rumus Oim.
SHU kotor = bagian SMC pembayaran murid diakui max(bulan pembayaran, bulan
tagihan) — titipan bulan depan masuk SHU bulan yang dibayarkan, pelunasan
tunggakan masuk bulan uang diterima — ditambah biaya pendaftaran bulan
terima dan bunga bank. SHU bersih = SHU kotor dikurangi semua pengeluaran
bulan itu termasuk gaji admin dibayar bersih (gaji guru tidak dikurangi
lagi). Saldo akhir SMC kumulatif dari saldo awal Kas+Rekening; titipan
akhir bulan dirinci per murid/NIM/kelas/untuk bulan/nominal + bagian
guru/SMC; saldo total akhir = saldo akhir + titipan. Hutang owner kini bisa
dipilih diambil dari Kas Tunai/Rekening di form Catat/Ubah Hutang (hanya
owner; guru biasa/admin/owner tanpa sumber tidak mengambil kas seperti
semula): dompet sumber berkurang saat hutang dicatat, kembali saat dipotong
di slip (bulan tanggal bayar slip), bukan pengeluaran sehingga SHU bersih
utuh, tampil sebagai "uang masih di owner" per owner; uang yang
benar-benar ada = saldo total akhir dikurangi uang di owner. Rekonsiliasi
menampilkan saldo Kas+Rekening sebenarnya dan selisihnya terhadap uang
yang benar-benar ada, diuraikan bagian guru yang sudah dipisah dari
pembayaran masuk kas, bagian SMC/titipan yang masih dipegang guru, titipan
bayar dobel yang record kasnya bulan depan, dan sisa tak terjelaskan apa
adanya (0 pada data konsisten).

Tambahan ?v=38 (2026-12-24): tab "Laporan Bulanan" di menu Keuangan
diganti nama menjadi "Arus Kas Bulanan" (tombol tab + judul tab) agar
tidak membingungkan dengan menu sidebar "Laporan Bulanan" (laporan
lengkap resmi berisi SHU, unduhan, PDF, cetak — namanya tetap).
