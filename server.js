// Demo publik Synonym Music Course — server demo (data contoh, fiktif).
// Node.js + paket xlsx (membaca impor Excel) + exceljs (export Excel
// berformat/berwarna). Penyimpanan: satu file JSON.
// Jalankan: PORT=8091 node server.js
const http = require('http');
const https = require('https');
const tls = require('tls');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const XLSX = require('xlsx');
const ExcelJS = require('exceljs');
const JSZip = require('jszip');

const PORT = parseInt(process.env.PORT || '8092', 10);
const DIR = __dirname;
// Penyimpanan tetap (persistent storage): bila env DATA_DIR di-set (mis. Volume
// Railway yang di-mount di /data), data dibaca/ditulis di sana supaya tidak hilang
// saat redeploy. Bila tidak di-set, perilaku lokal tidak berubah sama sekali.
const DATA_DIR = process.env.DATA_DIR || path.join(DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');
const PUBLIC_DIR = path.join(DIR, 'public');

const RUPIAH = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');

// ---------- Export Excel berformat & berwarna (ExcelJS) ----------
// SheetJS (xlsx) edisi komunitas tidak menulis gaya sel, jadi semua export
// .xlsx memakai ExcelJS: judul navy, kepala tabel ungu SMC teks putih tebal,
// baris selang-seling ungu sangat lembut (banded), baris total dibedakan
// warnanya, lebar kolom pas isi, angka uang tetap angka berformat Rp
// (bisa dihitung di Excel), bekukan baris kepala. Paket xlsx tetap dipakai
// untuk MEMBACA file impor murid. Isi/angka/urutan tidak berubah dari
// export lama — yang berubah hanya format tampilannya (permintaan Oim
// 2026-12-12: kolom rapi, ada warnanya, enak dipakai).
const XL = {
  navy: 'FF141A38', purple: 'FF6D5DF6', band: 'FFF4F2FF',
  totalFill: 'FFE3DEFF', headSoft: 'FFEDE9FE', border: 'FFD9D4F2',
  muted: 'FF6B7194', white: 'FFFFFFFF',
};
const XL_MONEY = '[$-421]"Rp"#,##0'; // Rp2.700.000 (titik ribuan id-ID)
const XL_COUNT = '[$-421]#,##0';
function xlDisplayLen(v, type) {
  if (v === null || v === undefined || v === '') return 0;
  if (type === 'money' && typeof v === 'number') {
    return ('Rp' + Math.abs(v).toLocaleString('id-ID')).length + (v < 0 ? 1 : 0);
  }
  return String(v).length;
}
// sheets: [{ name, title, subtitle, freeze (nomor baris), autofilter, widths,
//   blocks: [{ heading, headers, types ('text'|'money'|'count'|'center'),
//              rows, totalLast, boldRows, note, plain }] }]
async function buildStyledXlsx(sheets) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Synonym Music Course';
  const thin = { style: 'thin', color: { argb: XL.border } };
  const allBorder = { top: thin, left: thin, bottom: thin, right: thin };
  const fill = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
  for (const sh of sheets) {
    const ws = wb.addWorksheet(sh.name);
    const blocks = sh.blocks || [];
    const colCount = Math.max(1, ...blocks.map(b => Math.max(
      (b.headers || []).length, ...(b.rows || []).map(r => r.length), 1)));
    // Lebar kolom dari isi terpanjang (kepala + baris), dibatasi wajar.
    const colWidths = [];
    for (let i = 0; i < colCount; i++) {
      let w = 10;
      for (const b of blocks) {
        if (b.headers && b.headers[i]) w = Math.max(w, String(b.headers[i]).length + 2);
        for (const r of b.rows || []) {
          if (r.length === 1 && colCount > 1) continue;
          w = Math.max(w, xlDisplayLen(r[i], (b.types || [])[i]) + 2);
        }
      }
      colWidths.push(sh.widths && sh.widths[i] ? sh.widths[i] : Math.min(38, Math.max(12, w)));
    }
    let rowNo = 0;
    if (sh.title) {
      rowNo++;
      ws.mergeCells(rowNo, 1, rowNo, colCount);
      const c = ws.getCell(rowNo, 1);
      c.value = sh.title;
      c.font = { name: 'Calibri', size: 15, bold: true, color: { argb: XL.white } };
      c.fill = fill(XL.navy);
      c.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
      ws.getRow(rowNo).height = 28;
    }
    if (sh.subtitle) {
      rowNo++;
      ws.mergeCells(rowNo, 1, rowNo, colCount);
      const c = ws.getCell(rowNo, 1);
      c.value = sh.subtitle;
      c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: XL.navy } };
      c.fill = fill(XL.headSoft);
      c.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
      ws.getRow(rowNo).height = 21;
    }
    if (sh.title || sh.subtitle) rowNo++; // baris kosong pemisah
    let firstHeaderRow = 0;
    blocks.forEach((b, bi) => {
      if (bi > 0) rowNo++; // pemisah antarblok
      if (b.heading) {
        rowNo++;
        ws.mergeCells(rowNo, 1, rowNo, colCount);
        const c = ws.getCell(rowNo, 1);
        c.value = b.heading;
        c.font = { name: 'Calibri', size: 11.5, bold: true, color: { argb: XL.navy } };
        c.fill = fill(XL.headSoft);
        c.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        ws.getRow(rowNo).height = 20;
      }
      if (b.headers && b.headers.length) {
        rowNo++;
        if (!firstHeaderRow) firstHeaderRow = rowNo;
        b.headers.forEach((h, i) => {
          const c = ws.getCell(rowNo, i + 1);
          c.value = h;
          c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: XL.white } };
          c.fill = fill(XL.purple);
          c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          c.border = allBorder;
        });
        ws.getRow(rowNo).height = 30;
      }
      const rows = b.rows || [];
      rows.forEach((r, ri) => {
        rowNo++;
        const isTotal = !!(b.totalLast && ri === rows.length - 1 && rows.length > 1);
        const isBold = isTotal || (b.boldRows || []).includes(ri);
        // Baris penanda kosong ("Tidak ada ...") tampil miring abu-abu.
        const isEmpty = rows.length === 1 && /^Tidak ada/.test(String(r[0] || ''));
        const isSingle = r.length === 1 && colCount > 1 && !!(b.headers || b.heading);
        if (isSingle) ws.mergeCells(rowNo, 1, rowNo, colCount);
        const cells = isSingle ? 1 : Math.min(colCount, Math.max((b.headers || []).length, r.length));
        for (let i = 0; i < cells; i++) {
          const c = ws.getCell(rowNo, i + 1);
          const v = r[i];
          c.value = v === undefined ? '' : v;
          const type = (b.types || [])[i] || 'text';
          c.font = {
            name: 'Calibri', size: 11, bold: isBold,
            italic: isEmpty || isSingle,
            color: { argb: (isEmpty || isSingle) ? XL.muted : XL.navy },
          };
          if (isTotal) c.fill = fill(XL.totalFill);
          else if (ri % 2 === 1) c.fill = fill(XL.band);
          if (!b.plain) {
            c.border = isTotal
              ? { ...allBorder, top: { style: 'medium', color: { argb: XL.purple } } }
              : allBorder;
          }
          if (type === 'money' && typeof v === 'number') {
            c.numFmt = XL_MONEY;
            c.alignment = { horizontal: 'right', vertical: 'middle' };
          } else if (type === 'count' && typeof v === 'number') {
            c.numFmt = XL_COUNT;
            c.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (type === 'center') {
            c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          } else {
            c.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
          }
        }
        // Tinggi baris mengikuti teks yang membungkus (wrap) per kolom.
        let lines = 1;
        r.forEach((v, i) => {
          const type = (b.types || [])[i] || 'text';
          if (type === 'money' || type === 'count') return;
          const w = isSingle ? colWidths.reduce((a, x) => a + x, 0) : (colWidths[i] || 12);
          lines = Math.max(lines, Math.ceil(xlDisplayLen(v, type) / Math.max(6, w - 1)));
        });
        ws.getRow(rowNo).height = Math.max(19, lines * 15 + 4);
      });
      if (b.note) {
        rowNo++;
        ws.mergeCells(rowNo, 1, rowNo, colCount);
        const c = ws.getCell(rowNo, 1);
        c.value = b.note;
        c.font = { name: 'Calibri', size: 10, italic: true, color: { argb: XL.muted } };
        c.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        const noteW = colWidths.reduce((a, x) => a + x, 0);
        ws.getRow(rowNo).height = Math.max(19, Math.ceil(String(b.note).length / Math.max(20, noteW - 2)) * 14 + 6);
      }
    });
    colWidths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
    const freezeRow = sh.freeze || firstHeaderRow;
    if (freezeRow) ws.views = [{ state: 'frozen', ySplit: freezeRow }];
    if (sh.autofilter && firstHeaderRow) {
      ws.autoFilter = {
        from: { row: firstHeaderRow, column: 1 },
        to: { row: firstHeaderRow, column: colCount },
      };
    }
    // Dropdown pilihan klik (data validation list standar OOXML, terbaca
    // Excel/LibreOffice/Google Sheets). allowBlank: kolom boleh kosong.
    for (const v of sh.validations || []) {
      if (!v.range || !v.values || !v.values.length) continue;
      ws.dataValidations.add(v.range, {
        type: 'list', allowBlank: true,
        showInputMessage: !!v.prompt,
        promptTitle: v.promptTitle || undefined,
        prompt: v.prompt || undefined,
        formulae: ['"' + v.values.map(x => String(x).replace(/"/g, '""')).join(',') + '"'],
      });
    }
    ws.pageSetup = {
      paperSize: 9, orientation: colCount > 6 ? 'landscape' : 'portrait',
      fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    };
    ws.printOptions = { horizontalCentered: true };
  }
  let buf = Buffer.from(await wb.xlsx.writeBuffer());
  // ExcelJS tidak bisa menulis showErrorMessage="0"; tanpa itu Excel
  // menolak isian manual di luar daftar (mis. Kelas "Piano, Gitar" atau
  // Guru ditulis NIG). Dropdown tetap untuk diklik, mengetik tetap boleh;
  // nilai yang salah tetap dilaporkan server per baris saat impor.
  if (sheets.some(sh => (sh.validations || []).length)) {
    const zip = await JSZip.loadAsync(buf);
    for (const name of Object.keys(zip.files)) {
      if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) continue;
      const xml = await zip.file(name).async('string');
      if (!xml.includes('<dataValidation')) continue;
      zip.file(name, xml.replace(/<dataValidation\b([^>]*)>/g, (m, attrs) =>
        '<dataValidation' + (/showErrorMessage=/.test(attrs)
          ? attrs.replace(/showErrorMessage="[^"]*"/, 'showErrorMessage="0"')
          : attrs + ' showErrorMessage="0"') + '>'));
    }
    buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  }
  return buf;
}
const schoolTitle = () => (db.settings && db.settings.schoolName) || 'Synonym Music Course';
// Jenis kelamin murid/guru (opsional, permintaan Oim 2026-12-12):
// '' (belum diisi) | 'Laki-laki' | 'Perempuan'. Nilai lain -> null (tidak
// valid). Menerima singkatan L/P dsb. supaya impor file fleksibel.
function normalizeGender(v) {
  const t = String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!t) return '';
  if (['laki-laki', 'laki laki', 'l', 'pria', 'male', 'cowok'].includes(t)) return 'Laki-laki';
  if (['perempuan', 'p', 'wanita', 'female', 'cewek'].includes(t)) return 'Perempuan';
  return null;
}
// Semua tanggal memakai WIB (Asia/Jakarta), bukan UTC server — supaya bulan
// yang dilihat murid/admin di Indonesia konsisten dengan tanggal di HP mereka.
const WIB_OFFSET = 7 * 60 * 60 * 1000;
const wibDate = () => new Date(Date.now() + WIB_OFFSET);
const MONTH_NOW = () => {
  const d = wibDate();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};
const TODAY = () => {
  const d = wibDate();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};
const NEXT_MONTH = (month) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const PREV_MONTH = (month) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const isMonthStr = v => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v || ''));
// ---------- riwayat kelas per murid (fitur Pindah Kelas, 2026-12-20) ----------
// Pendaftaran kelas adalah SEGMEN periode: {class, teacherId, type, freq,
// since, until, transferFrom?}. since = bulan pertama tertagih, until =
// bulan terakhir tertagih (inklusif); until kosong/null = masih berjalan
// tanpa batas (data lama tanpa until berperilaku persis seperti sebelum
// fitur ini). Pindah kelas menutup segmen lama (until = bulan sebelum
// bulan berlaku) dan menambah segmen baru (since = bulan berlaku), jadi
// bulan lama tetap tercatat kelas+guru lama dan bulan baru kelas+guru
// baru. Murid multi-kelas: hanya segmen kelas yang pindah yang berubah.
const enrInMonth = (e, month) => !!e && (!e.since || e.since <= month) && (!e.until || month <= e.until);
const segmentsOf = (st, cls) => ((st && st.enrollments) || []).filter(e => !cls || e.class === cls)
  .slice().sort((a, b) => String(a.since || '').localeCompare(String(b.since || '')));
// Segmen kelas yang berlaku pada bulan tertentu; bila bulan itu di luar
// semua segmen, kembalikan segmen terdekat sebelumnya (untuk pembayaran
// tunggakan kelas lama) atau segmen berikutnya (pembayaran di muka).
function enrForMonth(st, cls, month) {
  const segs = segmentsOf(st, cls);
  if (!segs.length) return null;
  const hit = segs.find(e => enrInMonth(e, month));
  if (hit) return hit;
  const before = segs.filter(e => e.until && e.until < month);
  if (before.length) return before[before.length - 1];
  return segs.find(e => e.since && e.since > month) || segs[segs.length - 1];
}
// Segmen yang berlaku pada bulan tertentu (kelas yang sedang diambil).
const currentEnrollments = (st, month) => ((st && st.enrollments) || []).filter(e => enrInMonth(e, month || MONTH_NOW()));
// Segmen yang belum ditutup: yang sedang berjalan + yang terjadwal mulai
// bulan depan (hasil pindah kelas yang belum berlaku).
const openEnrollments = st => ((st && st.enrollments) || []).filter(e => !e.until);
// Kelas unik yang pernah/sedang diambil murid (untuk riwayat & buku besar).
const studentClasses = st => [...new Set(((st && st.enrollments) || []).map(e => e.class))];
const classListLabel = st => currentEnrollments(st).map(e => e.class).join(', ') || studentClasses(st).join(', ');
const CLASSES = ['Drum', 'Vokal', 'Biola', 'Gitar', 'Piano', 'Bass'];
const normDigits = s => String(s || '').replace(/\D/g, '').replace(/^62/, '0');
const waNumber = phone => {
  const d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('62')) return d;
  if (d.startsWith('0')) return '62' + d.slice(1);
  if (d.startsWith('8')) return '62' + d;
  return d;
};

// ---------- password hashing (scrypt) ----------
function hashSecret(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}
function checkSecret(secret, stored) {
  if (!stored || !stored.startsWith('scrypt:')) return false;
  const [, salt, hash] = stored.split(':');
  const test = crypto.scryptSync(secret, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}
const newId = () => crypto.randomBytes(8).toString('hex');
const newCode = () => String(Math.floor(100000 + Math.random() * 900000));

// ---------- seed: data contoh (murid + pembayaran contoh fiktif; guru/owner memakai nama asli atas perintah Oim) ----------
// seed() = data contoh (dipakai reset-demo bawaan + salinan awal DATA_DIR).
// emptySeed() = kondisi kosong seperti reset 2026-12-11 (murid 0, keuangan 0;
// guru/owner/tarif/aturan/ruangan/libur tetap) — dipakai tombol Reset Demo.
function emptySeed() {
  const teachers = [
    { id: 'T01', nig: 'SMC-G001', name: 'Danu', classes: ['Drum'], phone: '081200010001', status: 'aktif' },
    { id: 'T02', nig: 'SMC-G002', name: 'Alex', classes: ['Drum'], phone: '081200010002', status: 'aktif' },
    { id: 'T03', nig: 'SMC-G003', name: 'Halim', classes: ['Drum'], phone: '081200010003', status: 'aktif' },
    { id: 'T04', nig: 'SMC-G004', name: 'Apray', classes: ['Vokal'], phone: '081200010004', status: 'aktif' },
    { id: 'T05', nig: 'SMC-G005', name: 'Ari Nugroho', classes: ['Biola'], phone: '081200010005', status: 'aktif' },
    { id: 'T06', nig: 'SMC-G006', name: 'Ary Pran', classes: ['Gitar'], phone: '081200010006', status: 'aktif' },
    { id: 'T07', nig: 'SMC-G007', name: 'Fonso', classes: ['Piano'], phone: '081200010007', status: 'aktif' },
    { id: 'T08', nig: 'SMC-G008', name: 'Angga', classes: ['Piano'], phone: '081200010008', status: 'aktif' },
    { id: 'T09', nig: 'SMC-G009', name: 'Jojo', classes: ['Piano', 'Bass'], phone: '081200010009', status: 'aktif' },
  ];
  const students = [];
  return {
    settings: {
      schoolName: 'Synonym Music Course',
      address: 'Jl. Melati No. 12, Yogyakarta (alamat contoh)',
      email: 'demo@synonymmusic.example',
      whatsapp: '081200000000',
      logo: null,
      logoDokumen: null,
      tariffs: { regular: 275000, biola: 350000, hp_dalam: 350000, hp_luar: 500000 },
      teacherPercent: 50,
      ownerPercent: 90.09,
      discountPercent: 27.27272727,
      adminSalary: 2000000,
      biayaPendaftaran: 100000,
      rooms: ['Ruangan A', 'Ruangan B', 'Ruangan C', 'Ruangan D', 'Ruangan E', 'Ruangan F'],
    },
    // Daftar tarif (Butir 5): satu baris per Kelas + Jenis; teacherId null =
    // tarif umum kelas itu, terisi = tarif khusus guru itu di kombinasi tsb.
    // Seed disamakan dengan tarif lama supaya tagihan contoh tidak berubah:
    // Reguler 275.000 (Biola 350.000), HP dalam kota 350.000, HP luar 500.000.
    tariffList: [
      { id: 'TF01', class: 'Drum', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF02', class: 'Vokal', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF03', class: 'Biola', type: 'reguler', amount: 350000, teacherId: null },
      { id: 'TF04', class: 'Gitar', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF05', class: 'Piano', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF06', class: 'Bass', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF07', class: 'Drum', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF08', class: 'Vokal', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF09', class: 'Biola', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF10', class: 'Gitar', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF11', class: 'Piano', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF12', class: 'Bass', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF13', class: 'Drum', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF14', class: 'Vokal', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF15', class: 'Biola', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF16', class: 'Gitar', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF17', class: 'Piano', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF18', class: 'Bass', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
    ],
    classRules: [
      { id: 'CR1', class: 'Biola', teacherId: 'T05', mode: 'percent', value: 75 },
      // Guru-owner (aturan Rupiah Rp250.000/murid, seperti aturan owner di aplikasi asli).
      { id: 'CR2', class: 'Piano', teacherId: 'T07', mode: 'rupiah', value: 250000 },
      { id: 'CR3', class: 'Gitar', teacherId: 'T06', mode: 'rupiah', value: 250000 },
      { id: 'CR4', class: 'Vokal', teacherId: 'T04', mode: 'rupiah', value: 250000 },
      // Aturan eksplisit 50% (angkanya sama dengan persen umum; dibuat Oim di aplikasi asli).
      { id: 'CR5', class: 'Drum', teacherId: 'T01', mode: 'percent', value: 50 },
      { id: 'CR6', class: 'Drum', teacherId: 'T02', mode: 'percent', value: 50 },
      { id: 'CR7', class: 'Drum', teacherId: 'T03', mode: 'percent', value: 50 },
      { id: 'CR8', class: 'Piano', teacherId: 'T08', mode: 'percent', value: 50 },
      { id: 'CR9', class: 'Piano', teacherId: 'T09', mode: 'percent', value: 50 },
      { id: 'CR10', class: 'Bass', teacherId: 'T09', mode: 'percent', value: 50 },
    ],
    // Owner (nama asli SMC, atas perintah Oim): Fonso, Apray, Ary Pran.
    owners: [
      { id: 'OW1', teacherId: 'T07' },
      { id: 'OW2', teacherId: 'T04' },
      { id: 'OW3', teacherId: 'T06' },
    ],
    hpRules: [
      { id: 'HR1', class: 'Piano', teacherId: 'T08', location: 'dalam', teacherAmount: 175000, tariff: 350000 },
      { id: 'HR2', class: 'Piano', teacherId: 'T08', location: 'luar', teacherAmount: 300000, tariff: 500000 },
      { id: 'HR3', class: 'Piano', teacherId: 'T07', location: 'dalam', teacherAmount: 325000, tariff: 350000 },
    ],
    users: [{
      username: 'Admin', name: 'Admin Demo',
      passwordHash: hashSecret('demo123'),
      securityQuestion: 'Apa warna favorit admin demo?',
      securityAnswerHash: hashSecret('biru'),
    }],
    teachers,
    students,
    payments: [],
    expenses: [],
    // Acara/konser (Menu Konser): wadah pengeluaran per acara. Seed kosong.
    events: [],
    transfers: [],
    // day: 0=Minggu..6=Sabtu ; time: "HH:MM" ; sessions: jumlah sesi 45 menit
    templates: [],
    manualSlots: [],
    // Jadwal template yang dipindah/dihapus untuk tanggal tertentu
    // ({key: 'tpl-TPL1-2026-12-16', action: 'moved'|'deleted'}).
    slotOverrides: [],
    attendance: [],
    // Slip gaji: seed kosong (tidak ada slip contoh).
    slips: [],
    // Hutang pribadi guru/owner/admin: dicatat saja, tidak menyentuh kas SMC.
    debts: [],
    sessions: [],
    resetStates: {},
    holidays: [
      { id: 'H01', date: '2026-12-24', name: 'Cuti Bersama Hari Raya Natal', source: 'auto', smcLibur: false },
      { id: 'H02', date: '2026-12-25', name: 'Hari Raya Natal', source: 'auto', smcLibur: true },
      { id: 'H03', date: '2026-01-01', name: 'Tahun Baru 2026 Masehi', source: 'auto' },
      { id: 'H04', date: '2026-01-16', name: 'Isra Mikraj Nabi Muhammad S.A.W.', source: 'auto' },
      { id: 'H05', date: '2026-02-16', name: 'Tahun Baru Imlek 2577 Kongzili', source: 'auto' },
      { id: 'H06', date: '2026-02-17', name: 'Tahun Baru Imlek 2577 Kongzili', source: 'auto' },
      { id: 'H07', date: '2026-03-18', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', source: 'auto' },
      { id: 'H08', date: '2026-03-19', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', source: 'auto' },
      { id: 'H09', date: '2026-03-20', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H10', date: '2026-03-21', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H11', date: '2026-03-22', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H12', date: '2026-03-23', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H13', date: '2026-03-24', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H14', date: '2026-04-03', name: 'Wafat Yesus Kristus', source: 'auto' },
      { id: 'H15', date: '2026-04-05', name: 'Kebangkitan Yesus Kristus (Paskah)', source: 'auto' },
      { id: 'H16', date: '2026-05-01', name: 'Hari Buruh Internasional', source: 'auto' },
      { id: 'H17', date: '2026-05-14', name: 'Kenaikan Yesus Kristus', source: 'auto' },
      { id: 'H18', date: '2026-05-15', name: 'Kenaikan Yesus Kristus', source: 'auto' },
      { id: 'H19', date: '2026-05-27', name: 'Idul Adha 1447 Hijriah', source: 'auto' },
      { id: 'H20', date: '2026-05-28', name: 'Idul Adha 1447 Hijriah', source: 'auto' },
      { id: 'H21', date: '2026-05-31', name: 'Hari Raya Waisak 2570 BE', source: 'auto' },
      { id: 'H22', date: '2026-06-01', name: 'Hari Lahir Pancasila', source: 'auto' },
      { id: 'H23', date: '2026-06-16', name: '1 Muharam Tahun Baru Islam 1448 Hijriah', source: 'auto' },
      { id: 'H24', date: '2026-08-17', name: 'Proklamasi Kemerdekaan', source: 'auto' },
      { id: 'H25', date: '2026-08-25', name: 'Maulid Nabi Muhammad S.A.W.', source: 'auto' },
    ],
    broadcasts: [
      { id: 'BC1', code: 'SMC-BC-0001', title: 'Pengingat Pembayaran', message: 'Halo, ini pengingat pembayaran les bulan Desember 2026. Mohon segera dibayarkan. Terima kasih — Synonym Music Course.', createdAt: '2026-12-07', recipients: [
        { studentId: 'S01', sent: true }, { studentId: 'S02', sent: true }, { studentId: 'S03', sent: false },
        { studentId: 'S04', sent: false }, { studentId: 'S05', sent: false }, { studentId: 'S06', sent: false },
        { studentId: 'S07', sent: false }, { studentId: 'S08', sent: false }, { studentId: 'S09', sent: false },
        { studentId: 'S10', sent: false }, { studentId: 'S11', sent: false },
      ] },
    ],
    credits: [],
    // Saldo awal 0 & biaya admin bank 0 (bisa diubah di Keuangan).
    finance: { openingCash: 0, openingBank: 0 },
    bankFee: { mode: 'rupiah', value: 0, effectiveFrom: null },
    bankFeeCharges: {},
    bankStatements: {},
    bankStatementArchives: {},
    counters: { student: 0, payment: 0, expense: 0, slip: 0, debt: 0, template: 0, slot: 0, group: 0, broadcast: 1, holiday: 25, teacher: 9, owner: 3 },
  };
}

function seed() {
  const teachers = [
    { id: 'T01', nig: 'SMC-G001', name: 'Danu', classes: ['Drum'], phone: '081200010001', status: 'aktif' },
    { id: 'T02', nig: 'SMC-G002', name: 'Alex', classes: ['Drum'], phone: '081200010002', status: 'aktif' },
    { id: 'T03', nig: 'SMC-G003', name: 'Halim', classes: ['Drum'], phone: '081200010003', status: 'aktif' },
    { id: 'T04', nig: 'SMC-G004', name: 'Apray', classes: ['Vokal'], phone: '081200010004', status: 'aktif' },
    { id: 'T05', nig: 'SMC-G005', name: 'Ari Nugroho', classes: ['Biola'], phone: '081200010005', status: 'aktif' },
    { id: 'T06', nig: 'SMC-G006', name: 'Ary Pran', classes: ['Gitar'], phone: '081200010006', status: 'aktif' },
    { id: 'T07', nig: 'SMC-G007', name: 'Fonso', classes: ['Piano'], phone: '081200010007', status: 'aktif' },
    { id: 'T08', nig: 'SMC-G008', name: 'Angga', classes: ['Piano'], phone: '081200010008', status: 'aktif' },
    { id: 'T09', nig: 'SMC-G009', name: 'Jojo', classes: ['Piano', 'Bass'], phone: '081200010009', status: 'aktif' },
  ];
  const students = [
    { id: 'S01', nim: 'SMC-0001', name: 'Alya Rahma', gender: 'Perempuan', phone: '081200020001', active: true, enrollments: [{ class: 'Piano', teacherId: 'T07', type: 'reguler', since: '2026-12' }] },
    { id: 'S02', nim: 'SMC-0002', name: 'Galih Pratama', gender: 'Laki-laki', phone: '081200020002', active: true, enrollments: [{ class: 'Gitar', teacherId: 'T06', type: 'reguler', since: '2026-12' }] },
    { id: 'S03', nim: 'SMC-0003', name: 'Citra Kirana', gender: 'Perempuan', phone: '081200020003', active: true, enrollments: [{ class: 'Biola', teacherId: 'T05', type: 'reguler', since: '2026-12' }] },
    { id: 'S04', nim: 'SMC-0004', name: 'Rendra Wijaya', gender: 'Laki-laki', phone: '081200020004', active: true, enrollments: [{ class: 'Drum', teacherId: 'T01', type: 'reguler', since: '2026-12' }] },
    { id: 'S05', nim: 'SMC-0005', name: 'Tiara Anggraini', gender: 'Perempuan', phone: '081200020005', active: true, enrollments: [{ class: 'Vokal', teacherId: 'T04', type: 'reguler', since: '2026-12' }] },
    { id: 'S06', nim: 'SMC-0006', name: 'Arka Nugraha', gender: 'Laki-laki', phone: '081200020006', active: true, enrollments: [{ class: 'Bass', teacherId: 'T09', type: 'reguler', since: '2026-12' }] },
    { id: 'S07', nim: 'SMC-0007', name: 'Kirana Putri', gender: 'Perempuan', phone: '081200020007', active: true, enrollments: [{ class: 'Piano', teacherId: 'T08', type: 'home_privat_dalam_kota', since: '2026-12' }] },
    { id: 'S08', nim: 'SMC-0008', name: 'Bagas Prasetyo', gender: 'Laki-laki', phone: '081200020008', active: true, enrollments: [{ class: 'Piano', teacherId: 'T08', type: 'home_privat_luar_kota', since: '2026-12' }] },
    { id: 'S09', nim: 'SMC-0009', name: 'Nadia Safitri', gender: 'Perempuan', phone: '081200020009', active: true, enrollments: [{ class: 'Piano', teacherId: 'T07', type: 'reguler', since: '2026-12' }, { class: 'Gitar', teacherId: 'T06', type: 'reguler', since: '2026-12' }] },
    { id: 'S10', nim: 'SMC-0010', name: 'Fajar Ramadhan', gender: 'Laki-laki', phone: '081200020010', active: true, enrollments: [{ class: 'Drum', teacherId: 'T02', type: 'reguler', since: '2026-12' }, { class: 'Vokal', teacherId: 'T04', type: 'reguler', since: '2026-12' }] },
    { id: 'S11', nim: 'SMC-0011', name: 'Sinta Maharani', gender: 'Perempuan', phone: '081200020011', active: true, enrollments: [{ class: 'Biola', teacherId: 'T05', type: 'reguler', since: '2026-12' }, { class: 'Piano', teacherId: 'T09', type: 'reguler', since: '2026-12' }] },
    { id: 'S12', nim: 'SMC-0012', name: 'Dimas Anggara', gender: 'Laki-laki', phone: '081200020012', active: false, enrollments: [{ class: 'Gitar', teacherId: 'T06', type: 'reguler', since: '2026-12' }] },
  ];
  return {
    settings: {
      schoolName: 'Synonym Music Course',
      address: 'Jl. Melati No. 12, Yogyakarta (alamat contoh)',
      email: 'demo@synonymmusic.example',
      whatsapp: '081200000000',
      logo: null,
      logoDokumen: null,
      tariffs: { regular: 275000, biola: 350000, hp_dalam: 350000, hp_luar: 500000 },
      teacherPercent: 50,
      ownerPercent: 90.09,
      discountPercent: 27.27272727,
      adminSalary: 2000000,
      biayaPendaftaran: 100000,
      rooms: ['Ruangan A', 'Ruangan B', 'Ruangan C', 'Ruangan D', 'Ruangan E', 'Ruangan F'],
    },
    // Daftar tarif (Butir 5): satu baris per Kelas + Jenis; teacherId null =
    // tarif umum kelas itu, terisi = tarif khusus guru itu di kombinasi tsb.
    // Seed disamakan dengan tarif lama supaya tagihan contoh tidak berubah:
    // Reguler 275.000 (Biola 350.000), HP dalam kota 350.000, HP luar 500.000.
    tariffList: [
      { id: 'TF01', class: 'Drum', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF02', class: 'Vokal', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF03', class: 'Biola', type: 'reguler', amount: 350000, teacherId: null },
      { id: 'TF04', class: 'Gitar', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF05', class: 'Piano', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF06', class: 'Bass', type: 'reguler', amount: 275000, teacherId: null },
      { id: 'TF07', class: 'Drum', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF08', class: 'Vokal', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF09', class: 'Biola', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF10', class: 'Gitar', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF11', class: 'Piano', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF12', class: 'Bass', type: 'home_privat_dalam_kota', amount: 350000, teacherId: null },
      { id: 'TF13', class: 'Drum', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF14', class: 'Vokal', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF15', class: 'Biola', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF16', class: 'Gitar', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF17', class: 'Piano', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
      { id: 'TF18', class: 'Bass', type: 'home_privat_luar_kota', amount: 500000, teacherId: null },
    ],
    classRules: [
      { id: 'CR1', class: 'Biola', teacherId: 'T05', mode: 'percent', value: 75 },
      // Guru-owner (aturan Rupiah Rp250.000/murid, seperti aturan owner di aplikasi asli).
      { id: 'CR2', class: 'Piano', teacherId: 'T07', mode: 'rupiah', value: 250000 },
      { id: 'CR3', class: 'Gitar', teacherId: 'T06', mode: 'rupiah', value: 250000 },
      { id: 'CR4', class: 'Vokal', teacherId: 'T04', mode: 'rupiah', value: 250000 },
      // Aturan eksplisit 50% (angkanya sama dengan persen umum; dibuat Oim di aplikasi asli).
      { id: 'CR5', class: 'Drum', teacherId: 'T01', mode: 'percent', value: 50 },
      { id: 'CR6', class: 'Drum', teacherId: 'T02', mode: 'percent', value: 50 },
      { id: 'CR7', class: 'Drum', teacherId: 'T03', mode: 'percent', value: 50 },
      { id: 'CR8', class: 'Piano', teacherId: 'T08', mode: 'percent', value: 50 },
      { id: 'CR9', class: 'Piano', teacherId: 'T09', mode: 'percent', value: 50 },
      { id: 'CR10', class: 'Bass', teacherId: 'T09', mode: 'percent', value: 50 },
    ],
    // Owner (nama asli SMC, atas perintah Oim): Fonso, Apray, Ary Pran.
    owners: [
      { id: 'OW1', teacherId: 'T07' },
      { id: 'OW2', teacherId: 'T04' },
      { id: 'OW3', teacherId: 'T06' },
    ],
    hpRules: [
      { id: 'HR1', class: 'Piano', teacherId: 'T08', location: 'dalam', teacherAmount: 175000, tariff: 350000 },
      { id: 'HR2', class: 'Piano', teacherId: 'T08', location: 'luar', teacherAmount: 300000, tariff: 500000 },
      { id: 'HR3', class: 'Piano', teacherId: 'T07', location: 'dalam', teacherAmount: 325000, tariff: 350000 },
    ],
    users: [{
      username: 'Admin', name: 'Admin Demo',
      passwordHash: hashSecret('demo123'),
      securityQuestion: 'Apa warna favorit admin demo?',
      securityAnswerHash: hashSecret('biru'),
    }],
    teachers,
    students,
    payments: [
      { id: 'P01', receipt: 'SMC-BYR-0001', studentId: 'S01', class: 'Piano', teacherId: 'T07', amount: 275000, method: 'tunai', date: '2026-12-03', period: '2026-12', note: '' },
      { id: 'P02', receipt: 'SMC-BYR-0002', studentId: 'S02', class: 'Gitar', teacherId: 'T06', amount: 275000, method: 'transfer', date: '2026-12-04', period: '2026-12', note: '' },
      { id: 'P03', receipt: 'SMC-BYR-0003', studentId: 'S03', class: 'Biola', teacherId: 'T05', amount: 350000, method: 'tunai', date: '2026-12-05', period: '2026-12', note: '' },
      { id: 'P04', receipt: 'SMC-BYR-0004', studentId: 'S05', class: 'Vokal', teacherId: 'T04', amount: 275000, method: 'tunai', date: '2026-12-06', period: '2026-12', note: '' },
      { id: 'P05', receipt: 'SMC-BYR-0005', studentId: 'S07', class: 'Piano', teacherId: 'T08', amount: 350000, method: 'transfer', date: '2026-12-07', period: '2026-12', note: 'Home Privat dalam kota' },
      { id: 'P06', receipt: 'SMC-BYR-0006', studentId: 'S09', class: 'Piano', teacherId: 'T07', amount: 275000, method: 'tunai', date: '2026-12-08', period: '2026-12', note: '' },
      { id: 'P07', receipt: 'SMC-BYR-0007', studentId: 'S10', class: 'Drum', teacherId: 'T02', amount: 275000, method: 'tunai', date: '2026-12-08', period: '2026-12', note: '' },
      { id: 'P08', receipt: 'SMC-BYR-0008', studentId: 'S11', class: 'Biola', teacherId: 'T05', amount: 350000, method: 'transfer', date: '2026-12-09', period: '2026-12', note: '' },
      // Bayar lewat guru: uang dipegang guru (tidak masuk kas). Bagian guru
      // Rp137.500 tercatat sudah diterima, bagian SMC Rp137.500 jadi potongan gaji.
      { id: 'P09', receipt: 'SMC-BYR-0009', studentId: 'S04', class: 'Drum', teacherId: 'T01', amount: 275000, method: 'tunai', date: '2026-12-08', period: '2026-12', note: 'Dibayar lewat guru', viaTeacherId: 'T01', viaDestination: 'guru', viaTeacherShare: 137500, viaSchoolShare: 137500 },
      { id: 'P10', receipt: 'SMC-BYR-0010', studentId: 'S06', class: 'Bass', teacherId: 'T09', amount: 275000, method: 'transfer', date: '2026-12-09', period: '2026-12', note: '' },
    ],
    expenses: [
      { id: 'E01', category: 'Peralatan', description: 'Beli kabel audio (contoh)', amount: 150000, method: 'tunai', date: '2026-12-02' },
      { id: 'E02', category: 'Operasional', description: 'Beli spidol & kertas (contoh)', amount: 75000, method: 'tunai', date: '2026-12-07' },
    ],
    // Acara/konser (Menu Konser): wadah pengeluaran per acara. Seed kosong.
    events: [],
    transfers: [],
    // day: 0=Minggu..6=Sabtu ; time: "HH:MM" ; sessions: jumlah sesi 45 menit
    templates: [
      { id: 'TPL1', day: 1, studentId: 'S01', class: 'Piano', teacherId: 'T07', time: '15:00', sessions: 1, room: 'Ruangan A' },
      { id: 'TPL2', day: 2, studentId: 'S02', class: 'Gitar', teacherId: 'T06', time: '16:00', sessions: 1, room: 'Ruangan B' },
      { id: 'TPL3', day: 3, studentId: 'S03', class: 'Biola', teacherId: 'T05', time: '14:00', sessions: 1, room: 'Ruangan A' },
      { id: 'TPL4', day: 4, studentId: 'S04', class: 'Drum', teacherId: 'T01', time: '15:00', sessions: 1, room: 'Ruangan C' },
      { id: 'TPL5', day: 5, studentId: 'S05', class: 'Vokal', teacherId: 'T04', time: '16:00', sessions: 1, room: 'Ruangan A' },
      { id: 'TPL6', day: 6, studentId: 'S06', class: 'Bass', teacherId: 'T09', time: '10:00', sessions: 1, room: 'Ruangan B' },
      { id: 'TPL7', day: 2, studentId: 'S09', class: 'Gitar', teacherId: 'T06', time: '17:00', sessions: 1, room: 'Ruangan A' },
      { id: 'TPL8', day: 3, studentId: 'S10', class: 'Vokal', teacherId: 'T04', time: '16:00', sessions: 1, room: 'Ruangan C' },
      { id: 'TPL9', day: 4, studentId: 'S11', class: 'Piano', teacherId: 'T09', time: '16:00', sessions: 1, room: 'Ruangan A' },
      { id: 'TPL10', day: 1, studentId: 'S07', class: 'Piano', teacherId: 'T08', time: '17:00', sessions: 1, room: 'Ruangan B' },
    ],
    manualSlots: [
      { id: 'M1', date: '2026-12-09', studentId: 'S09', class: 'Gitar', teacherId: 'T06', time: '18:00', sessions: 1, room: 'Ruangan A' },
    ],
    // Jadwal template yang dipindah/dihapus untuk tanggal tertentu
    // ({key: 'tpl-TPL1-2026-12-16', action: 'moved'|'deleted'}).
    slotOverrides: [],
    attendance: [
      { date: '2026-12-07', slotKey: 'tpl-TPL1-2026-12-07', studentId: 'S01', status: 'Hadir' },
      { date: '2026-12-07', slotKey: 'tpl-TPL10-2026-12-07', studentId: 'S07', status: 'Hadir' },
      { date: '2026-12-08', slotKey: 'tpl-TPL2-2026-12-08', studentId: 'S02', status: 'Hadir' },
    ],
    // Slip gaji contoh: Alex lunas penuh, Apray dibayar sebagian.
    slips: [
      { id: 'SL01', slipNo: 'SMC-GJI-0001', period: '2026-12', recipientKind: 'guru', teacherId: 'T02', recipientName: 'Alex', amount: 137500, method: 'tunai', payDate: '2026-12-08' },
      { id: 'SL02', slipNo: 'SMC-GJI-0002', period: '2026-12', recipientKind: 'guru', teacherId: 'T04', recipientName: 'Apray', amount: 250000, method: 'transfer', payDate: '2026-12-09' },
    ],
    debts: [],
    sessions: [],
    resetStates: {},
    holidays: [
      { id: 'H01', date: '2026-12-24', name: 'Cuti Bersama Hari Raya Natal', source: 'auto', smcLibur: false },
      { id: 'H02', date: '2026-12-25', name: 'Hari Raya Natal', source: 'auto', smcLibur: true },
      { id: 'H03', date: '2026-01-01', name: 'Tahun Baru 2026 Masehi', source: 'auto' },
      { id: 'H04', date: '2026-01-16', name: 'Isra Mikraj Nabi Muhammad S.A.W.', source: 'auto' },
      { id: 'H05', date: '2026-02-16', name: 'Tahun Baru Imlek 2577 Kongzili', source: 'auto' },
      { id: 'H06', date: '2026-02-17', name: 'Tahun Baru Imlek 2577 Kongzili', source: 'auto' },
      { id: 'H07', date: '2026-03-18', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', source: 'auto' },
      { id: 'H08', date: '2026-03-19', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', source: 'auto' },
      { id: 'H09', date: '2026-03-20', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H10', date: '2026-03-21', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H11', date: '2026-03-22', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H12', date: '2026-03-23', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H13', date: '2026-03-24', name: 'Idul Fitri 1447 Hijriah', source: 'auto' },
      { id: 'H14', date: '2026-04-03', name: 'Wafat Yesus Kristus', source: 'auto' },
      { id: 'H15', date: '2026-04-05', name: 'Kebangkitan Yesus Kristus (Paskah)', source: 'auto' },
      { id: 'H16', date: '2026-05-01', name: 'Hari Buruh Internasional', source: 'auto' },
      { id: 'H17', date: '2026-05-14', name: 'Kenaikan Yesus Kristus', source: 'auto' },
      { id: 'H18', date: '2026-05-15', name: 'Kenaikan Yesus Kristus', source: 'auto' },
      { id: 'H19', date: '2026-05-27', name: 'Idul Adha 1447 Hijriah', source: 'auto' },
      { id: 'H20', date: '2026-05-28', name: 'Idul Adha 1447 Hijriah', source: 'auto' },
      { id: 'H21', date: '2026-05-31', name: 'Hari Raya Waisak 2570 BE', source: 'auto' },
      { id: 'H22', date: '2026-06-01', name: 'Hari Lahir Pancasila', source: 'auto' },
      { id: 'H23', date: '2026-06-16', name: '1 Muharam Tahun Baru Islam 1448 Hijriah', source: 'auto' },
      { id: 'H24', date: '2026-08-17', name: 'Proklamasi Kemerdekaan', source: 'auto' },
      { id: 'H25', date: '2026-08-25', name: 'Maulid Nabi Muhammad S.A.W.', source: 'auto' },
    ],
    broadcasts: [
      { id: 'BC1', code: 'SMC-BC-0001', title: 'Pengingat Pembayaran', message: 'Halo, ini pengingat pembayaran les bulan Desember 2026. Mohon segera dibayarkan. Terima kasih — Synonym Music Course.', createdAt: '2026-12-07', recipients: [
        { studentId: 'S01', sent: true }, { studentId: 'S02', sent: true }, { studentId: 'S03', sent: false },
        { studentId: 'S04', sent: false }, { studentId: 'S05', sent: false }, { studentId: 'S06', sent: false },
        { studentId: 'S07', sent: false }, { studentId: 'S08', sent: false }, { studentId: 'S09', sent: false },
        { studentId: 'S10', sent: false }, { studentId: 'S11', sent: false },
      ] },
    ],
    credits: [],
    // Saldo awal & biaya admin bank contoh (bisa diubah di Keuangan).
    finance: { openingCash: 1000000, openingBank: 500000 },
    bankFee: { mode: 'rupiah', value: 10000, effectiveFrom: '2026-12' },
    bankFeeCharges: {},
    bankStatements: {},
    bankStatementArchives: {},
    counters: { student: 12, payment: 10, expense: 2, slip: 2, debt: 0, template: 10, slot: 1, group: 0, broadcast: 1, holiday: 25, teacher: 9, owner: 3 },
  };
}
// ---------- store ----------
function loadDb() {
  try {
    const d = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    // Migrasi data lama: lengkapi koleksi baru bila belum ada.
    d.sessions = d.sessions || [];
    d.slotOverrides = d.slotOverrides || [];
    d.holidays = d.holidays || [
      { id: 'H01', date: '2026-12-24', name: 'Cuti Bersama Hari Raya Natal', source: 'auto', smcLibur: false },
      { id: 'H02', date: '2026-12-25', name: 'Hari Raya Natal', source: 'auto', smcLibur: true },
    ];
    // Libur SMC (keputusan Oim 2026-12-24): tiap tanggal merah punya status
    // smcLibur — true = SMC libur hari itu, false = tanggal merah saja, SMC
    // tetap masuk (hari biasa). Data lama tanpa field ini dianggap aktif
    // (warisan aturan lama semua tanggal merah libur) sampai admin
    // menonaktifkannya sendiri di Jadwal > Tanggal Merah. Satu pengecualian
    // keputusan Oim 2026-12-24: cuti bersama 24 Des 2026 bukan libur SMC
    // (yang libur hanya 25 Des), jadi data lama tanggal itu langsung
    // nonaktif; sesudahnya statusnya eksplisit dan bebas diubah admin.
    for (const h of d.holidays) if (h.smcLibur === undefined) h.smcLibur = h.date !== '2026-12-24';
    d.broadcasts = d.broadcasts || [];
    d.events = d.events || [];
    d.debts = d.debts || [];
    d.credits = d.credits || [];
    d.classRules = d.classRules || [];
    d.hpRules = d.hpRules || [];
    // Aturan lama tanpa id: beri id supaya bisa diubah/dihapus.
    d.classRules.forEach((r, i) => { if (!r.id) r.id = 'CR' + (i + 1); });
    d.hpRules.forEach((r, i) => { if (!r.id) r.id = 'HR' + (i + 1); });
    // Daftar tarif (Butir 5): data lama tanpa tariffList dibangun dari tarif
    // lama (settings.tariffs) supaya angkanya sama; data yang tariffList-nya
    // sudah ada (termasuk yang sengaja dikosongkan admin) dibiarkan apa adanya
    // — fallback tarif bawaan tetap berlaku bila tidak ada baris yang cocok.
    if (!Array.isArray(d.tariffList)) d.tariffList = buildTariffListFromLegacy(d.settings && d.settings.tariffs);
    d.tariffList.forEach((r, i) => {
      if (!r.id) r.id = 'TF' + (i + 1);
      if (!r.teacherId) r.teacherId = null;
      r.amount = Number(r.amount) || 0;
    });
    if (!d.settings.tariffs) d.settings.tariffs = { regular: 275000, biola: 350000, hp_dalam: 350000, hp_luar: 500000 };
    d.finance = d.finance || { openingCash: 0, openingBank: 0 };
    d.bankFee = d.bankFee || { mode: 'rupiah', value: 0, effectiveFrom: null };
    d.bankFeeCharges = d.bankFeeCharges || {};
    d.bankStatements = d.bankStatements || {};
    d.bankStatementArchives = d.bankStatementArchives || {};
    // Migrasi biaya admin/bunga per transaksi lama -> Biaya Transfer
    // (satu mekanisme dengan Mutasi Bank, tidak dobel).
    for (const e of (d.expenses || [])) {
      if (e.feeFor) {
        e.category = 'Biaya Transfer';
        if (!e.feeRecipient) e.feeRecipient = String(e.description || '').replace(/^Biaya admin \/ bunga — (gaji )?/, '') || 'penerima transfer';
        e.description = 'Biaya transfer ke ' + e.feeRecipient + ' (otomatis dari ' + (e.feeFor.kind === 'slip' ? 'penggajian' : 'pengeluaran') + ')';
      }
    }
    // Owner + persen owner + diskon (baru): lengkapi bila data lama belum punya.
    d.owners = d.owners || [];
    d.settings = d.settings || {};
    if (d.settings.ownerPercent == null) d.settings.ownerPercent = 90.09;
    // Logo Dokumen (baru): data lama belum punya -> null (logo ungu bawaan).
    if (d.settings.logoDokumen === undefined) d.settings.logoDokumen = null;
    if (d.settings.discountPercent == null) d.settings.discountPercent = 27.27272727;
    // Pendaftaran lama tanpa bulan daftar: pakai periode pembayaran pertama
    // murid+kelas itu, atau bulan berjalan bila belum pernah bayar.
    for (const s of (d.students || [])) {
      for (const e of (s.enrollments || [])) {
        if (!e.since) {
          const pers = (d.payments || []).filter(x => x.studentId === s.id && x.class === e.class).map(x => x.period).filter(Boolean).sort();
          e.since = pers.length ? pers[0] : MONTH_NOW();
        }
      }
    }
    d.counters = { student: 12, payment: 10, expense: 2, slip: 2, debt: 0, template: 10, slot: 1, group: 0, broadcast: 1, holiday: 25, teacher: 9, owner: 3, ...(d.counters || {}) };
    return d;
  } catch {
    const db = seed();
    saveDb(db);
    return db;
  }
}
function saveDb(db) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
// Bila DATA_DIR menunjuk ke tempat lain dan db.json di sana belum ada, salin
// seed dari repo ke sana SEBELUM loadDb() — supaya Volume yang masih kosong
// langsung berisi data contoh, bukan mulai dari nol. Bila penyalinan gagal,
// abaikan saja: loadDb() tetap memakai fallback seed() seperti biasa.
if (DATA_DIR !== path.join(DIR, 'data') && !fs.existsSync(DATA_FILE)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.copyFileSync(path.join(DIR, 'data', 'db.json'), DATA_FILE);
  } catch { /* abaikan: loadDb() akan memakai seed() */ }
}
let db = loadDb();

// ---------- libur SMC ----------
// Tidak semua tanggal merah otomatis libur SMC: admin menentukan status
// tiap tanggal (smcLibur). Tanggal lama tanpa field dianggap aktif.
const isSmcLibur = h => !!h && h.smcLibur !== false;
const holidayOn = date => (db.holidays || []).find(h => h.date === date) || null;
const smcLiburOn = date => { const h = holidayOn(date); return isSmcLibur(h) ? h : null; };
const pubHoliday = h => h ? { ...h, smcLibur: isSmcLibur(h) } : null;

// ---------- helpers ----------
function send(res, code, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', ...(extraHeaders || {}) });
  res.end(body);
}
function parseBody(req) {
  return new Promise(resolve => {
    let data = '';
    // Batas 16 MB: cukup untuk PDF mutasi maks 10 MB yang dikirim base64.
    req.on('data', c => { data += c; if (data.length > 16e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
  });
}
function getSession(req) {
  const m = (req.headers.cookie || '').match(/smc_demo_session=([a-f0-9]+)/);
  if (!m) return null;
  const s = db.sessions.find(x => x.token === m[1] && x.expires > Date.now());
  return s || null;
}
function requireAuth(req, res) {
  const s = getSession(req);
  if (!s) { send(res, 401, { ok: false, error: 'Belum masuk. Silakan login dulu.' }); return null; }
  return s;
}
// ---------- daftar tarif baru (Butir 5) ----------
// Tarif bawaan lama — dipakai hanya bila tidak ada baris daftar yang cocok.
const LEGACY_TARIFFS = { regular: 275000, biola: 350000, hp_dalam: 350000, hp_luar: 500000 };
function legacyTariffFor(cls, type) {
  const t = { ...LEGACY_TARIFFS, ...((db.settings && db.settings.tariffs) || {}) };
  if (cls === 'Biola' && type === 'reguler') return Number(t.biola) || LEGACY_TARIFFS.biola;
  if (type === 'home_privat_dalam_kota') return Number(t.hp_dalam) || LEGACY_TARIFFS.hp_dalam;
  if (type === 'home_privat_luar_kota') return Number(t.hp_luar) || LEGACY_TARIFFS.hp_luar;
  return Number(t.regular) || LEGACY_TARIFFS.regular;
}
// Bangun daftar tarif awal dari tarif lama (dipakai seed data lama / migrasi).
function buildTariffListFromLegacy(old) {
  const t = { ...LEGACY_TARIFFS, ...(old || {}) };
  const rows = [];
  let n = 0;
  for (const type of ['reguler', 'home_privat_dalam_kota', 'home_privat_luar_kota']) {
    for (const cls of CLASSES) {
      n++;
      const amount = type === 'reguler' ? (cls === 'Biola' ? t.biola : t.regular) : (type === 'home_privat_dalam_kota' ? t.hp_dalam : t.hp_luar);
      rows.push({ id: 'TF' + String(n).padStart(2, '0'), class: cls, type, amount: Number(amount) || 0, teacherId: null });
    }
  }
  return rows;
}
// Urutan pencarian tarif: (1) baris Kelas+Jenis+Guru, (2) baris Kelas+Jenis
// tanpa guru, (3) tarif bawaan lama.
function lookupTariff(cls, type, teacherId) {
  const list = db.tariffList || [];
  if (teacherId) {
    const specific = list.find(x => x.class === cls && x.type === type && x.teacherId === teacherId);
    if (specific) return Number(specific.amount) || 0;
  }
  const general = list.find(x => x.class === cls && x.type === type && !x.teacherId);
  if (general) return Number(general.amount) || 0;
  return legacyTariffFor(cls, type);
}
// Frekuensi les per pendaftaran kelas: 1 = seminggu 1 kali (bawaan, data
// lama tanpa field freq), 2 = seminggu 2 kali. Frekuensi 2 berarti tagihan
// bulanan tarif kategori x2 dan kuota pertemuan 8/bulan (bukan 4).
function freqOf(enr) {
  return enr && Number(enr.freq) === 2 ? 2 : 1;
}
// Batas template mingguan per murid+kelas = frekuensinya (seminggu 2 kali
// boleh 2 template, mis. Senin + Rabu). Mengembalikan pesan kesalahan bila
// template baru akan melebihi frekuensi, atau null bila masih boleh.
// extraCount = baris sekelas yang sudah lolos validasi dalam batch yang sama;
// excludeId = template yang sedang diubah (tidak dihitung).
function templateFreqError(st, enr, extraCount, excludeId) {
  const freq = freqOf(enr);
  // Hanya template yang rentang bulannya tumpang tindih dengan segmen ini
  // yang dihitung (template kelas lama yang sudah berhenti tidak menghalangi
  // template kelas baru, dan sebaliknya).
  const overlapsSeg = t => (!enr.until || !t.fromMonth || t.fromMonth <= enr.until) && (!enr.since || !t.untilMonth || enr.since <= t.untilMonth);
  const count = db.templates.filter(t => t.studentId === st.id && t.class === enr.class && t.id !== excludeId && overlapsSeg(t)).length + (extraCount || 0);
  if (count < freq) return null;
  return `${st.name} frekuensinya seminggu ${freq} kali untuk kelas ${enr.class} dan sudah punya ${count} template mingguan. Hapus salah satu template dulu, atau ubah frekuensinya di data murid.`;
}
function tariffFor(enr) {
  return lookupTariff(enr.class, enr.type, enr.teacherId) * freqOf(enr);
}
// Tampilan baris tarif untuk API (nama guru + penanda bila gurunya sudah
// dihapus / tidak lagi mengajar kelas itu — barisnya tetap tampil, tidak crash).
function tariffListView() {
  return (db.tariffList || []).map(r => {
    const t = db.teachers.find(x => x.id === r.teacherId);
    return {
      ...r,
      teacherName: r.teacherId ? (t ? t.name : '(guru dihapus)') : '',
      teacherNig: r.teacherId ? (t ? t.nig : '') : '',
      teacherMissing: !!r.teacherId && !t,
      teacherStale: !!r.teacherId && !!t && !t.classes.includes(r.class),
    };
  });
}
// Validasi isian satu baris tarif (dipakai tambah & ubah).
function validateTariffInput(body, existingId) {
  const cls = body.class;
  if (!CLASSES.includes(cls)) return { error: 'Kelas tidak dikenal.' };
  const type = body.type;
  if (!['reguler', 'home_privat_dalam_kota', 'home_privat_luar_kota'].includes(type)) return { error: 'Jenis tarif tidak dikenal.' };
  const amount = Number(body.amount);
  if (isNaN(amount) || amount <= 0) return { error: 'Tarif harus lebih dari 0.' };
  const teacherId = body.teacherId ? String(body.teacherId) : null;
  let teacher = null;
  if (teacherId) {
    teacher = db.teachers.find(x => x.id === teacherId);
    if (!teacher) return { error: 'Guru tidak ditemukan.' };
    if (!teacher.classes.includes(cls)) return { error: `Guru ${teacher.name} tidak mengajar kelas ${cls}.` };
  }
  const dup = (db.tariffList || []).find(x => x.class === cls && x.type === type && (x.teacherId || null) === teacherId && x.id !== existingId);
  if (dup) return { error: `Tarif ${cls} (${type === 'reguler' ? 'Reguler' : type === 'home_privat_dalam_kota' ? 'Home Privat Dalam Kota' : 'Home Privat Luar Kota'})${teacher ? ` untuk ${teacher.name}` : ''} sudah ada.` };
  return { cls, type, amount: Math.round(amount), teacherId, teacher };
}
function isOwner(teacherId) {
  return (db.owners || []).some(o => o.teacherId === teacherId);
}
// Tampilan guru untuk API (selalu sertakan status owner).
function teacherView(t) {
  return { ...t, isOwner: isOwner(t.id) };
}
function ownersView() {
  return (db.owners || []).map(o => {
    const t = db.teachers.find(x => x.id === o.teacherId) || {};
    return { id: o.id, teacherId: o.teacherId, teacherName: t.name || '(guru dihapus)', nig: t.nig || '', classes: t.classes || [] };
  });
}
// Urutan aturan (seperti aplikasi asli): Home Privat memakai aturan HP dulu;
// Reguler memakai aturan kelas dulu; bila tidak ada aturan, guru-owner memakai
// persen owner, guru biasa memakai persen umum.
function teacherShare(enr) {
  const tariff = tariffFor(enr);
  const freq = freqOf(enr);
  const freqNote = freq === 2 ? ' · 2x seminggu' : '';
  const isHp = enr.type === 'home_privat_dalam_kota' || enr.type === 'home_privat_luar_kota';
  if (isHp) {
    const loc = enr.type === 'home_privat_dalam_kota' ? 'dalam' : 'luar';
    const hr = db.hpRules.find(r => r.class === enr.class && r.teacherId === enr.teacherId && r.location === loc);
    // Aturan Home Privat nominalnya per paket 4 pertemuan; frekuensi 2
    // (8 pertemuan) bagian gurunya ikut dobel.
    if (hr) return { amount: hr.teacherAmount * freq, note: `Home Privat ${loc} kota (aturan)${freqNote}` };
  } else {
    const rule = db.classRules.find(r => r.class === enr.class && r.teacherId === enr.teacherId);
    if (rule) {
      if (rule.mode === 'percent') return { amount: Math.round(tariff * rule.value / 100), note: `${rule.value}% (aturan kelas)${freqNote}` };
      // Aturan nominal tetap per paket 4 pertemuan; frekuensi 2 ikut dobel.
      return { amount: rule.value * freq, note: `Rp${(rule.value * freq).toLocaleString('id-ID')} (aturan kelas)${freqNote}` };
    }
  }
  if (isOwner(enr.teacherId)) {
    const pct = Number(db.settings.ownerPercent) || 0;
    return { amount: Math.round(tariff * pct / 100), note: `${pct}% (owner)${freqNote}` };
  }
  return { amount: Math.round(tariff * db.settings.teacherPercent / 100), note: `${db.settings.teacherPercent}% (umum)${freqNote}` };
}
// Tarif setelah diskon (persen diskon dari Pengaturan).
function discountedTariffFor(enr) {
  const tariff = tariffFor(enr);
  const disc = Number(db.settings.discountPercent) || 0;
  return Math.max(0, Math.round(tariff * (1 - disc / 100)));
}
function billsForMonth(month) {
  const bills = [];
  for (const st of db.students.filter(s => s.active)) {
    for (const enr of st.enrollments) {
      // Murid hanya ditagih pada bulan segmen kelas itu berlaku: sejak
      // since sampai until (kelas lama berhenti tertagih setelah pindah).
      if (!enrInMonth(enr, month)) continue;
      const tariff = tariffFor(enr);
      const share = teacherShare(enr);
      bills.push({ studentId: st.id, studentName: st.name, nim: st.nim, phone: st.phone, class: enr.class, teacherId: enr.teacherId, type: enr.type, freq: freqOf(enr), hp: enr.type.startsWith('home_privat'), tariff, teacherAmount: share.amount, schoolAmount: tariff - share.amount, shareNote: share.note, month });
    }
  }
  return bills;
}
// Kredit (kelebihan bayar) yang masih tersedia untuk murid+kelas sebelum periode tertentu.
function creditAvailable(studentId, cls, beforePeriod) {
  const list = db.credits.filter(c => c.studentId === studentId && c.class === cls && !c.used && (!beforePeriod || c.fromPeriod < beforePeriod));
  return { total: list.reduce((a, c) => a + c.amount, 0), list };
}
// ---------- buku besar tagihan (tunggakan menumpuk) ----------
// Tagihan satu murid+kelas per bulan sejak terdaftar sampai upToMonth.
// Kredit (kelebihan bayar) menutup tagihan bulan berikutnya secara otomatis,
// sama seperti yang dilakukan makePayment saat pembayaran dicatat: kredit
// yang sudah dipakai lewat pembayaran bulan itu (usedFor) dihitung, ditambah
// kredit yang masih tersedia dari bulan-bulan sebelumnya.
function ledgerFor(studentId, cls, upToMonth) {
  const empty = { months: [], arrears: 0, arrearsMonths: 0, firstArrearsMonth: null, totalRemaining: 0, availableCredit: 0, monthsWithDebt: 0, firstDebtMonth: null };
  const st = db.students.find(s => s.id === studentId);
  if (!st) return empty;
  const segs = segmentsOf(st, cls);
  if (!segs.length) return empty;
  // Bulan tagihan = bulan-bulan yang dicakup segmen kelas ini sampai
  // upToMonth. Kelas lama yang sudah ditutup (until) tidak menambah
  // tagihan bulan berikutnya, tapi tunggakannya tetap terbaca di sini.
  const months = [];
  const firstSince = segs[0].since || upToMonth;
  for (const m of monthRange(firstSince, upToMonth)) {
    const seg = segs.find(e => enrInMonth(e, m));
    if (!seg) continue; // jeda antar segmen kelas yang sama: tidak tertagih
    months.push({ month: m, tariff: tariffFor(seg), paid: 0, creditApplied: 0, remaining: tariffFor(seg) });
  }
  // Pembayaran dialokasikan FIFO ke bulan tagihan tertua yang belum
  // tertutup (sama seperti alokasi penggajian cash-basis), hanya
  // pembayaran berperiode <= upToMonth yang dihitung. Jadi pelunasan
  // tunggakan kelas lama di bulan berikutnya benar-benar menutup bulan
  // tunggakannya, dan kelebihan bayar menutup bulan tagihan berikutnya.
  // Record db.credits tidak dihitung terpisah di sini (kelebihan yang sama
  // sudah terwakili alokasi pembayaran ini) supaya tidak dobel.
  const pays = db.payments
    .filter(x => x.studentId === studentId && x.class === cls && x.kind !== 'pendaftaran' && (x.period || '') <= upToMonth)
    .sort((a, b) => String(a.date || a.period).localeCompare(String(b.date || b.period)) || String(a.receipt || a.id).localeCompare(String(b.receipt || b.id)));
  let excess = 0;
  for (const pay of pays) {
    let left = Number(pay.amount) || 0;
    for (const row of months) {
      if (left <= 0) break;
      if (row.remaining <= 0) continue;
      const take = Math.min(left, row.remaining);
      // Alokasi yang menutup bulan tagihan SETELAH bulan pembayaran adalah
      // kelebihan bayar yang dipakai (kredit), dicatat terpisah dari
      // pembayaran langsung bulan itu.
      if (row.month > (pay.period || '')) row.creditApplied += take;
      else row.paid += take;
      row.remaining -= take;
      left -= take;
    }
    excess += left;
  }
  const pastDue = months.filter(x => x.month < upToMonth && x.remaining > 0);
  const withRemaining = months.filter(x => x.remaining > 0);
  return {
    months,
    arrears: pastDue.reduce((a, x) => a + x.remaining, 0),
    arrearsMonths: pastDue.length,
    firstArrearsMonth: pastDue.length ? pastDue[0].month : null,
    totalRemaining: months.reduce((a, x) => a + x.remaining, 0),
    availableCredit: excess,
    monthsWithDebt: withRemaining.length,
    firstDebtMonth: withRemaining.length ? withRemaining[0].month : null,
  };
}
// ---------- kuota pertemuan ----------
// Cari jadwal dari slotKey 'tpl-<id>-<date>' / 'man-<id>'.
function slotByKey(key) {
  if (!key) return null;
  if (key.startsWith('tpl-')) {
    const m = key.match(/^tpl-([A-Za-z0-9]+)-(\d{4}-\d{2}-\d{2})$/);
    if (!m) return null;
    const t = db.templates.find(x => x.id === m[1]);
    if (!t) return null;
    return { ...t, date: m[2], kind: 'template', replacement: false };
  }
  if (key.startsWith('man-')) {
    const s = db.manualSlots.find(x => x.id === key.slice(4));
    if (!s) return null;
    return { ...s, kind: 'manual', replacement: !!s.replacementFor && s.reason !== 'libur' };
  }
  return null;
}
// Kuota pertemuan satu murid+kelas sampai akhir bulan upToMonth.
// Kuota 4 pertemuan/bulan sejak terdaftar (8 untuk seminggu 2 kali), sisa
// yang belum terpakai terbawa (terakumulasi).
// Hadir/Alpa/Libur menghabiskan pertemuan (berbobot jumlah sesi): jadwal
// yang jatuh pada libur SMC kepakai/hangus dari jatah bulan itu, tidak
// terbawa ke bulan berikutnya dan TIDAK menimbulkan kewajiban pertemuan
// pengganti (aturan lama 2 tanggal merah hari sama = 1 pengganti dihapus
// atas keputusan Oim 2026-12-24). Izin/Sakit tidak menghabiskan kuota,
// tapi menimbulkan kewajiban pertemuan pengganti.
// Pertemuan pengganti Izin/Sakit/guru berhalangan (slot replacementFor)
// tidak menghabiskan kuota. Jadwal yang dipindah DARI hari libur SMC bukan
// pengganti gratis: pertemuan asal tetap tercatat Libur (hangus di bulan
// asal) dan pertemuan pindahannya menghabiskan kuota bulan tanggal
// pindahan itu (mis. pindah Des -> Jan: Des tetap 3 les + 1 libur hangus,
// Jan tetap 4 les termasuk pindahan, bukan 5).
function meetingsFor(studentId, cls, upToMonth) {
  const st = db.students.find(s => s.id === studentId);
  if (!st) return null;
  const segs = segmentsOf(st, cls);
  if (!segs.length) return null;
  const enr = enrForMonth(st, cls, upToMonth);
  const since = segs[0].since || upToMonth;
  // Kuota hanya bertambah pada bulan segmen kelas ini berlaku (kelas lama
  // berhenti menambah kuota setelah pindah); 4 pertemuan/bulan untuk
  // seminggu 1 kali, 8/bulan untuk 2 kali, mengikuti frekuensi segmennya.
  let quota = 0;
  for (const m of monthRange(since, upToMonth)) {
    const seg = segs.find(e => enrInMonth(e, m));
    if (seg) quota += 4 * freqOf(seg);
  }
  const segInMonth = m => segs.some(e => enrInMonth(e, m));
  let used = 0, izin = 0, sakit = 0, libur = 0;
  for (const a of db.attendance.filter(x => x.studentId === studentId)) {
    // Absensi manual (tanpa jadwal): kelas tercatat di record, bobot 1 pertemuan.
    if (!a.slotKey) {
      if (a.class !== cls) continue;
      if (a.date.slice(0, 7) > upToMonth || !segInMonth(a.date.slice(0, 7))) continue;
      if (a.status === 'Hadir' || a.status === 'Alpa') used += 1;
      else if (a.status === 'Izin') izin += 1;
      else if (a.status === 'Sakit') sakit += 1;
      else if (a.status === 'Libur') { libur += 1; used += 1; } // libur SMC kepakai kuota
      continue;
    }
    const slot = slotByKey(a.slotKey);
    if (!slot || slot.class !== cls) continue;
    if (slot.date.slice(0, 7) > upToMonth || !segInMonth(slot.date.slice(0, 7))) continue;
    if (slot.replacement) continue; // pertemuan pengganti tidak menghabiskan kuota
    const sessions = Number(slot.sessions) || 1;
    if (a.status === 'Hadir' || a.status === 'Alpa') used += sessions;
    else if (a.status === 'Izin') izin += 1;
    else if (a.status === 'Sakit') sakit += 1;
    else if (a.status === 'Libur') { libur += sessions; used += sessions; } // libur SMC kepakai kuota berbobot sesi
  }
  // Libur SMC tidak menimbulkan kewajiban pengganti; pengganti wajib hanya
  // dari Izin/Sakit. Pindahan dari hari libur (movedFromLibur / reason
  // 'libur' lama) bukan pengganti wajib, jadi tidak dihitung di sini.
  const redObligation = 0;
  const replacementDue = izin + sakit;
  const replacementDone = db.manualSlots.filter(x => x.studentId === studentId && x.class === cls && x.replacementFor && x.reason !== 'libur' && x.date.slice(0, 7) <= upToMonth && segInMonth(x.date.slice(0, 7))).length;
  return {
    studentId, studentName: st.name, nim: st.nim, class: cls, type: enr.type, freq: freqOf(enr),
    teacherId: enr.teacherId, teacherName: (db.teachers.find(t => t.id === enr.teacherId) || {}).name || '',
    since, until: enr.until || null, quota, used, remaining: quota - used,
    replacementDue, replacementDone, replacementRemaining: Math.max(0, replacementDue - replacementDone),
    izin, sakit, libur, redObligation,
  };
}
// ---------- jadwal: bentrok & ketersediaan ruangan ----------
const toMinutes = t => { const [h, m] = String(t || '00:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const toTime = mins => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
const endTimeOf = (time, sessions) => toTime(toMinutes(time) + (Number(sessions) || 1) * 45);
// Semua jadwal yang terjadi pada tanggal tertentu (template hari itu + slot manual).
// Jadwal template yang sudah dipindah/dihapus untuk tanggal itu tidak ditampilkan
// (dicatat di db.slotOverrides).
// Template mingguan boleh punya batas bulan berlaku (fromMonth/untilMonth):
// template kelas lama berhenti terbentuk mulai bulan pindah kelas, template
// kelas baru baru terbentuk mulai bulan berlakunya. Template lama tanpa
// batas berperilaku seperti sebelumnya (terbentuk di semua tanggal).
const templateInMonth = (t, month) => (!t.fromMonth || t.fromMonth <= month) && (!t.untilMonth || month <= t.untilMonth);
function slotsOnDate(date) {
  const day = new Date(date + 'T00:00:00').getDay();
  const liburSmc = !!smcLiburOn(date);
  const out = [];
  for (const t of db.templates.filter(x => x.day === day && templateInMonth(x, date.slice(0, 7)))) {
    const key = `tpl-${t.id}-${date}`;
    if ((db.slotOverrides || []).some(o => o.key === key)) continue;
    const st = db.students.find(s => s.id === t.studentId);
    const te = db.teachers.find(x => x.id === t.teacherId);
    out.push({ key, templateId: t.id, slotId: null, date, studentId: t.studentId, studentName: st ? st.name : '(murid dihapus)', studentNickname: st ? (st.nickname || '') : '', studentNim: st ? st.nim : '', studentPhone: st ? st.phone : '', class: t.class, teacherId: t.teacherId, teacherName: te ? te.name : '', time: t.time, sessions: t.sessions, room: t.room, liburSmc });
  }
  for (const s of db.manualSlots.filter(x => x.date === date)) {
    const st = db.students.find(x => x.id === s.studentId);
    const te = db.teachers.find(x => x.id === s.teacherId);
    out.push({ key: `man-${s.id}`, templateId: null, slotId: s.id, date, studentId: s.studentId, studentName: st ? st.name : '(murid dihapus)', studentNickname: st ? (st.nickname || '') : '', studentNim: st ? st.nim : '', studentPhone: st ? st.phone : '', class: s.class, teacherId: s.teacherId, teacherName: te ? te.name : '', time: s.time, sessions: s.sessions, room: s.room, replacementFor: s.replacementFor || null, movedFromLibur: s.movedFromLibur || null, reason: s.reason || null, liburSmc });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
// Bentrok antar template di hari yang sama (mingguan).
function findTemplateConflict({ day, time, sessions, room, teacherId, studentId, excludeId, fromMonth, untilMonth }) {
  const start = toMinutes(time);
  const end = start + (Number(sessions) || 1) * 45;
  // Template yang rentang bulan berlakunya tidak tumpang tindih (mis.
  // template Bass sampai 2026-12 dan template Gitar mulai 2027-01) tidak
  // pernah terbentuk di minggu yang sama, jadi tidak bentrok.
  const overlaps = t => (!untilMonth || !t.fromMonth || t.fromMonth <= untilMonth) && (!fromMonth || !t.untilMonth || fromMonth <= t.untilMonth);
  for (const t of db.templates.filter(x => x.day === day && overlaps(x))) {
    if (excludeId && t.id === excludeId) continue;
    const cs = toMinutes(t.time);
    const ce = cs + (Number(t.sessions) || 1) * 45;
    if (!(start < ce && cs < end)) continue;
    const label = `${t.time} · ${((db.students.find(s => s.id === t.studentId) || {}).name || '')} · ${t.class} · ${t.room}`;
    const span = `${toTime(Math.max(start, cs))}–${toTime(Math.min(end, ce))}`;
    if (t.room === room) return { kind: 'room', message: `Ruangan ${room} sudah dipakai ${label} (bentrok ${span}).` };
    if (t.teacherId === teacherId) return { kind: 'teacher', message: `Guru sudah mengajar ${label} (bentrok ${span}).` };
    if (t.studentId === studentId) return { kind: 'student', message: `Murid sudah punya jadwal ${label} (bentrok ${span}).` };
  }
  return null;
}
// Cari bentrok: ruangan, guru, atau murid yang bertumpuk jamnya.
// exclude: {templateId} atau {slotId} yang dikecualikan (saat pindah/ubah).
function findConflict({ date, time, sessions, room, teacherId, studentId, exclude }) {
  const start = toMinutes(time);
  const end = start + (Number(sessions) || 1) * 45;
  const day = new Date(date + 'T00:00:00').getDay();
  const candidates = [];
  for (const t of db.templates.filter(x => x.day === day && templateInMonth(x, date.slice(0, 7)))) {
    if (exclude && exclude.templateId === t.id) continue;
    // Kemunculan template yang dilewati di tanggal ini (dihapus/dipindah)
    // tidak menempati apa-apa — kalau tidak, jadwal yang baru dihapus akan
    // tetap memblokir pembuatan jadwal baru di jam yang sama.
    if ((db.slotOverrides || []).some(o => o.key === `tpl-${t.id}-${date}`)) continue;
    candidates.push({ time: t.time, sessions: t.sessions, room: t.room, teacherId: t.teacherId, studentId: t.studentId, studentName: (db.students.find(s => s.id === t.studentId) || {}).name || '(murid dihapus)', class: t.class });
  }
  for (const s of db.manualSlots.filter(x => x.date === date)) {
    if (exclude && exclude.slotId === s.id) continue;
    candidates.push({ time: s.time, sessions: s.sessions, room: s.room, teacherId: s.teacherId, studentId: s.studentId, studentName: (db.students.find(x => x.id === s.studentId) || {}).name || '(murid dihapus)', class: s.class });
  }
  for (const c of candidates) {
    const cs = toMinutes(c.time);
    const ce = cs + (Number(c.sessions) || 1) * 45;
    if (!(start < ce && cs < end)) continue; // yang tepat bersambung boleh
    const label = `${c.time} · ${c.studentName} · ${c.class} · ${c.room}`;
    const span = `${toTime(Math.max(start, cs))}–${toTime(Math.min(end, ce))}`;
    if (c.room === room) return { kind: 'room', message: `Ruangan ${room} sudah dipakai ${label} (bentrok ${span}).` };
    if (c.teacherId === teacherId) return { kind: 'teacher', message: `Guru sudah mengajar ${label} (bentrok ${span}).` };
    if (c.studentId === studentId) return { kind: 'student', message: `Murid sudah punya jadwal ${label} (bentrok ${span}).` };
  }
  return null;
}
// Bentrok satu kandidat terhadap daftar slot lain (dipakai batch & terapkan
// template — kandidatnya belum tersimpan di db sehingga findConflict /
// findTemplateConflict tidak bisa dipakai untuk itu).
function conflictWithList({ day, time, sessions, room, teacherId, studentId }, list) {
  const start = toMinutes(time);
  const end = start + (Number(sessions) || 1) * 45;
  for (const c of list) {
    if (day != null && c.day != null && c.day !== day) continue;
    const cs = toMinutes(c.time);
    const ce = cs + (Number(c.sessions) || 1) * 45;
    if (!(start < ce && cs < end)) continue; // yang tepat bersambung boleh
    const label = c.label || `${c.time} · ${c.studentName || ''} · ${c.class || ''} · ${c.room}`;
    const span = `${toTime(Math.max(start, cs))}–${toTime(Math.min(end, ce))}`;
    if (c.room === room) return { kind: 'room', message: `Ruangan ${room} sudah dipakai ${label} (bentrok ${span}).` };
    if (c.teacherId === teacherId) return { kind: 'teacher', message: `Guru sudah mengajar ${label} (bentrok ${span}).` };
    if (c.studentId === studentId) return { kind: 'student', message: `Murid sudah punya jadwal ${label} (bentrok ${span}).` };
  }
  return null;
}
// Ketersediaan ruangan per tanggal (jam operasional 08:00–21:00).
function roomAvailability(date) {
  const slots = slotsOnDate(date);
  return (db.settings.rooms || []).map(room => {
    const occupied = slots.filter(s => s.room === room).map(s => ({ start: s.time, end: endTimeOf(s.time, s.sessions), studentName: s.studentName, class: s.class })).sort((a, b) => a.start.localeCompare(b.start));
    const free = [];
    let cursor = 8 * 60;
    for (const o of occupied) {
      const os = toMinutes(o.start);
      if (os > cursor) free.push({ start: toTime(cursor), end: toTime(os) });
      cursor = Math.max(cursor, toMinutes(o.end));
    }
    if (cursor < 21 * 60) free.push({ start: toTime(cursor), end: '21:00' });
    return { room, occupied, free };
  });
}
function walletOf(method) { return method === 'tunai' ? 'tunai' : 'rekening'; }
function monthRange(from, to) {
  const out = [];
  let [y, m] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1; if (m > 12) { m = 1; y += 1; }
  }
  return out;
}
// ---------- Mutasi Bank (bunga, pajak bunga, biaya admin per bulan) ----------
// Admin menyalin tiga angka dari cetakan mutasi bank: bunga masuk Rekening
// (pemasukan kategori Bunga Bank), pajak bunga keluar Rekening (pengeluaran
// kategori Pajak Bunga), biaya admin keluar Rekening (kategori Biaya Admin
// Bank). Nominal boleh bersen 2 desimal supaya saldo cocok sampai sen.
// Isian disimpan per bulan di db.bankStatements['YYYY-MM'] =
// {interest, interestTax, adminFee}; field null = kosong/tidak diisi.
// Biaya admin yang diisi lewat Mutasi Bank MENGGANTIKAN potongan otomatis
// Biaya Admin Bank bulan itu (tidak dobel); kosong = potongan otomatis
// pengaturan tetap berlaku. Mengubah bulan yang sama mengoreksi, tidak dobel.
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
function statementFor(m) {
  const st = (db.bankStatements || {})[m];
  if (!st) return null;
  return {
    month: m,
    interest: st.interest == null ? null : r2(st.interest),
    interestTax: st.interestTax == null ? null : r2(st.interestTax),
    adminFee: st.adminFee == null ? null : r2(st.adminFee),
    // Biaya transfer antarbank per transaksi: [{id, date, recipient, amount}]
    transferFees: (Array.isArray(st.transferFees) ? st.transferFees : []).map(t => ({
      id: t.id || '', date: t.date || '', recipient: t.recipient || '', amount: r2(t.amount),
      source: t.source === 'pdf' ? 'pdf' : 'manual',
    })),
  };
}
// Baris biaya transfer otomatis dari penggajian/pengeluaran (feeFor).
function autoTransferFeesFor(m) {
  return (db.expenses || []).filter(e => e.feeFor && (e.date || '').startsWith(m)).map(e => ({
    id: 'AUTO-' + e.id, date: e.date || '', recipient: e.feeRecipient || 'penerima transfer',
    amount: r2(e.amount), source: e.feeFor.kind === 'slip' ? 'penggajian' : 'pengeluaran', auto: true,
  }));
}

// ---------- Upload PDF Mutasi Bank (arsip + baca pos admin bank) ----------
// PDF mutasi asli diarsipkan per bulan di DATA_DIR/bank-statements/ dan
// dibaca HANYA untuk empat pos admin bank: BIAYA ADM, BUNGA (keterangan
// persis "BUNGA"), PAJAK BUNGA, dan SWITCHING DB TRANSFER KE <kode>.
// Baris lain (uang masuk murid, setoran, saldo, dll.) diabaikan total:
// tidak ditampilkan, tidak disimpan. Hasil bacaan selalu pratinjau dulu;
// tidak ada yang tercatat sebelum admin menekan Simpan.
//
// Pembaca PDF tanpa dependensi tambahan: stream isi dibuka dengan zlib
// bawaan Node. PDF e-statement BCA terenkripsi AES-256 (AESV3, kata sandi
// pengguna kosong) — didekripsi dengan crypto bawaan Node (R=5 dan R=6).
// PDF tanpa enkripsi juga dibaca. Enkripsi lain / PDF scan tanpa teks /
// format tak dikenal dilaporkan tidak terbaca; arsipnya tetap bisa
// disimpan dan admin mengisi manual seperti biasa.
const BANK_ARCHIVE_DIR = path.join(DATA_DIR, 'bank-statements');
const PDF_MAX_BYTES = 10 * 1024 * 1024;

function parsePdfLiteralString(s, i) {
  // s[i] === '(' -> { bytes, end } (string literal PDF dengan escape).
  const out = [];
  let depth = 1;
  i += 1;
  while (i < s.length && depth > 0) {
    const c = s[i];
    if (c === '\\') {
      const n = s[i + 1];
      if (n === 'n') { out.push(10); i += 2; }
      else if (n === 'r') { out.push(13); i += 2; }
      else if (n === 't') { out.push(9); i += 2; }
      else if (n === 'b') { out.push(8); i += 2; }
      else if (n === 'f') { out.push(12); i += 2; }
      else if (n === '(' || n === ')' || n === '\\') { out.push(n.charCodeAt(0)); i += 2; }
      else if (n >= '0' && n <= '7') {
        let o = n, j = i + 2;
        while (j < i + 4 && s[j] >= '0' && s[j] <= '7') o += s[j++];
        out.push(parseInt(o, 8) & 255); i = j;
      }
      else if (n === '\n') i += 2;
      else if (n === '\r') { i += 2; if (s[i] === '\n') i += 1; }
      else { out.push((n || '').charCodeAt(0) & 255); i += 2; }
    } else if (c === '(') { depth += 1; out.push(40); i += 1; }
    else if (c === ')') { depth -= 1; if (depth > 0) out.push(41); i += 1; }
    else { out.push(c.charCodeAt(0) & 255); i += 1; }
  }
  return { bytes: Buffer.from(out), end: i };
}
// Hash kata sandi PDF AESV3: R=5 sekali SHA-256; R=6 algoritma 2.B.
function pdfAesV3Hash(password, salt, userKey, r) {
  let k = crypto.createHash('sha256').update(Buffer.concat([password, salt])).digest();
  if (r !== 6) return k;
  let round = 0;
  while (true) {
    round += 1;
    const k1 = Buffer.concat(Array.from({ length: 64 }, () => Buffer.concat([password, k, userKey])));
    const cipher = crypto.createCipheriv('aes-128-cbc', k.slice(0, 16), k.slice(16, 32));
    cipher.setAutoPadding(false);
    const e = Buffer.concat([cipher.update(k1), cipher.final()]);
    const mod = [...e.slice(0, 16)].reduce((a, b) => a + b, 0) % 3;
    const algo = mod === 0 ? 'sha256' : mod === 1 ? 'sha384' : 'sha512';
    k = crypto.createHash(algo).update(e).digest().slice(0, 32);
    if (round >= 64 && e[e.length - 1] <= round - 32) break;
  }
  return k;
}
// Kunci berkas PDF terenkripsi AESV3 berkatasandi kosong.
// Mengembalikan { key } / { key: null } (tidak terenkripsi) / { error }.
function pdfEncryptionKey(buf) {
  const latin = buf.toString('latin1');
  const stdAt = latin.search(/\/Filter\s*\/Standard/);
  if (stdAt < 0) return { key: null };
  const region = latin.slice(Math.max(0, stdAt - 2000), stdAt + 4000);
  const rMatch = region.match(/\/R\s+(\d+)/);
  const r = rMatch ? Number(rMatch[1]) : 0;
  if (!/\/CFM\s*\/AESV3/.test(region) || (r !== 5 && r !== 6)) {
    return { error: 'Enkripsi PDF ini belum didukung pembaca otomatis. Isi manual seperti biasa; arsip PDF tetap bisa disimpan.' };
  }
  const readStr = key => {
    const m = region.match(new RegExp('/' + key + '\\s*\\('));
    if (!m) return null;
    return parsePdfLiteralString(region, m.index + m[0].length - 1).bytes;
  };
  const U = readStr('U');
  const UE = readStr('UE');
  if (!U || U.length < 48 || !UE || UE.length !== 32) {
    return { error: 'Struktur enkripsi PDF tidak dikenal. Isi manual seperti biasa; arsip PDF tetap bisa disimpan.' };
  }
  const password = Buffer.alloc(0); // e-statement bank: kata sandi pengguna kosong
  const valHash = pdfAesV3Hash(password, U.slice(32, 40), U, r);
  if (!valHash.equals(U.slice(0, 32))) {
    return { error: 'PDF ini terkunci kata sandi, jadi tidak bisa dibaca otomatis. Isi manual seperti biasa; arsip PDF tetap bisa disimpan.' };
  }
  const interKey = pdfAesV3Hash(password, U.slice(40, 48), U, r);
  const decipher = crypto.createDecipheriv('aes-256-cbc', interKey, Buffer.alloc(16));
  decipher.setAutoPadding(false);
  const key = Buffer.concat([decipher.update(UE), decipher.final()]);
  return { key };
}
// Baris teks PDF: potongan teks (Tf + Td/Tm + Tj) dikelompokkan per
// halaman/stream dan koordinat y, diurutkan kiri-ke-kanan.
function extractPdfLines(buf, fileKey) {
  const latin = buf.toString('latin1');
  const lines = [];
  let fragmentCount = 0;
  let idx = 0;
  while (true) {
    const s = latin.indexOf('stream', idx);
    if (s < 0) break;
    if (latin.slice(s - 3, s) === 'end') { idx = s + 6; continue; }
    let start = s + 6;
    if (latin[start] === '\r') start += 1;
    if (latin[start] === '\n') start += 1;
    const dictStart = latin.lastIndexOf('<<', s);
    const dict = dictStart >= 0 ? latin.slice(dictStart, s) : '';
    const lenMatch = dict.match(/\/Length\s+(\d+)/);
    let raw;
    if (lenMatch) raw = buf.slice(start, start + Number(lenMatch[1]));
    else {
      const e = latin.indexOf('endstream', start);
      if (e < 0) break;
      raw = buf.slice(start, e);
      if (raw[raw.length - 1] === 0x0a) raw = raw.slice(0, -1);
      if (raw[raw.length - 1] === 0x0d) raw = raw.slice(0, -1);
    }
    idx = start + raw.length;
    // Stream bukan isi halaman dilewati (font, metadata, xref, object stream).
    if (/\/Type\s*\/(ObjStm|XRef|Metadata)/.test(dict) || /\/Length1/.test(dict) || /\/Subtype\s*\/Image/.test(dict)) continue;
    let data = raw;
    if (fileKey) {
      if (raw.length < 32) continue;
      try {
        const decipher = crypto.createDecipheriv('aes-256-cbc', fileKey, raw.slice(0, 16));
        data = Buffer.concat([decipher.update(raw.slice(16)), decipher.final()]);
      } catch { continue; }
    }
    if (/FlateDecode/.test(dict)) {
      try { data = zlib.inflateSync(data); }
      catch { try { data = zlib.inflateRawSync(data); } catch { continue; } }
    }
    const text = data.toString('latin1');
    if (!/\b(Tj|TJ)\b/.test(text)) continue;
    const frags = [];
    const posRe = /\/\w+\s+[\d.]+\s+Tf\s+(?:(-?[\d.]+)\s+(-?[\d.]+)\s+Td|-?[\d.]+\s+-?[\d.]+\s+-?[\d.]+\s+-?[\d.]+\s+(-?[\d.]+)\s+(-?[\d.]+)\s+Tm)/g;
    let m;
    while ((m = posRe.exec(text))) {
      const x = Number(m[1] !== undefined ? m[1] : m[3]);
      const y = Number(m[2] !== undefined ? m[2] : m[4]);
      const rest = text.slice(m.index + m[0].length, m.index + m[0].length + 4000);
      const paren = rest.indexOf('(');
      if (paren < 0) continue;
      const parsed = parsePdfLiteralString(rest, paren);
      if (!/^\s*Tj/.test(rest.slice(parsed.end))) continue;
      const str = parsed.bytes.toString('latin1');
      if (str.trim()) frags.push({ x, y, str });
    }
    if (!frags.length) {
      // Cadangan format lain: semua string Tj berurutan jadi satu baris.
      const strs = [];
      let i = 0;
      while (i < text.length) {
        if (text[i] === '(') {
          const parsed = parsePdfLiteralString(text, i);
          if (/^\s*(Tj|TJ)/.test(text.slice(parsed.end)) || /^\s*-?[\d.]+\s*\(/.test(text.slice(parsed.end))) {
            strs.push(parsed.bytes.toString('latin1'));
          }
          i = parsed.end;
        } else i += 1;
      }
      if (strs.length) { lines.push(strs.join(' ')); fragmentCount += strs.length; }
      continue;
    }
    fragmentCount += frags.length;
    // Kelompokkan per y (toleransi 2pt), atas-ke-bawah, kiri-ke-kanan.
    frags.sort((a, z) => (z.y - a.y) || (a.x - z.x));
    let cur = null;
    for (const f of frags) {
      if (!cur || Math.abs(cur.y - f.y) > 2) { cur = { y: f.y, parts: [] }; lines.push(cur); }
      cur.parts.push(f);
    }
    for (let i = lines.length - 1; i >= 0 && lines[i] && lines[i].parts; i--) {
      const ln = lines[i];
      lines[i] = ln.parts.sort((a, z) => a.x - z.x).map(f => f.str).join(' ').replace(/\s+/g, ' ').trim();
    }
  }
  return { lines: lines.filter(l => typeof l === 'string' && l), fragmentCount };
}
const PDF_MONTH_NAMES = {
  JANUARI: 1, FEBRUARI: 2, MARET: 3, APRIL: 4, MEI: 5, JUNI: 6, JULI: 7,
  AGUSTUS: 8, SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DESEMBER: 12,
  JANUARY: 1, FEBRUARY: 2, MARCH: 3, APRIL: 4, MAY: 5, JUNE: 6, JULY: 7,
  AUGUST: 8, OCTOBER: 10, DECEMBER: 12,
};
// Baca empat pos admin bank dari PDF. Angka format BCA: koma ribuan,
// titik desimal (14,000.00 / 582.12). Jumlah target = angka pertama
// sesudah keterangan (angka saldo sesudahnya tidak ikut).
function parseBankStatementPdf(buf) {
  const enc = pdfEncryptionKey(buf);
  if (enc.error) return { readable: false, message: enc.error, detectedMonth: null, interest: null, interestTax: null, adminFee: null, transferFees: [] };
  const { lines, fragmentCount } = extractPdfLines(buf, enc.key);
  if (!fragmentCount || !lines.length) {
    return { readable: false, message: 'PDF ini tidak berisi teks yang bisa dibaca (mungkin hasil scan/foto). Isi manual seperti biasa; arsip PDF tetap bisa disimpan.', detectedMonth: null, interest: null, interestTax: null, adminFee: null, transferFees: [] };
  }
  const amt = s => r2(Number(String(s).replace(/,/g, '')));
  let interest = null, interestTax = null, adminFee = null;
  const transferFees = [];
  const monthsSeen = {};
  const noteMonth = mm => { monthsSeen[mm] = (monthsSeen[mm] || 0) + 1; };
  for (const line of lines) {
    let m;
    if ((m = line.match(/^(\d{2})\/(\d{2})\s+BIAYA ADM\b(?:\s+\d+)?\s+([\d,]+\.\d{2})/))) {
      adminFee = r2((adminFee || 0) + amt(m[3])); noteMonth(m[2]);
    } else if ((m = line.match(/^(\d{2})\/(\d{2})\s+PAJAK BUNGA\b(?:\s+\d+)?\s+([\d,]+\.\d{2})/))) {
      interestTax = r2((interestTax || 0) + amt(m[3])); noteMonth(m[2]);
    } else if ((m = line.match(/^(\d{2})\/(\d{2})\s+BUNGA\s+([\d,]+\.\d{2})/))) {
      // Keterangan persis BUNGA langsung diikuti jumlah; baris nama yang
      // mengandung kata BUNGA (mis. "BUNGA <nama>") tidak cocok di sini.
      interest = r2((interest || 0) + amt(m[3])); noteMonth(m[2]);
    } else if ((m = line.match(/^(\d{2})\/(\d{2})\s+SWITCHING DB TRANSFER KE\s+(\S+)\s+([\d,]+\.\d{2})\s+DB\b/))) {
      transferFees.push({ day: m[1], month: m[2], code: m[3], amount: amt(m[4]) });
      noteMonth(m[2]);
    }
  }
  const found = interest != null || interestTax != null || adminFee != null || transferFees.length > 0;
  // Bulan terdeteksi: baris PERIODE <bulan> <tahun> bila ada; selain itu
  // bulan transaksi terbanyak + tahun dari teks / perkiraan tahun berjalan.
  let detectedMonth = null;
  const monthNameRe = new RegExp('\\b(' + Object.keys(PDF_MONTH_NAMES).join('|') + ')\\s+(20\\d{2})\\b');
  for (const line of lines) {
    if (!/PERIODE/i.test(line)) continue;
    const m = line.toUpperCase().match(monthNameRe);
    if (m) { detectedMonth = m[2] + '-' + String(PDF_MONTH_NAMES[m[1]]).padStart(2, '0'); break; }
  }
  if (!detectedMonth) {
    let year = null;
    for (const line of lines) {
      const m = line.toUpperCase().match(monthNameRe);
      if (m) { year = m[2]; break; }
    }
    const topMonth = Object.entries(monthsSeen).sort((a, z) => z[1] - a[1])[0];
    if (topMonth) {
      if (!year) {
        const now = new Date();
        year = String(now.getFullYear() - (Number(topMonth[0]) > now.getMonth() + 1 ? 1 : 0));
      }
      detectedMonth = year + '-' + topMonth[0];
    }
  }
  const datedFees = transferFees.map(t => ({
    date: detectedMonth ? detectedMonth.slice(0, 4) + '-' + t.month + '-' + t.day : '',
    recipient: 'Transfer ke bank ' + t.code,
    amount: t.amount,
  }));
  if (!found) {
    return { readable: false, message: 'Teks PDF terbaca, tetapi pos admin bank (BIAYA ADM / BUNGA / PAJAK BUNGA / SWITCHING DB TRANSFER) tidak ditemukan — format mutasi mungkin berbeda. Isi manual seperti biasa; arsip PDF tetap bisa disimpan.', detectedMonth, interest, interestTax, adminFee, transferFees: datedFees };
  }
  return { readable: true, message: null, detectedMonth, interest, interestTax, adminFee, transferFees: datedFees };
}
function bankArchiveList() {
  const archives = db.bankStatementArchives || {};
  return Object.keys(archives).sort().reverse().map(month => ({
    month,
    filename: archives[month].filename || ('mutasi-' + month + '.pdf'),
    uploadedAt: archives[month].uploadedAt || null,
    size: archives[month].size || 0,
    exists: fs.existsSync(path.join(BANK_ARCHIVE_DIR, month + '.pdf')),
  }));
}
function decodePdfUpload(body) {
  const b64 = String((body && body.dataBase64) || '').replace(/^data:[^;]+;base64,/, '');
  if (!b64) return { error: 'Tidak ada berkas PDF yang dikirim.' };
  let buf;
  try { buf = Buffer.from(b64, 'base64'); } catch { return { error: 'Berkas tidak bisa dibaca.' }; }
  if (!buf.length) return { error: 'Berkas kosong.' };
  if (buf.length > PDF_MAX_BYTES) return { error: 'Ukuran PDF melebihi batas 10 MB. Kecilkan dulu berkasnya, lalu upload lagi.' };
  if (buf.slice(0, 5).toString('latin1') !== '%PDF-') return { error: 'Berkas ini bukan PDF. Pilih berkas PDF mutasi bank.' };
  return { buf };
}
function safePdfFilename(name, month) {
  const base = path.basename(String(name || '')).replace(/[^\w.\- ]+/g, '_').trim();
  return /\.pdf$/i.test(base) && base.length > 4 ? base : 'mutasi-' + month + '.pdf';
}

function monthEndDate(m) {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return `${m}-${String(d).padStart(2, '0')}`;
}
function earliestMonth() {
  const months = [...db.payments.map(p => p.period), ...db.expenses.map(e => (e.date || '').slice(0, 7)), ...db.slips.map(s => s.period), ...db.slips.map(s => (s.payDate || '').slice(0, 7)), ...(db.debts || []).map(d => (d.date || '').slice(0, 7)), ...Object.keys(db.bankStatements || {}), ...db.students.flatMap(s => (s.enrollments || []).map(e => e.since))].filter(Boolean);
  return months.length ? months.sort()[0] : MONTH_NOW();
}
// Arus kas satu bulan (tanpa saldo awal & tanpa biaya admin bank).
function monthFlows(m) {
  const cashPays = db.payments.filter(p => p.period === m && !(p.viaTeacherId && p.viaDestination === 'guru'));
  const inTunai = cashPays.filter(p => p.method === 'tunai').reduce((a, p) => a + p.amount, 0);
  const inRek = cashPays.filter(p => p.method !== 'tunai').reduce((a, p) => a + p.amount, 0);
  const ex = db.expenses.filter(e => (e.date || '').startsWith(m));
  const exTunai = ex.filter(e => e.method === 'tunai').reduce((a, e) => a + e.amount, 0);
  const exRek = ex.filter(e => e.method !== 'tunai').reduce((a, e) => a + e.amount, 0);
  const adm = db.slips.filter(s => s.period === m && s.recipientKind === 'admin');
  const admTunai = adm.filter(s => s.method === 'tunai').reduce((a, s) => a + s.amount, 0);
  const admRek = adm.filter(s => s.method !== 'tunai').reduce((a, s) => a + s.amount, 0);
  const stmt = statementFor(m);
  const interest = stmt && stmt.interest != null ? stmt.interest : 0;
  const interestTax = stmt && stmt.interestTax != null ? stmt.interestTax : 0;
  const transferFeeTotal = stmt ? r2(stmt.transferFees.reduce((a, t) => a + t.amount, 0)) : 0;
  // Hutang owner yang diambil dari saldo SMC (sourceWallet terisi): dompet
  // sumber berkurang bulan tanggal hutang, kembali bulan payDate slip yang
  // memotongnya. Bukan pengeluaran/pemasukan — hanya arus dompet (SHU utuh).
  // Hutang tanpa sumber (guru biasa/admin/owner lama) tidak menyentuh dompet.
  const sourcedDebts = (db.debts || []).filter(d => d.sourceWallet === 'tunai' || d.sourceWallet === 'rekening');
  const debtOutTunai = sourcedDebts.filter(d => (d.date || '').startsWith(m) && d.sourceWallet === 'tunai').reduce((a, d) => a + (Number(d.amount) || 0), 0);
  const debtOutRek = sourcedDebts.filter(d => (d.date || '').startsWith(m) && d.sourceWallet === 'rekening').reduce((a, d) => a + (Number(d.amount) || 0), 0);
  const debtById = new Map(sourcedDebts.map(d => [d.id, d]));
  let debtInTunai = 0, debtInRek = 0;
  for (const sl of db.slips.filter(x => (x.payDate || '').startsWith(m))) {
    for (const item of sl.debtItems || []) {
      const d = debtById.get(item.debtId);
      if (!d) continue;
      if (d.sourceWallet === 'tunai') debtInTunai += Number(item.amount) || 0;
      else debtInRek += Number(item.amount) || 0;
    }
  }
  let trTunai = 0, trRek = 0;
  for (const tr of db.transfers.filter(t => (t.date || '').startsWith(m))) {
    if (tr.from === 'tunai') { trTunai -= tr.amount; trRek += tr.amount; }
    else { trRek -= tr.amount; trTunai += tr.amount; }
  }
  return { inTunai, inRek: r2(inRek + interest), exTunai, exRek: r2(exRek + interestTax + transferFeeTotal), admTunai, admRek, trTunai, trRek, interest, interestTax, transferFeeTotal, debtOutTunai, debtOutRek, debtInTunai, debtInRek };
}
// Biaya admin bank per bulan. Bulan yang sudah lewat "dibekukan" (tidak berubah
// bila pengaturan diubah); bulan berjalan selalu dihitung ulang dari pengaturan.
function bankFeeForMonth(m, rekeningBeforeFee) {
  const bf = db.bankFee || {};
  if (!bf.effectiveFrom || m < bf.effectiveFrom) return 0;
  const now = MONTH_NOW();
  db.bankFeeCharges = db.bankFeeCharges || {};
  if (m < now && db.bankFeeCharges[m] != null) return db.bankFeeCharges[m];
  const fee = bf.mode === 'persen'
    ? Math.round(rekeningBeforeFee * (Number(bf.value) || 0) / 100)
    : (Number(bf.value) || 0);
  return Math.max(0, fee);
}
// Saldo kumulatif sampai akhir bulan `month`, termasuk saldo awal dan semua
// biaya admin bank dari bulan efektif sampai bulan itu.
function balancesUpTo(month) {
  const from = earliestMonth() < month ? earliestMonth() : month;
  let tunai = (db.finance && db.finance.openingCash) || 0;
  let rekening = (db.finance && db.finance.openingBank) || 0;
  const feeByMonth = {};
  let dirty = false;
  for (const m of monthRange(from, month)) {
    const f = monthFlows(m);
    tunai += f.inTunai - f.exTunai - f.admTunai + f.trTunai - f.debtOutTunai + f.debtInTunai;
    rekening += f.inRek - f.exRek - f.admRek + f.trRek - f.debtOutRek + f.debtInRek;
    const stmt = statementFor(m);
    const feeFromStatement = !!(stmt && stmt.adminFee != null);
    const fee = feeFromStatement ? stmt.adminFee : bankFeeForMonth(m, rekening);
    if (fee > 0) {
      rekening = r2(rekening - fee);
      feeByMonth[m] = fee;
      if (!feeFromStatement) {
        db.bankFeeCharges = db.bankFeeCharges || {};
        if (db.bankFeeCharges[m] !== fee) { db.bankFeeCharges[m] = fee; dirty = true; }
      }
    }
  }
  if (dirty) saveDb(db);
  return { tunai, rekening, feeByMonth };
}
function financeForMonth(month) {
  const pays = db.payments.filter(p => p.period === month);
  // Pembayaran lewat guru yang uangnya dipegang guru TIDAK masuk kas.
  const cashPays = pays.filter(p => !(p.viaTeacherId && p.viaDestination === 'guru'));
  const viaHeld = pays.filter(p => p.viaTeacherId && p.viaDestination === 'guru');
  const exps = db.expenses.filter(e => (e.date || '').startsWith(month));
  const f = monthFlows(month);
  const bal = balancesUpTo(month);
  const feeThisMonth = bal.feeByMonth[month] || 0;
  const adminPaid = f.admTunai + f.admRek;
  const bills = billsForMonth(month);
  // Tunggakan = kekurangan bulan-bulan SEBELUM bulan ini, dari buku besar
  // (menumpuk sejak murid terdaftar). Tagihan bulan berjalan yang belum
  // dibayar bukan tunggakan — statusnya "belum bayar" (lihat /api/billing).
  const arrears = [];
  const arrearsSeen = new Set();
  for (const b of bills) {
    const led = ledgerFor(b.studentId, b.class, month);
    if (led.arrears > 0) { arrears.push({ studentId: b.studentId, studentName: b.studentName, nim: b.nim, class: b.class, tariff: b.tariff, arrears: led.arrears, arrearsMonths: led.arrearsMonths, firstArrearsMonth: led.firstArrearsMonth }); arrearsSeen.add(b.studentId + '|' + b.class); }
  }
  // Tunggakan kelas lama yang sudah tidak tertagih bulan ini (murid pindah
  // kelas) tetap tunggakan sekolah sampai dilunasi.
  for (const st of db.students) {
    for (const cls of studentClasses(st)) {
      if (arrearsSeen.has(st.id + '|' + cls)) continue;
      const led = ledgerFor(st.id, cls, month);
      if (led.arrears > 0) {
        const seg = enrForMonth(st, cls, month);
        arrears.push({ studentId: st.id, studentName: st.name, nim: st.nim, class: cls, tariff: seg ? tariffFor(seg) : 0, arrears: led.arrears, arrearsMonths: led.arrearsMonths, firstArrearsMonth: led.firstArrearsMonth });
      }
    }
  }
  const stmt = statementFor(month);
  const feeFromStatement = !!(stmt && stmt.adminFee != null);
  const expensesOut = [...exps];
  if (f.interestTax > 0) {
    expensesOut.push({ id: 'BANKTAX-' + month, category: 'Pajak Bunga', description: 'Pajak bunga (mutasi bank ' + month + ')', amount: f.interestTax, method: 'rekening', date: monthEndDate(month), auto: true });
  }
  if (feeThisMonth > 0) {
    expensesOut.push({ id: 'BANKFEE-' + month, category: 'Biaya Admin Bank', description: feeFromStatement ? 'Biaya admin bank (mutasi bank ' + month + ')' : 'Biaya admin bank otomatis (' + month + ')', amount: feeThisMonth, method: 'rekening', date: month + '-01', auto: true });
  }
  if (stmt) for (const t of stmt.transferFees) {
    expensesOut.push({ id: 'BANKTF-' + (t.id || t.date + '-' + t.recipient), category: 'Biaya Transfer', description: 'Biaya transfer ke ' + t.recipient + ' (mutasi bank ' + month + ')', amount: t.amount, method: 'rekening', date: t.date, auto: true });
  }
  const bankIncome = f.interest > 0
    ? [{ id: 'BANKINT-' + month, category: 'Bunga Bank', description: 'Bunga bank (mutasi bank ' + month + ')', amount: f.interest, method: 'rekening', date: monthEndDate(month), auto: true }]
    : [];
  // Kelebihan bayar / kredit murid yang masih tersedia (belum dipakai),
  // dikelompokkan per murid+kelas — untuk Laporan Bulanan.
  const creditRows = {};
  for (const c of db.credits.filter(c => !c.used)) {
    const st = db.students.find(s => s.id === c.studentId) || {};
    const k = c.studentId + '|' + c.class;
    if (!creditRows[k]) creditRows[k] = { studentId: c.studentId, studentName: st.name || '(murid dihapus)', nim: st.nim || '', class: c.class, amount: 0 };
    creditRows[k].amount += c.amount;
  }
  const credits = Object.values(creditRows);
  const expenseTotal = r2(f.exTunai + f.exRek + adminPaid + feeThisMonth);
  // Pengeluaran dibagi dua kelompok seperti laporan admin: lewat Rekening
  // Bank dan lewat Kas (Cash), masing-masing rincian per kategori + total
  // sendiri, lalu total gabungan. Pos Mutasi Bank masuk Rekening; gaji
  // admin masuk kelompok sesuai metode bayarnya.
  const walletGroup = (rows, adminAmt) => {
    const byCat = {};
    for (const e of rows) {
      const k = e.category || 'Lainnya';
      if (!byCat[k]) byCat[k] = { category: k, count: 0, amount: 0 };
      byCat[k].count += 1; byCat[k].amount = r2(byCat[k].amount + (Number(e.amount) || 0));
    }
    if (adminAmt > 0) byCat['Gaji Admin'] = { category: 'Gaji Admin', count: 1, amount: r2(adminAmt) };
    const list = Object.values(byCat).sort((a, z) => z.amount - a.amount);
    return { rows: list, total: r2(list.reduce((a, r) => a + r.amount, 0)) };
  };
  const expenseByWallet = {
    rekening: walletGroup(expensesOut.filter(e => e.method !== 'tunai'), f.admRek),
    kas: walletGroup(expensesOut.filter(e => e.method === 'tunai'), f.admTunai),
  };
  expenseByWallet.total = r2(expenseByWallet.rekening.total + expenseByWallet.kas.total);
  // Kelompok "Biaya Admin Bank" di dalam Rekening: biaya admin bulanan +
  // pajak bunga + biaya transfer, dengan total admin dan rinciannya.
  // Ini subtotal dari baris Rekening yang sama — tidak dobel hitung.
  const adminMonthly = expensesOut.filter(e => e.category === 'Biaya Admin Bank').reduce((a, e) => a + e.amount, 0);
  const autoFees = autoTransferFeesFor(month);
  const mergedFees = [...(stmt ? stmt.transferFees.map(t => ({ ...t, source: t.source === 'pdf' ? 'pdf' : 'manual' })) : []), ...autoFees].sort((a, z) => String(a.date).localeCompare(String(z.date)));
  const mergedFeeTotal = r2(mergedFees.reduce((a, t) => a + t.amount, 0));
  expenseByWallet.rekening.adminGroup = {
    monthlyFee: r2(adminMonthly),
    interestTax: f.interestTax,
    transferFeeCount: mergedFees.length,
    transferFeeTotal: mergedFeeTotal,
    transferFees: mergedFees,
    total: r2(adminMonthly + f.interestTax + mergedFeeTotal),
  };
  return {
    month,
    incomeTotal: r2(f.inTunai + f.inRek), incomeTunai: f.inTunai, incomeRek: f.inRek,
    expenseTotal,
    surplus: r2((f.inTunai + f.inRek) - expenseTotal),
    expenseTunai: f.exTunai, expenseRek: f.exRek,
    adminPaid,
    ownerDebt: { outTunai: f.debtOutTunai, outRek: f.debtOutRek, inTunai: f.debtInTunai, inRek: f.debtInRek },
    viaTeacherTotal: viaHeld.reduce((a, p) => a + p.amount, 0),
    viaTeacherCount: viaHeld.length,
    tunai: r2(bal.tunai), rekening: r2(bal.rekening), total: r2(bal.tunai + bal.rekening),
    openingCash: (db.finance && db.finance.openingCash) || 0,
    openingBank: (db.finance && db.finance.openingBank) || 0,
    bankFee: {
      mode: (db.bankFee && db.bankFee.mode) || 'rupiah',
      value: (db.bankFee && db.bankFee.value) || 0,
      effectiveFrom: (db.bankFee && db.bankFee.effectiveFrom) || null,
      amount: feeThisMonth,
      // Saldo Rekening sebelum dipotong biaya bulan ini (dasar hitung mode Persen).
      base: bal.rekening + feeThisMonth,
    },
    payments: pays, expenses: expensesOut, bankIncome, expenseByWallet,
    bankStatement: {
      month,
      interest: stmt ? stmt.interest : null,
      interestTax: stmt ? stmt.interestTax : null,
      adminFee: stmt ? stmt.adminFee : null,
      hasStatement: !!stmt || autoFees.length > 0,
      hasManualStatement: !!stmt,
      adminFeeFromStatement: feeFromStatement,
      // Potongan otomatis yang berlaku bila biaya admin mutasi dikosongkan.
      autoFee: feeFromStatement ? null : feeThisMonth,
      transferFees: mergedFees,
      transferFeeCount: mergedFees.length,
      transferFeeTotal: mergedFeeTotal,
    },
    arrearsTotal: arrears.reduce((a, b) => a + b.arrears, 0),
    arrearsCount: arrears.length,
    arrears,
    credits,
    creditTotal: credits.reduce((a, c) => a + c.amount, 0),
  };
}
// ---------- penggajian berbasis pembayaran masuk (cash basis) ----------
// Keputusan Oim 2026-12-19 (demo/Railway saja): gaji guru TIDAK lagi
// dihitung dari tagihan bulan berjalan (kas tidak menalangi tunggakan),
// melainkan dari pembayaran murid yang benar-benar masuk.
// - Pengakuan gaji: bulan pembayaran diterima (period pembayaran).
// - Alokasi FIFO: tiap pembayaran dialokasikan ke bulan tagihan tertua
//   yang belum tertutup untuk murid+kelas itu, dibatasi tarif satu bulan
//   tagihan (termasuk frekuensi 2x). Label bulan tagihan asal ikut tampil,
//   jadi pelunasan tunggakan terlihat sebagai tambahan bulan pembayaran
//   berlabel bulan asalnya.
// - Bayar sebagian / harga diskon: bagian guru diskala sebanding jumlah
//   yang dialokasikan terhadap tarif acuan aturan (persen maupun nominal
//   tetap), dihitung kumulatif per bulan tagihan supaya pelunasan
//   berikutnya tepat mencapai bagian penuh aturan itu, tidak lebih.
// - Kelebihan bayar (kredit): dialokasikan ke bulan-bulan tagihan
//   berikutnya, tetapi bagian guru diakui saat uang masuk (bulan
//   pembayaran) dan tidak dihitung lagi bulan berikutnya.
// - Bayar lewat guru (uang dipegang guru): bagian guru/smc diskala sama
//   dari alokasi pembayaran itu; bagian guru tercatat sudah diterima dan
//   bagian SMC jadi potongan, jadi tidak dobel dengan gaji cash-basis.
// - Biaya pendaftaran (kind 'pendaftaran') tidak masuk gaji.
// - Pembayaran tanpa kelas (umum, bukan pendaftaran): bila ada guru
//   tercatat, bagian guru memakai persen umum/owner dari nominalnya;
//   tanpa guru tidak masuk gaji siapa pun. (Form pembayaran selalu
//   mewajibkan kelas terdaftar, jadi ini hanya untuk data lama/seed.)
function cashAllocations() {
  const pays = db.payments
    .filter(x => x.kind !== 'pendaftaran' && Number(x.amount) > 0)
    .sort((a, z) => String(a.date || a.period).localeCompare(String(z.date || z.period)) || String(a.receipt || a.id).localeCompare(String(z.receipt || z.id)));
  const groups = new Map();
  for (const pay of pays) {
    const key = (pay.studentId || '') + '|' + (pay.class || '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(pay);
  }
  const payById = new Map(db.payments.map(x => [x.id, x]));
  const out = [];
  for (const list of groups.values()) {
    const first = list[0];
    const st = db.students.find(x => x.id === first.studentId);
    const segs = st && first.class ? segmentsOf(st, first.class) : [];
    // Pendaftaran tidak ditemukan (murid/kelas sudah dihapus): pakai guru
    // dan kelas yang tercatat di pembayaran supaya uang yang sudah masuk
    // tetap menghasilkan gaji guru yang tercatat.
    const fallbackEnr = first.class ? { class: first.class, teacherId: first.teacherId || null, type: 'reguler', freq: first.freq || 1 } : null;
    const covered = new Map(); // bulan tagihan -> jumlah teralokasi kumulatif
    let cursor = null;
    if (first.class) {
      const since = (segs[0] && segs[0].since) || first.period;
      cursor = since < first.period ? since : first.period;
    }
    // Segmen yang menagih bulan tagihan tertentu (null = bulan itu tidak
    // tertagih untuk kelas ini, mis. setelah pindah kelas).
    const segForBill = m => segs.length ? (segs.find(e => enrInMonth(e, m)) || null) : fallbackEnr;
    const lastBillMonth = segs.length && segs.every(e => e.until) ? segs.map(e => e.until).sort().pop() : null;
    for (const pay of list) {
      const month = pay.period || String(pay.date || '').slice(0, 7);
      let left = Number(pay.amount) || 0;
      const pushAlloc = (billMonth, alloc, teacherAmount, seg, tariff) => {
        const share = seg ? teacherShare(seg) : null;
        const noteParts = [share ? share.note : 'pembayaran umum'];
        if (billMonth && billMonth < month) noteParts.push('pelunasan tunggakan ' + billMonth);
        else if (billMonth && billMonth > month) noteParts.push('pembayaran di muka ' + billMonth);
        else if (billMonth) noteParts.push('tagihan ' + billMonth);
        if (tariff > 0 && alloc < tariff) noteParts.push('dibayar sebagian');
        out.push({
          studentId: pay.studentId, studentName: st ? st.name : '(murid dihapus)', nim: st ? st.nim : '',
          class: pay.class || '(Tanpa kelas)', teacherId: seg ? seg.teacherId : (pay.teacherId || null),
          type: seg ? seg.type : 'reguler', freq: seg ? freqOf(seg) : 1,
          hp: seg ? String(seg.type).startsWith('home_privat') : false,
          tariff: alloc, billTariff: tariff, teacherAmount, schoolAmount: alloc - teacherAmount,
          shareNote: noteParts.join(' · '), month, billMonth: billMonth || month,
          payDate: pay.date || '', receipt: pay.receipt || '', paymentId: pay.id,
          // Bulan uang benar-benar diterima: record bulan depan dari bayar
          // dobel (pairId) diterima pada bulan pasangannya, walau period-nya
          // bulan depan. Dipakai titipan SHU; pengakuan tetap max(month, billMonth).
          receivedMonth: (() => { const pair = pay.pairId ? payById.get(pay.pairId) : null; return pair && pair.period && pair.period < month ? pair.period : month; })(),
          viaTeacherId: (pay.viaTeacherId && pay.viaDestination === 'guru') ? pay.viaTeacherId : null,
        });
      };
      if (!first.class) {
        // Pembayaran umum tanpa kelas: persen umum/owner dari nominal.
        const pct = pay.teacherId && isOwner(pay.teacherId) ? (Number(db.settings.ownerPercent) || 0) : (Number(db.settings.teacherPercent) || 0);
        pushAlloc(month, left, pay.teacherId ? Math.round(left * pct / 100) : 0, null, 0);
        continue;
      }
      while (left > 0) {
        const seg = segForBill(cursor);
        if (!seg) {
          // Bulan ini tidak tertagih untuk kelas ini (jeda antar segmen
          // atau sesudah segmen terakhir ditutup karena pindah kelas).
          const nextSeg = segs.find(e => e.since && e.since > cursor);
          if (nextSeg) { cursor = nextSeg.since; continue; }
          // Kelebihan di luar semua bulan tagihan kelas ini: tidak
          // menghasilkan bagian guru (bukan tagihan siapa pun), tercatat
          // sebagai bagian sekolah supaya uangnya tetap terlihat.
          pushAlloc(cursor, left, 0, enrForMonth(st, first.class, cursor) || fallbackEnr, 0);
          left = 0;
          break;
        }
        const tariff = tariffFor(seg);
        const share = teacherShare(seg);
        const already = covered.get(cursor) || 0;
        const room = tariff - already;
        if (room <= 0) { cursor = NEXT_MONTH(cursor); continue; }
        const alloc = Math.min(left, room);
        const cumAfter = already + alloc;
        const teacherAmount = Math.round(share.amount * cumAfter / tariff) - Math.round(share.amount * already / tariff);
        covered.set(cursor, cumAfter);
        pushAlloc(cursor, alloc, teacherAmount, seg, tariff);
        left -= alloc;
        if (cumAfter >= tariff) cursor = NEXT_MONTH(cursor);
      }
    }
  }
  return out;
}
// ---------- hutang pribadi guru/owner/admin ----------
// Hutang TIDAK mengambil uang kas SMC: sekolah hanya mencatat dan
// memotongkan dari gaji. Potongan mengurangi gaji bersih yang dibayarkan,
// tidak menjadi pemasukan kas/rekening. Sisa hutang dihitung dari catatan
// hutang dikurangi potongan di slip-slip yang masih ada, jadi menghapus
// slip otomatis mengembalikan sisa hutang (tidak dobel potong).
function debtDeducted(debtId) {
  return (db.slips || []).reduce((a, sl) => a + (sl.debtItems || []).filter(x => x.debtId === debtId).reduce((b, x) => b + (Number(x.amount) || 0), 0), 0);
}
function enrichDebt(d) {
  const deducted = debtDeducted(d.id);
  const remaining = Math.max(0, (Number(d.amount) || 0) - deducted);
  const teacher = d.teacherId ? db.teachers.find(t => t.id === d.teacherId) : null;
  return { ...d, sourceWallet: (d.sourceWallet === 'tunai' || d.sourceWallet === 'rekening') ? d.sourceWallet : null, isOwner: !!(teacher && isOwner(teacher.id)), recipientName: d.recipientKind === 'admin' ? 'Admin' : (teacher ? teacher.name : d.recipientName || 'Guru'), nig: teacher ? teacher.nig : '', deducted, remaining, settled: remaining <= 0 };
}
function debtsFor(recipientKind, teacherId) {
  return (db.debts || []).filter(d => recipientKind === 'admin' ? d.recipientKind === 'admin' : (d.recipientKind !== 'admin' && d.teacherId === teacherId))
    .map(enrichDebt).sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id));
}
function debtRemainingFor(recipientKind, teacherId) {
  return debtsFor(recipientKind, teacherId).reduce((a, d) => a + d.remaining, 0);
}
// Alokasikan potongan ke hutang tertua dulu (FIFO), snapshot keterangan +
// sisa sesudah potongan untuk ditampilkan di slip.
function allocateDebt(recipientKind, teacherId, amount) {
  let left = amount; const items = [];
  for (const d of debtsFor(recipientKind, teacherId)) {
    if (left <= 0) break;
    if (d.remaining <= 0) continue;
    const take = Math.min(left, d.remaining);
    items.push({ debtId: d.id, amount: take, note: d.note || '', date: d.date, remainingAfter: d.remaining - take, sourceWallet: d.sourceWallet || null });
    left -= take;
  }
  return items;
}
// Snapshot sisa hutang SESUDAH slip ini dibuat: disimpan di slip
// (debtRemainingAfter + debtRemainingItems) supaya slip yang dibuka ulang
// tidak berubah walau hutang belakangan ditambah/dilunasi/dihapus.
// debtItems = alokasi potongan slip ini (kosong bila potongan 0).
function debtSnapshotAfter(recipientKind, teacherId, debtItems) {
  const taken = new Map();
  (debtItems || []).forEach(x => taken.set(x.debtId, (taken.get(x.debtId) || 0) + (Number(x.amount) || 0)));
  const items = debtsFor(recipientKind, teacherId)
    .map(d => ({ debtId: d.id, note: d.note || '', date: d.date, remaining: Math.max(0, d.remaining - (taken.get(d.id) || 0)), sourceWallet: d.sourceWallet || null }))
    .filter(x => x.remaining > 0);
  return { debtRemainingAfter: items.reduce((a, x) => a + x.remaining, 0), debtRemainingItems: items };
}
function slipNoNum(slip) {
  const m = String(slip.slipNo || '').match(/(\d+)$/);
  return m ? parseInt(m[1], 10) : 0;
}
// Slip lama (sebelum snapshot disimpan): sisa hutang hanya ditampilkan bila
// bisa dihitung pasti dari riwayat sampai slip itu — hutang tercatat
// bertanggal s.d. tanggal bayar slip dikurangi potongan slip-slip penerima
// yang sama sampai slip itu (urutan nomor slip). Setiap ketidakkonsistenan
// (potongan tidak sama dengan rincian alokasinya, hutang alokasi sudah
// terhapus/berubah keterangan/tanggal/jumlahnya dibanding snapshot
// remainingAfter di slip lama, sisa negatif) membuat hasilnya null =
// keterangan tidak ditampilkan, tidak mengarang angka.
function legacyDebtSnapshot(slip) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slip.payDate || '')) return null;
  const recipientKind = slip.recipientKind === 'admin' ? 'admin' : 'guru';
  const debts = (db.debts || []).filter(d => recipientKind === 'admin'
    ? d.recipientKind === 'admin'
    : (d.recipientKind !== 'admin' && d.teacherId === slip.teacherId));
  if (debts.some(d => !/^\d{4}-\d{2}-\d{2}$/.test(d.date || ''))) return null;
  const byId = new Map(debts.map(d => [d.id, d]));
  const slips = (db.slips || [])
    .filter(x => recipientKind === 'admin' ? x.recipientKind === 'admin' : (x.recipientKind !== 'admin' && x.teacherId === slip.teacherId))
    .sort((a, b) => slipNoNum(a) - slipNoNum(b));
  const upto = [];
  for (const x of slips) { upto.push(x); if (x.id === slip.id) break; }
  if (!upto.length || upto[upto.length - 1].id !== slip.id) return null;
  const deductedByDebt = new Map();
  for (const x of upto) {
    const ded = Number(x.debtDeduction) || 0;
    const items = x.debtItems || [];
    if (items.reduce((a, i) => a + (Number(i.amount) || 0), 0) !== ded) return null;
    for (const i of items) {
      const d = byId.get(i.debtId);
      if (!d) return null;
      if ((i.note || '') !== (d.note || '') || (i.date || '') !== (d.date || '')) return null;
      if (d.date > x.payDate) return null;
      if (typeof i.remainingAfter !== 'number') return null;
      deductedByDebt.set(d.id, (deductedByDebt.get(d.id) || 0) + (Number(i.amount) || 0));
      if ((Number(d.amount) || 0) - deductedByDebt.get(d.id) !== i.remainingAfter) return null;
    }
  }
  const items = [];
  for (const d of debts.filter(d => d.date <= slip.payDate).sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id))) {
    const remaining = (Number(d.amount) || 0) - (deductedByDebt.get(d.id) || 0);
    if (remaining < 0) return null;
    if (remaining > 0) items.push({ debtId: d.id, note: d.note || '', date: d.date, remaining });
  }
  return { debtRemainingAfter: items.reduce((a, x) => a + x.remaining, 0), debtRemainingItems: items };
}
// Snapshot tersimpan di slip (slip baru) atau hitungan pasti slip lama;
// null bila slip lama tidak bisa dihitung pasti.
function slipDebtSnapshot(slip) {
  if (typeof slip.debtRemainingAfter === 'number' && Array.isArray(slip.debtRemainingItems)) {
    return { debtRemainingAfter: slip.debtRemainingAfter, debtRemainingItems: slip.debtRemainingItems };
  }
  return legacyDebtSnapshot(slip);
}
function enrichSlip(slip) {
  const snap = slipDebtSnapshot(slip);
  return { ...slip, debtRemainingAfter: snap ? snap.debtRemainingAfter : null, debtRemainingItems: snap ? snap.debtRemainingItems : [] };
}
function payrollForMonth(month) {
  const allocs = cashAllocations().filter(a => a.month === month);
  const sumPart = arr => ({
    basis: arr.reduce((a, b) => a + b.tariff, 0),
    salary: arr.reduce((a, b) => a + b.teacherAmount, 0),
    schoolShare: arr.reduce((a, b) => a + b.schoolAmount, 0),
    studentCount: new Set(arr.map(b => b.studentId + '|' + b.class)).size,
    students: arr,
  });
  const lines = db.teachers.map(t => {
    const mine = allocs.filter(b => b.teacherId === t.id);
    const reg = sumPart(mine.filter(b => !b.hp));
    const hp = sumPart(mine.filter(b => b.hp));
    const via = allocs.filter(a => a.viaTeacherId === t.id);
    const viaReceived = via.reduce((a, x) => a + x.teacherAmount, 0);
    const smcDeduction = via.reduce((a, x) => a + x.schoolAmount, 0);
    const salary = mine.reduce((a, b) => a + b.teacherAmount, 0);
    const school = mine.reduce((a, b) => a + b.schoolAmount, 0);
    const paid = db.slips.filter(s => s.period === month && s.teacherId === t.id).reduce((a, s) => a + s.amount, 0);
    const debtPaid = db.slips.filter(s => s.period === month && s.teacherId === t.id).reduce((a, s) => a + (Number(s.debtDeduction) || 0), 0);
    const debts = debtsFor('guru', t.id);
    return {
      teacherId: t.id, teacherName: t.name, nig: t.nig, classes: t.classes,
      reg, hp,
      studentCount: new Set(mine.map(b => b.studentId + '|' + b.class)).size,
      basis: mine.reduce((a, b) => a + b.tariff, 0), salary, schoolShare: school,
      viaReceived, smcDeduction,
      viaPayments: via.map(a => ({
        receipt: a.receipt, class: a.class, amount: a.tariff,
        teacherShare: a.teacherAmount, schoolShare: a.schoolAmount,
        studentId: a.studentId, studentName: a.studentName, billMonth: a.billMonth, hp: a.hp, type: a.type,
      })),
      paid, debtPaid, debts, debtRemaining: debts.reduce((a, d) => a + d.remaining, 0), remaining: Math.max(0, salary - paid - debtPaid - viaReceived - smcDeduction), students: mine,
    };
  });
  const adminPaid = db.slips.filter(s => s.period === month && s.recipientKind === 'admin').reduce((a, s) => a + s.amount, 0);
  const adminDebtPaid = db.slips.filter(s => s.period === month && s.recipientKind === 'admin').reduce((a, s) => a + (Number(s.debtDeduction) || 0), 0);
  const adminDebts = debtsFor('admin', null);
  const totalSalary = lines.reduce((a, l) => a + l.salary, 0);
  return {
    month, lines,
    admin: { salary: db.settings.adminSalary, paid: adminPaid, debtPaid: adminDebtPaid, debts: adminDebts, debtRemaining: adminDebts.reduce((a, d) => a + d.remaining, 0), remaining: Math.max(0, db.settings.adminSalary - adminPaid - adminDebtPaid) },
    totalSalary, totalRemaining: lines.reduce((a, l) => a + l.remaining, 0),
    totalDue: totalSalary + db.settings.adminSalary,
  };
}
// ---------- Laporan SHU (rumus Oim 2026-12-24) ----------
// SHU kotor bulan M = bagian SMC dari pembagian pembayaran murid yang
// diakui bulan M + biaya pendaftaran diterima bulan M + bunga bank M.
// Pengakuan alokasi FIFO cashAllocations() = max(month pembayaran,
// billMonth): titipan untuk bulan depan masuk SHU bulan yang dibayarkan,
// pelunasan tunggakan masuk bulan uang diterima (cash-basis, sama gaji guru).
// SHU bersih = SHU kotor - semua pengeluaran M (fin.expenseTotal, termasuk
// gaji admin dibayar bersih; gaji guru tidak dikurangi lagi karena bagian
// guru sudah dipisah di awal). Saldo akhir SMC kumulatif dari saldo awal
// Kas+Rekening. Titipan akhir M = alokasi billMonth > M yang uangnya sudah
// diterima s.d. M (receivedMonth <= M; record bulan depan bayar dobel
// diterima bulan pasangannya). Saldo total akhir = saldo akhir + titipan.
// Hutang owner bersumber (sourceWallet) bukan pengeluaran: uang masih di
// owner mengurangi uang yang benar-benar ada, SHU bersih utuh.
function shuForMonth(month, fin) {
  const allocs = cashAllocations();
  const recogOf = a => (a.month > a.billMonth ? a.month : a.billMonth);
  const heldOf = a => !!a.viaTeacherId;
  const regPays = db.payments.filter(x => x.kind === 'pendaftaran');
  const interestOf = m => { const st = statementFor(m); return st && st.interest != null ? st.interest : 0; };
  // Bagian SMC bulan ini + rinciannya.
  const mine = allocs.filter(a => recogOf(a) === month);
  const schoolDetail = {
    current: r2(mine.filter(a => a.billMonth === month && a.receivedMonth >= month).reduce((x, a) => x + a.schoolAmount, 0)),
    arrears: r2(mine.filter(a => a.billMonth < month).reduce((x, a) => x + a.schoolAmount, 0)),
    priorTitipan: r2(mine.filter(a => a.billMonth === month && a.receivedMonth < month).reduce((x, a) => x + a.schoolAmount, 0)),
  };
  const schoolShare = r2(schoolDetail.current + schoolDetail.arrears + schoolDetail.priorTitipan);
  const registration = r2(regPays.filter(x => x.period === month).reduce((x, a) => x + (Number(a.amount) || 0), 0));
  const interest = r2(interestOf(month));
  const gross = r2(schoolShare + registration + interest);
  const expenses = fin.expenseTotal;
  const net = r2(gross - expenses);
  // Kumulatif s.d. akhir M untuk saldo akhir (mulai saldo awal Kas+Rekening).
  const opening = r2(((db.finance && db.finance.openingCash) || 0) + ((db.finance && db.finance.openingBank) || 0));
  const cumSchool = allocs.filter(a => recogOf(a) <= month).reduce((x, a) => x + a.schoolAmount, 0);
  const cumReg = regPays.filter(x => (x.period || '') <= month).reduce((x, a) => x + (Number(a.amount) || 0), 0);
  const cumInterest = Object.keys(db.bankStatements || {}).filter(m => m <= month).reduce((x, m) => x + interestOf(m), 0);
  const feeByMonth = balancesUpTo(month).feeByMonth;
  const cumExpenses = r2(
    db.expenses.filter(e => (e.date || '').slice(0, 7) <= month).reduce((x, e) => x + (Number(e.amount) || 0), 0)
    + db.slips.filter(sl => sl.recipientKind === 'admin' && sl.period <= month).reduce((x, sl) => x + (Number(sl.amount) || 0), 0)
    + Object.keys(db.bankStatements || {}).filter(m => m <= month).reduce((x, m) => { const st = statementFor(m); return x + (st.interestTax || 0) + st.transferFees.reduce((y, t) => y + t.amount, 0); }, 0)
    + Object.values(feeByMonth).reduce((x, v) => x + v, 0));
  const balance = r2(opening + cumSchool + cumReg + cumInterest - cumExpenses);
  const prevBalance = r2(balance - net);
  // Titipan akhir M per murid.
  const titipan = allocs
    .filter(a => a.billMonth > month && a.receivedMonth <= month)
    .map(a => ({
      studentId: a.studentId, studentName: a.studentName, nim: a.nim, class: a.class,
      billMonth: a.billMonth, receivedMonth: a.receivedMonth, amount: r2(a.tariff),
      teacherAmount: r2(a.teacherAmount), schoolAmount: r2(a.schoolAmount),
      viaTeacherId: a.viaTeacherId || null,
    }))
    .sort((a, z) => (a.billMonth + a.studentName + a.class).localeCompare(z.billMonth + z.studentName + z.class));
  const titipanTotal = r2(titipan.reduce((x, a) => x + a.amount, 0));
  const totalBalance = r2(balance + titipanTotal);
  // Uang masih di owner akhir M per owner (hutang bersumber saja).
  const end = monthEndDate(month);
  const sourced = (db.debts || []).filter(d => (d.sourceWallet === 'tunai' || d.sourceWallet === 'rekening') && (d.date || '') <= end);
  const sourcedIds = new Set(sourced.map(d => d.id));
  const deductedByDebt = new Map();
  for (const sl of db.slips.filter(x => (x.payDate || '') <= end)) {
    for (const item of sl.debtItems || []) {
      if (sourcedIds.has(item.debtId)) deductedByDebt.set(item.debtId, (deductedByDebt.get(item.debtId) || 0) + (Number(item.amount) || 0));
    }
  }
  const ownerMap = new Map();
  for (const d of sourced) {
    const t = db.teachers.find(x => x.id === d.teacherId) || {};
    const cur = ownerMap.get(d.teacherId) || { teacherId: d.teacherId, name: t.name || d.recipientName || 'Owner', nig: t.nig || '', amount: 0 };
    cur.amount = r2(cur.amount + (Number(d.amount) || 0) - (deductedByDebt.get(d.id) || 0));
    ownerMap.set(d.teacherId, cur);
  }
  const ownerMoney = [...ownerMap.values()].filter(o => o.amount !== 0).sort((a, z) => a.name.localeCompare(z.name));
  const ownerMoneyTotal = r2(ownerMoney.reduce((x, o) => x + o.amount, 0));
  const actualMoney = r2(totalBalance - ownerMoneyTotal);
  // Rekonsiliasi ke saldo Kas+Rekening sebenarnya (fin.total). Selisih
  // diuraikan apa adanya; sisa tak terjelaskan harus 0 pada data konsisten.
  const teacherCash = r2(allocs.filter(a => !heldOf(a) && a.month <= month && a.billMonth <= month).reduce((x, a) => x + a.teacherAmount, 0));
  const smcHeld = r2(allocs.filter(a => heldOf(a) && recogOf(a) <= month).reduce((x, a) => x + a.schoolAmount, 0)
    + regPays.filter(x => (x.period || '') <= month && x.viaTeacherId && x.viaDestination === 'guru').reduce((x, a) => x + (Number(a.amount) || 0), 0));
  const titipanHeld = r2(allocs.filter(a => heldOf(a) && a.billMonth > month && a.receivedMonth <= month).reduce((x, a) => x + a.tariff, 0));
  // Titipan bayar dobel: uang diterima bulan ini tetapi record kasnya
  // ber-period bulan depan, jadi belum masuk saldo dompet bulan ini.
  const titipanNext = r2(allocs.filter(a => !heldOf(a) && a.billMonth > month && a.receivedMonth <= month && a.month > month).reduce((x, a) => x + a.tariff, 0));
  const diff = r2(fin.total - actualMoney);
  const explained = r2(teacherCash - smcHeld - titipanHeld - titipanNext);
  const ew = fin.expenseByWallet || { rekening: { total: 0, adminGroup: null }, kas: { total: 0 } };
  return {
    month, schoolShare, schoolDetail, registration, interest, gross,
    expenses, expenseRekening: ew.rekening.total, expenseKas: ew.kas.total,
    adminPaid: fin.adminPaid, adminGroup: ew.rekening.adminGroup || null,
    net, prevBalance, balance, titipan, titipanTotal, totalBalance,
    ownerMoney, ownerMoneyTotal, actualMoney,
    reconciliation: {
      tunai: fin.tunai, rekening: fin.rekening, total: fin.total, diff,
      teacherCash, smcHeld, titipanHeld, titipanNext, explained,
      unexplained: r2(diff - explained),
    },
  };
}

// ---------- Laporan Bulanan: komputasi bersama (dipakai layar + unduhan) ----------
// monthlyReportData(month) mengembalikan SATU objek berisi semua 9 bagian
// yang tampil di menu Laporan Bulanan. /api/monthly-report dan
// /api/laporan-bulanan sama-sama memakainya supaya angka unduhan DIJAMIN
// sama dengan angka di layar (tidak ada rumus ganda).
function monthlyReportData(month) {
  const fin = financeForMonth(month);
  const pay = payrollForMonth(month);
  const cashPays = fin.payments.filter(x => !(x.viaTeacherId && x.viaDestination === 'guru'));
  const groupSum = (rows, keyFn) => {
    const m = {};
    for (const r of rows) {
      const k = keyFn(r);
      if (!m[k]) m[k] = { key: k, amount: 0, count: 0 };
      m[k].amount += Number(r.amount) || 0;
      m[k].count += 1;
    }
    return Object.values(m).sort((a, b) => b.amount - a.amount);
  };
  const incomeByClass = groupSum(cashPays, x => x.kind === 'pendaftaran' ? 'Pendaftaran' : (x.class || '(Tanpa kelas)')).map(g => ({ class: g.key, amount: g.amount, count: g.count }));
  if (fin.bankIncome && fin.bankIncome.length) incomeByClass.push({ class: 'Bunga Bank', amount: fin.bankIncome[0].amount, count: 1 });
  const METHOD_LABELS = { tunai: 'Tunai', transfer: 'Transfer', qris: 'QRIS' };
  const incomeByMethod = groupSum(cashPays, x => x.method || 'lainnya').map(g => ({ method: g.key, label: METHOD_LABELS[g.key] || (g.key ? g.key.charAt(0).toUpperCase() + g.key.slice(1) : 'Lainnya'), amount: g.amount, count: g.count }));
  if (fin.bankIncome && fin.bankIncome.length) incomeByMethod.push({ method: 'rekening', label: 'Rekening (bunga bank)', amount: fin.bankIncome[0].amount, count: 1 });
  const expenseByCategory = groupSum(fin.expenses, x => x.category || 'Lainnya').map(g => ({ category: g.key, amount: g.amount, count: g.count }));
  // Murid baru bulan ini: punya enrollment dengan since===month (sekali per murid).
  // Murid baru bulan ini: segmen pertamanya mulai bulan ini. Segmen hasil
  // pindah kelas (transferFrom) bukan murid baru.
  const newStudents = db.students.filter(s => (s.enrollments || []).some(e => e.since === month && !e.transferFrom) && !(s.enrollments || []).some(e => e.since && e.since < month))
    .map(s => ({ id: s.id, nim: s.nim, name: s.name, classes: currentEnrollments(s, month).map(e => e.class) }));
  const activeByClass = {};
  for (const s of db.students.filter(s => s.active)) {
    for (const e of currentEnrollments(s, month)) activeByClass[e.class] = (activeByClass[e.class] || 0) + 1;
  }
  const inactive = db.students.filter(s => !s.active)
    .map(s => ({ id: s.id, nim: s.nim, name: s.name, classes: currentEnrollments(s, month).map(e => e.class) }));
  const attRows = (db.attendance || []).filter(a => (a.date || '').startsWith(month));
  const attendance = { total: attRows.length, Hadir: 0, Izin: 0, Sakit: 0, Alpa: 0, Libur: 0 };
  for (const a of attRows) if (attendance[a.status] !== undefined) attendance[a.status] += 1;
  const payroll = {
    regTotal: pay.lines.reduce((a, l) => a + (l.reg ? l.reg.salary : 0), 0),
    hpTotal: pay.lines.reduce((a, l) => a + (l.hp ? l.hp.salary : 0), 0),
    teacherTotal: pay.totalSalary,
    teacherPaid: pay.lines.reduce((a, l) => a + l.paid, 0),
    teacherDebtPaid: pay.lines.reduce((a, l) => a + (l.debtPaid || 0), 0),
    teacherRemaining: pay.totalRemaining,
    adminSalary: pay.admin.salary, adminPaid: pay.admin.paid, adminDebtPaid: pay.admin.debtPaid || 0, adminRemaining: pay.admin.remaining,
    totalDue: pay.totalDue,
  };
  return {
    month,
    finance: {
      incomeTotal: fin.incomeTotal, incomeTunai: fin.incomeTunai, incomeRek: fin.incomeRek,
      expenseTotal: fin.expenseTotal, expenseTunai: fin.expenseTunai, expenseRek: fin.expenseRek,
      surplus: fin.surplus, total: fin.total, tunai: fin.tunai, rekening: fin.rekening,
      openingCash: fin.openingCash, openingBank: fin.openingBank,
      viaTeacherTotal: fin.viaTeacherTotal, viaTeacherCount: fin.viaTeacherCount, adminPaid: fin.adminPaid,
      bankStatement: fin.bankStatement, expenseByWallet: fin.expenseByWallet,
    },
    incomeByClass, incomeByMethod, expenseByCategory,
    students: {
      newStudents,
      activeByClass: Object.entries(activeByClass).map(([cls, count]) => ({ class: cls, count })).sort((a, b) => b.count - a.count),
      inactive, inactiveNote: 'Data tidak mencatat tanggal murid berhenti, jadi murid nonaktif di sini adalah yang berstatus nonaktif saat ini — tidak bisa dipetakan ke bulan tertentu.',
      activeCount: db.students.filter(s => s.active).length, totalCount: db.students.length,
    },
    attendance, payroll,
    shu: shuForMonth(month, fin),
    arrears: fin.arrears, arrearsTotal: fin.arrearsTotal, arrearsCount: fin.arrearsCount,
    credits: fin.credits, creditTotal: fin.creditTotal,
  };
}
// Tagihan per murid+kelas untuk satu bulan (dipakai halaman Bayar).
// Tiap baris memuat tagihan bulan itu + tunggakan bulan-bulan sebelumnya
// (dari buku besar) + total yang harus dibayar.
function billingForMonth(month) {
  const bills = billsForMonth(month);
  // Baris tunggakan kelas lama: murid yang sudah pindah kelas tidak
  // tertagih kelas lamanya bulan ini, tapi tunggakan kelas lama yang belum
  // lunas tetap tampil di halaman Bayar supaya bisa dilunasi.
  const billed = new Set(bills.map(b => b.studentId + '|' + b.class));
  for (const st of db.students.filter(x => x.active)) {
    for (const cls of studentClasses(st)) {
      if (billed.has(st.id + '|' + cls)) continue;
      const led = ledgerFor(st.id, cls, month);
      if (led.totalRemaining <= 0) continue;
      const seg = enrForMonth(st, cls, month);
      if (!seg) continue;
      bills.push({ studentId: st.id, studentName: st.name, nim: st.nim, phone: st.phone, class: cls, teacherId: seg.teacherId, type: seg.type, freq: freqOf(seg), hp: String(seg.type).startsWith('home_privat'), tariff: 0, teacherAmount: 0, schoolAmount: 0, shareNote: 'tunggakan kelas lama', month, arrearsOnly: true });
    }
  }
  const now = MONTH_NOW();
  return bills.map(b => {
    const led = ledgerFor(b.studentId, b.class, month);
    const cur = led.months.find(x => x.month === month) || { paid: 0, creditApplied: 0, remaining: b.arrearsOnly ? 0 : b.tariff };
    const pays = db.payments.filter(p => p.studentId === b.studentId && p.class === b.class && p.period === month);
    const lastPay = pays.sort((a, z) => z.date.localeCompare(a.date))[0];
    const status = b.arrearsOnly ? 'tunggakan' : (cur.remaining === 0 ? 'lunas' : (month < now ? 'tunggakan' : 'belum'));
    return {
      ...b,
      tariffDiscount: discountedTariffFor({ class: b.class, type: b.type, teacherId: b.teacherId, freq: b.freq }),
      paid: cur.paid, creditApplied: cur.creditApplied, remaining: cur.remaining, status,
      arrears: led.arrears, arrearsMonths: led.arrearsMonths, firstArrearsMonth: led.firstArrearsMonth,
      totalDue: b.arrearsOnly ? led.totalRemaining : led.arrears + cur.remaining,
      availableCredit: led.availableCredit,
      lastPayDate: lastPay ? lastPay.date : null,
      viaTeacher: pays.some(p => p.viaTeacherId),
    };
  });
}
// Validasi lampiran bukti (data URL gambar, maks ~1 MB).
function validProof(proof) {
  if (!proof) return null;
  if (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(String(proof))) return 'Lampiran harus berupa gambar (JPG, PNG, WEBP, atau GIF).';
  if (String(proof).length > 1500000) return 'Ukuran lampiran terlalu besar (maks ~1 MB setelah diperkecil).';
  return null;
}

// ---------- API ----------
async function handleApi(req, res, url) {
  const body = await parseBody(req);
  const p = url.pathname;

  // ----- auth: login -----
  if (p === '/api/login' && req.method === 'POST') {
    const user = db.users.find(u => u.username === (body.username || '').trim());
    const lock = db.loginLocks && db.loginLocks[body.username];
    if (lock && lock.lockedUntil > Date.now()) {
      return send(res, 429, { ok: false, error: 'Terlalu banyak percobaan gagal. Coba lagi setelah 5 menit.' });
    }
    if (!user || !checkSecret(body.password || '', user.passwordHash)) {
      db.loginLocks = db.loginLocks || {};
      const l = db.loginLocks[body.username] || { fails: 0, lockedUntil: 0 };
      l.fails += 1;
      if (l.fails >= 5) { l.lockedUntil = Date.now() + 5 * 60 * 1000; l.fails = 0; }
      db.loginLocks[body.username] = l;
      saveDb(db);
      return send(res, 401, { ok: false, error: 'Username atau password salah.' });
    }
    if (db.loginLocks) delete db.loginLocks[body.username];
    const token = crypto.randomBytes(16).toString('hex');
    db.sessions.push({ token, username: user.username, expires: Date.now() + 30 * 24 * 3600 * 1000 });
    saveDb(db);
    return send(res, 200, { ok: true, user: { username: user.username, name: user.name } },
      { 'Set-Cookie': `smc_demo_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 24 * 3600}` });
  }
  if (p === '/api/logout' && req.method === 'POST') {
    const s = getSession(req);
    if (s) { db.sessions = db.sessions.filter(x => x.token !== s.token); saveDb(db); }
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'smc_demo_session=; HttpOnly; Path=/; Max-Age=0' });
  }
  if (p === '/api/me') {
    const s = getSession(req);
    if (!s) return send(res, 401, { ok: false, error: 'Belum masuk.' });
    const user = db.users.find(u => u.username === s.username);
    return send(res, 200, { ok: true, user: { username: user.username, name: user.name, hasSecurityQuestion: !!user.securityQuestion } });
  }

  // Logo publik (tanpa login): dipakai halaman masuk supaya logo kustom
  // tampil sebelum masuk. Hanya mengembalikan logo, bukan data lain.
  if (p === '/api/public/logo') {
    return send(res, 200, { ok: true, logo: db.settings.logo || null });
  }

  // ----- lupa password (ALUR DIPERBAIKI: kode TIDAK PERNAH ada di tautan) -----
  if (p === '/api/forgot/question' && req.method === 'POST') {
    const username = (body.username || '').trim();
    const user = db.users.find(u => u.username === username);
    if (!user) return send(res, 404, { ok: false, error: 'Username tidak ditemukan.' });
    const st = db.resetStates[username] || {};
    if (st.lastQuestionAt && Date.now() - st.lastQuestionAt < 60 * 1000) {
      return send(res, 429, { ok: false, error: 'Tunggu 1 menit sebelum meminta lagi.' });
    }
    if (!user.securityQuestion) {
      return send(res, 400, { ok: false, error: 'Pertanyaan keamanan belum dibuat. Admin harus membuatnya dulu di Pengaturan saat masih masuk.' });
    }
    st.lastQuestionAt = Date.now();
    db.resetStates[username] = st;
    saveDb(db);
    return send(res, 200, { ok: true, question: user.securityQuestion });
  }
  if (p === '/api/forgot/answer' && req.method === 'POST') {
    const username = (body.username || '').trim();
    const user = db.users.find(u => u.username === username);
    if (!user) return send(res, 404, { ok: false, error: 'Username tidak ditemukan.' });
    const st = db.resetStates[username] || {};
    if (st.answerLockedUntil && st.answerLockedUntil > Date.now()) {
      return send(res, 429, { ok: false, error: 'Jawaban salah 5 kali. Jawaban dikunci 5 menit.' });
    }
    if (!checkSecret((body.answer || '').trim().toLowerCase(), user.securityAnswerHash)) {
      st.wrongAnswers = (st.wrongAnswers || 0) + 1;
      if (st.wrongAnswers >= 5) { st.answerLockedUntil = Date.now() + 5 * 60 * 1000; st.wrongAnswers = 0; }
      db.resetStates[username] = st;
      saveDb(db);
      return send(res, 401, { ok: false, error: `Jawaban salah (${st.wrongAnswers}/5).` });
    }
    st.wrongAnswers = 0;
    st.code = newCode();
    st.codeExpires = Date.now() + 15 * 60 * 1000;
    st.wrongCodes = 0;
    db.resetStates[username] = st;
    saveDb(db);
    // Kode HANYA tampil di layar ini. Tidak dikirim lewat tautan apa pun.
    return send(res, 200, { ok: true, code: st.code, expiresInMinutes: 15 });
  }
  if (p === '/api/forgot/reset' && req.method === 'POST') {
    const username = (body.username || '').trim();
    const user = db.users.find(u => u.username === username);
    if (!user) return send(res, 404, { ok: false, error: 'Username tidak ditemukan.' });
    const st = db.resetStates[username] || {};
    if (!st.code || st.codeExpires < Date.now()) {
      return send(res, 400, { ok: false, error: 'Kode sudah kedaluwarsa. Minta kode baru.' });
    }
    if (String(body.code || '').trim() !== st.code) {
      st.wrongCodes = (st.wrongCodes || 0) + 1;
      if (st.wrongCodes >= 5) { delete st.code; }
      db.resetStates[username] = st;
      saveDb(db);
      return send(res, 401, { ok: false, error: `Kode salah (${st.wrongCodes}/5).` });
    }
    if (!body.newPassword || body.newPassword.length < 6) {
      return send(res, 400, { ok: false, error: 'Password baru minimal 6 karakter.' });
    }
    user.passwordHash = hashSecret(body.newPassword);
    delete db.resetStates[username];
    db.sessions = db.sessions.filter(x => x.username !== username);
    saveDb(db);
    return send(res, 200, { ok: true, message: 'Password berhasil diubah. Silakan masuk dengan password baru.' });
  }

  // ----- butuh login untuk semua rute di bawah -----
  const sess = requireAuth(req, res);
  if (!sess) return;

  if (p === '/api/dashboard') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    const fin = financeForMonth(month);
    const pay = payrollForMonth(month);
    return send(res, 200, {
      ok: true, month,
      studentsActive: db.students.filter(s => s.active).length,
      studentsTotal: db.students.length,
      teachers: db.teachers.length,
      incomeTotal: fin.incomeTotal, expenseTotal: fin.expenseTotal,
      balance: fin.total, tunai: fin.tunai, rekening: fin.rekening,
      openingCash: fin.openingCash, openingBank: fin.openingBank,
      bankFeeAmount: fin.bankFee.amount,
      arrearsTotal: fin.arrearsTotal, arrearsCount: fin.arrearsCount,
      payrollDue: pay.totalDue, payrollRemaining: pay.totalRemaining + pay.admin.remaining,
    });
  }
  // Bootstrap: semua yang dibutuhkan layar pertama dalam SATU permintaan,
  // supaya muat awal lewat tunnel lambat tidak butuh 4-5 round trip berurutan.
  if (p === '/api/bootstrap') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    const s = getSession(req);
    const user = db.users.find(u => u.username === s.username);
    const fin = financeForMonth(month);
    const pay = payrollForMonth(month);
    return send(res, 200, {
      ok: true, month,
      user: { username: user.username, name: user.name, hasSecurityQuestion: !!user.securityQuestion },
      students: db.students, teachers: db.teachers.map(teacherView),
      settings: db.settings, classRules: db.classRules, hpRules: db.hpRules, tariffList: tariffListView(), owners: ownersView(), events: db.events || [],
      dashboard: {
        month,
        studentsActive: db.students.filter(x => x.active).length,
        studentsTotal: db.students.length,
        teachers: db.teachers.length,
        incomeTotal: fin.incomeTotal, expenseTotal: fin.expenseTotal,
        balance: fin.total, tunai: fin.tunai, rekening: fin.rekening,
        openingCash: fin.openingCash, openingBank: fin.openingBank,
        bankFeeAmount: fin.bankFee.amount,
        arrearsTotal: fin.arrearsTotal, arrearsCount: fin.arrearsCount,
        payrollDue: pay.totalDue, payrollRemaining: pay.totalRemaining + pay.admin.remaining,
      },
    });
  }
// Validasi isian guru (seperti aplikasi asli): alamat max 300 karakter,
// catatan max 500 karakter, status hanya aktif/nonaktif.
function validateTeacherFields(body, defaultStatus, defaultIsOwner, defaultGender) {
  const address = (body.address ?? '').toString().trim();
  const notes = (body.notes ?? '').toString().trim();
  if (address.length > 300) return { error: 'Alamat maksimal 300 karakter.' };
  if (notes.length > 500) return { error: 'Catatan maksimal 500 karakter.' };
  const status = body.status === undefined ? defaultStatus : String(body.status);
  if (status !== 'aktif' && status !== 'nonaktif') return { error: 'Status harus Aktif atau Nonaktif.' };
  const isOwner = body.isOwner === undefined ? defaultIsOwner : (body.isOwner === true || body.isOwner === 'true' || body.isOwner === 1);
  const gender = normalizeGender(body.gender === undefined ? defaultGender : body.gender);
  if (gender === null) return { error: 'Jenis kelamin harus Laki-laki atau Perempuan.' };
  return { address, notes, status, isOwner, gender };
}
// Sinkronkan tautan guru-owner di koleksi owners (label "Juga owner" di kartu
// guru dan "Juga mengajar" di kartu owner diturunkan dari koleksi ini).
function syncOwnerLink(teacherId, wantOwner) {
  const linked = isOwner(teacherId);
  if (wantOwner && !linked) {
    db.counters.owner = (db.counters.owner || 0) + 1;
    db.owners.push({ id: 'OW' + db.counters.owner, teacherId });
  } else if (!wantOwner && linked) {
    db.owners = db.owners.filter(o => o.teacherId !== teacherId);
  }
}
  if (p === '/api/teachers' && req.method === 'GET') return send(res, 200, { ok: true, teachers: db.teachers.map(teacherView) });
  if (p === '/api/teachers' && req.method === 'POST') {
    const name = (body.name || '').trim();
    if (!name) return send(res, 400, { ok: false, error: 'Nama guru wajib diisi.' });
    const classes = Array.isArray(body.classes) ? [...new Set(body.classes.filter(c => CLASSES.includes(c)))] : [];
    if (!classes.length) return send(res, 400, { ok: false, error: 'Pilih minimal satu kelas yang diajar.' });
    const v = validateTeacherFields(body, 'aktif', false, '');
    if (v.error) return send(res, 400, { ok: false, error: v.error });
    // NIG otomatis dari counter (tidak dipakai ulang walau guru dihapus).
    const maxNig = db.teachers.reduce((a, t) => Math.max(a, parseInt(String(t.nig).replace(/\D/g, ''), 10) || 0), 0);
    db.counters.teacher = Math.max(db.counters.teacher || 0, maxNig) + 1;
    const t = { id: newId(), nig: 'SMC-G' + String(db.counters.teacher).padStart(3, '0'), name, gender: v.gender, classes, phone: (body.phone || '').trim(), status: v.status, address: v.address, notes: v.notes };
    db.teachers.push(t);
    syncOwnerLink(t.id, v.isOwner);
    saveDb(db);
    return send(res, 200, { ok: true, teacher: teacherView(t) });
  }
  const teacherMatch = p.match(/^\/api\/teachers\/([A-Za-z0-9]+)$/);
  if (teacherMatch) {
    const t = db.teachers.find(x => x.id === teacherMatch[1]);
    if (!t) return send(res, 404, { ok: false, error: 'Guru tidak ditemukan.' });
    if (req.method === 'GET') {
      const students = db.students
        .filter(s => s.enrollments.some(e => e.teacherId === t.id))
        .map(s => ({ id: s.id, nim: s.nim, name: s.name, phone: s.phone, active: s.active, classes: segmentsOf(s).filter(e => e.teacherId === t.id).map(e => ({ class: e.class, type: e.type, freq: freqOf(e), since: e.since || null, until: e.until || null, current: enrInMonth(e, MONTH_NOW()) })) }));
      return send(res, 200, { ok: true, teacher: teacherView(t), students });
    }
    if (req.method === 'PUT') {
      const name = (body.name || '').trim();
      if (!name) return send(res, 400, { ok: false, error: 'Nama guru wajib diisi.' });
      const classes = Array.isArray(body.classes) ? [...new Set(body.classes.filter(c => CLASSES.includes(c)))] : [];
      if (!classes.length) return send(res, 400, { ok: false, error: 'Pilih minimal satu kelas yang diajar.' });
      const v = validateTeacherFields(body, t.status || 'aktif', isOwner(t.id), t.gender || '');
      if (v.error) return send(res, 400, { ok: false, error: v.error });
      const removed = t.classes.filter(c => !classes.includes(c));
      t.name = name;
      t.phone = (body.phone || '').trim();
      t.classes = classes;
      t.status = v.status;
      t.gender = v.gender;
      t.address = v.address;
      t.notes = v.notes;
      syncOwnerLink(t.id, v.isOwner);
      // Bersihkan penugasan yang tidak valid (seperti aplikasi asli): murid
      // yang lesnya di kelas yang tidak lagi diajar guru ini kehilangan
      // pendaftaran kelas itu, begitu pula jadwalnya.
      let cleanedEnrollments = 0, cleanedTemplates = 0;
      if (removed.length) {
        for (const s of db.students) {
          const before = s.enrollments.length;
          s.enrollments = s.enrollments.filter(e => e.until || !(e.teacherId === t.id && removed.includes(e.class)));
          cleanedEnrollments += before - s.enrollments.length;
        }
        const tb = db.templates.length;
        db.templates = db.templates.filter(x => !(x.teacherId === t.id && removed.includes(x.class) && (!x.untilMonth || x.untilMonth >= MONTH_NOW())));
        cleanedTemplates += tb - db.templates.length;
        db.manualSlots = db.manualSlots.filter(x => !(x.teacherId === t.id && removed.includes(x.class) && x.date >= TODAY()));
      }
      saveDb(db);
      return send(res, 200, { ok: true, teacher: teacherView(t), cleanedEnrollments, cleanedTemplates });
    }
    if (req.method === 'DELETE') {
      const taught = db.students.filter(s => s.enrollments.some(e => e.teacherId === t.id)).length;
      db.teachers = db.teachers.filter(x => x.id !== t.id);
      let cleanedEnrollments = 0;
      for (const s of db.students) {
        const before = s.enrollments.length;
        s.enrollments = s.enrollments.filter(e => e.until || e.teacherId !== t.id);
        cleanedEnrollments += before - s.enrollments.length;
      }
      db.templates = db.templates.filter(x => x.teacherId !== t.id || (x.untilMonth && x.untilMonth < MONTH_NOW()));
      db.manualSlots = db.manualSlots.filter(x => x.teacherId !== t.id || x.date < TODAY());
      saveDb(db);
      return send(res, 200, { ok: true, removedStudents: taught, cleanedEnrollments });
    }
  }
  if (p === '/api/settings' && req.method === 'GET') return send(res, 200, { ok: true, settings: db.settings, classRules: db.classRules, hpRules: db.hpRules, tariffList: tariffListView(), owners: ownersView() });
  if (p === '/api/settings' && req.method === 'POST') {
    const name = (body.schoolName || '').trim();
    if (!name) return send(res, 400, { ok: false, error: 'Nama sekolah wajib diisi.' });
    db.settings.schoolName = name;
    if (body.address !== undefined) db.settings.address = String(body.address).trim();
    if (body.email !== undefined) db.settings.email = String(body.email).trim();
    if (body.whatsapp !== undefined) db.settings.whatsapp = String(body.whatsapp).trim();
    saveDb(db);
    return send(res, 200, { ok: true, settings: db.settings });
  }
  // ----- logo web (sidebar/topbar/login saja; disimpan di data demo) -----
  if (p === '/api/settings/logo' && req.method === 'POST') {
    const logo = body.logo;
    if (typeof logo !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(logo)) {
      return send(res, 400, { ok: false, error: 'Logo harus berupa gambar JPG, PNG, WEBP, atau GIF.' });
    }
    if (logo.length > 400000) return send(res, 400, { ok: false, error: 'Ukuran logo terlalu besar (maks ~300KB setelah diperkecil).' });
    db.settings.logo = logo;
    saveDb(db);
    return send(res, 200, { ok: true, logo });
  }
  if (p === '/api/settings/logo' && req.method === 'DELETE') {
    db.settings.logo = null;
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // ----- logo dokumen (nota/Bukti Pembayaran, Slip Gaji, dokumen lain) -----
  // Terpisah dari logo web (settings.logo): mengubah yang satu tidak
  // mengubah yang lain. null = dokumen memakai logo ungu bawaan.
  if (p === '/api/settings/logo-dokumen' && req.method === 'POST') {
    const logo = body.logo;
    if (typeof logo !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(logo)) {
      return send(res, 400, { ok: false, error: 'Logo harus berupa gambar JPG, PNG, WEBP, atau GIF.' });
    }
    if (logo.length > 400000) return send(res, 400, { ok: false, error: 'Ukuran logo terlalu besar (maks ~300KB setelah diperkecil).' });
    db.settings.logoDokumen = logo;
    saveDb(db);
    return send(res, 200, { ok: true, logoDokumen: logo });
  }
  if (p === '/api/settings/logo-dokumen' && req.method === 'DELETE') {
    db.settings.logoDokumen = null;
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // ----- ubah nama ruangan (tulis ulang referensi di template & jadwal) -----
  if (p === '/api/rooms' && req.method === 'PUT') {
    const oldName = (body.oldName || '').trim();
    const newName = (body.newName || '').trim();
    if (!oldName || !newName) return send(res, 400, { ok: false, error: 'Nama ruangan lama dan baru wajib diisi.' });
    if (newName.length > 60) return send(res, 400, { ok: false, error: 'Nama ruangan maksimal 60 karakter.' });
    const rooms = db.settings.rooms || [];
    if (!rooms.includes(oldName)) return send(res, 404, { ok: false, error: 'Ruangan tidak ditemukan.' });
    if (newName !== oldName && rooms.some(r => r.toLowerCase() === newName.toLowerCase())) {
      return send(res, 400, { ok: false, error: `Nama "${newName}" sudah dipakai ruangan lain.` });
    }
    db.settings.rooms = rooms.map(r => r === oldName ? newName : r);
    let updatedTemplates = 0, updatedSlots = 0;
    (db.templates || []).forEach(t => { if (t.room === oldName) { t.room = newName; updatedTemplates++; } });
    (db.manualSlots || []).forEach(s => { if (s.room === oldName) { s.room = newName; updatedSlots++; } });
    saveDb(db);
    return send(res, 200, { ok: true, rooms: db.settings.rooms, updatedTemplates, updatedSlots });
  }
  // ----- owner (tautan manual guru-owner) -----
  if (p === '/api/owners' && req.method === 'GET') return send(res, 200, { ok: true, owners: ownersView() });
  if (p === '/api/owners' && req.method === 'POST') {
    const t = db.teachers.find(x => x.id === body.teacherId);
    if (!t) return send(res, 400, { ok: false, error: 'Guru tidak ditemukan.' });
    if (isOwner(t.id)) return send(res, 400, { ok: false, error: `${t.name} sudah tercatat sebagai owner.` });
    db.counters.owner = (db.counters.owner || 0) + 1;
    const o = { id: 'OW' + db.counters.owner, teacherId: t.id };
    db.owners.push(o);
    saveDb(db);
    return send(res, 200, { ok: true, owner: ownersView().find(x => x.id === o.id) });
  }
  const ownerMatch = p.match(/^\/api\/owners\/([A-Za-z0-9]+)$/);
  if (ownerMatch && req.method === 'DELETE') {
    if (!db.owners.some(o => o.id === ownerMatch[1])) return send(res, 404, { ok: false, error: 'Owner tidak ditemukan.' });
    db.owners = db.owners.filter(o => o.id !== ownerMatch[1]);
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // ----- aturan gaji -----
  function validateClassRuleInput(body, existingId) {
    const cls = body.class;
    if (!CLASSES.includes(cls)) return { error: 'Kelas tidak dikenal.' };
    const teacherIds = Array.isArray(body.teacherIds) ? body.teacherIds : (body.teacherId ? [body.teacherId] : []);
    if (!teacherIds.length) return { error: 'Pilih minimal satu guru.' };
    const teachers = [];
    for (const tid of teacherIds) {
      const t = db.teachers.find(x => x.id === tid);
      if (!t) return { error: 'Guru tidak ditemukan.' };
      if (!t.classes.includes(cls)) return { error: `Guru ${t.name} tidak mengajar kelas ${cls}.` };
      if (db.classRules.some(r => r.class === cls && r.teacherId === tid && r.id !== existingId)) return { error: `Aturan untuk ${t.name} di kelas ${cls} sudah ada.` };
      teachers.push(t);
    }
    const mode = body.mode === 'rupiah' ? 'rupiah' : 'percent';
    const value = Number(body.value);
    if (isNaN(value) || value <= 0) return { error: 'Nilai pembagian harus lebih dari 0.' };
    if (mode === 'percent' && value > 100) return { error: 'Persen tidak boleh lebih dari 100%.' };
    if (mode === 'rupiah') {
      const tariff = lookupTariff(cls, 'reguler', teachers[0].id);
      if (value > tariff) return { error: `Nominal melebihi tarif kelas ${cls} (${RUPIAH(tariff)}).` };
    }
    return { cls, teachers, mode, value };
  }
  function validateHpRuleInput(body, existingId) {
    const cls = body.class;
    if (!CLASSES.includes(cls)) return { error: 'Kelas tidak dikenal.' };
    const teacherIds = Array.isArray(body.teacherIds) ? body.teacherIds : (body.teacherId ? [body.teacherId] : []);
    if (!teacherIds.length) return { error: 'Pilih minimal satu guru.' };
    const location = body.location === 'luar' ? 'luar' : 'dalam';
    const teachers = [];
    for (const tid of teacherIds) {
      const t = db.teachers.find(x => x.id === tid);
      if (!t) return { error: 'Guru tidak ditemukan.' };
      if (!t.classes.includes(cls)) return { error: `Guru ${t.name} tidak mengajar kelas ${cls}.` };
      if (db.hpRules.some(x => x.class === cls && x.teacherId === tid && x.location === location && x.id !== existingId)) return { error: `Aturan Home Privat ${location} kota untuk ${t.name} di kelas ${cls} sudah ada.` };
      teachers.push(t);
    }
    const amount = Number(body.teacherAmount);
    if (isNaN(amount) || amount <= 0) return { error: 'Bagian guru harus lebih dari 0.' };
    const tariff = lookupTariff(cls, location === 'luar' ? 'home_privat_luar_kota' : 'home_privat_dalam_kota', teachers[0].id);
    if (amount > tariff) return { error: `Bagian guru melebihi tarif Home Privat ${location} kota (${RUPIAH(tariff)}).` };
    return { cls, teachers, location, teacherAmount: amount, tariff };
  }
  if (p === '/api/rules' && req.method === 'GET') {
    const withTeacher = (rules) => rules.map(r => ({ ...r, teacherName: (db.teachers.find(t => t.id === r.teacherId) || {}).name || '(guru dihapus)', teacherNig: (db.teachers.find(t => t.id === r.teacherId) || {}).nig || '' }));
    return send(res, 200, { ok: true, classRules: withTeacher(db.classRules), hpRules: withTeacher(db.hpRules) });
  }
  if (p === '/api/rules/class' && req.method === 'POST') {
    const v = validateClassRuleInput(body, null);
    if (v.error) return send(res, 400, { ok: false, error: v.error });
    const created = v.teachers.map(t => ({ id: newId(), class: v.cls, teacherId: t.id, mode: v.mode, value: v.value }));
    db.classRules.push(...created);
    saveDb(db);
    return send(res, 200, { ok: true, rules: created });
  }
  const ruleMatch = p.match(/^\/api\/rules\/class\/([A-Za-z0-9]+)$/);
  if (ruleMatch) {
    const r = db.classRules.find(x => x.id === ruleMatch[1]);
    if (!r) return send(res, 404, { ok: false, error: 'Aturan tidak ditemukan.' });
    if (req.method === 'PUT') {
      const v = validateClassRuleInput({ class: r.class, teacherIds: [r.teacherId], mode: body.mode, value: body.value }, r.id);
      if (v.error) return send(res, 400, { ok: false, error: v.error });
      r.mode = v.mode; r.value = v.value;
      saveDb(db);
      return send(res, 200, { ok: true, rule: r });
    }
    if (req.method === 'DELETE') {
      db.classRules = db.classRules.filter(x => x.id !== r.id);
      saveDb(db);
      return send(res, 200, { ok: true });
    }
  }
  if (p === '/api/rules/hp' && req.method === 'POST') {
    const v = validateHpRuleInput(body, null);
    if (v.error) return send(res, 400, { ok: false, error: v.error });
    const created = v.teachers.map(t => ({ id: newId(), class: v.cls, teacherId: t.id, location: v.location, teacherAmount: v.teacherAmount, tariff: v.tariff }));
    db.hpRules.push(...created);
    saveDb(db);
    return send(res, 200, { ok: true, rules: created });
  }
  const hpRuleMatch = p.match(/^\/api\/rules\/hp\/([A-Za-z0-9]+)$/);
  if (hpRuleMatch) {
    const r = db.hpRules.find(x => x.id === hpRuleMatch[1]);
    if (!r) return send(res, 404, { ok: false, error: 'Aturan tidak ditemukan.' });
    if (req.method === 'PUT') {
      const v = validateHpRuleInput({ class: r.class, teacherIds: [r.teacherId], location: r.location, teacherAmount: body.teacherAmount }, r.id);
      if (v.error) return send(res, 400, { ok: false, error: v.error });
      r.teacherAmount = v.teacherAmount; r.tariff = v.tariff;
      saveDb(db);
      return send(res, 200, { ok: true, rule: r });
    }
    if (req.method === 'DELETE') {
      db.hpRules = db.hpRules.filter(x => x.id !== r.id);
      saveDb(db);
      return send(res, 200, { ok: true });
    }
  }
  // ----- daftar tarif (Butir 5) -----
  // Baris tarif khusus guru yang gurunya dihapus / berhenti mengajar kelas
  // itu TIDAK dihapus otomatis: baris tetap tampil apa adanya (nama guru
  // jadi "(guru dihapus)" / berlabel tidak lagi mengajar) dan tidak crash.
  if (p === '/api/tariffs' && req.method === 'GET') return send(res, 200, { ok: true, tariffs: tariffListView(), discountPercent: db.settings.discountPercent });
  if (p === '/api/tariffs' && req.method === 'POST') {
    const v = validateTariffInput(body, null);
    if (v.error) return send(res, 400, { ok: false, error: v.error });
    const row = { id: newId(), class: v.cls, type: v.type, amount: v.amount, teacherId: v.teacherId };
    db.tariffList.push(row);
    saveDb(db);
    return send(res, 200, { ok: true, tariff: tariffListView().find(x => x.id === row.id) });
  }
  const tariffMatch = p.match(/^\/api\/tariffs\/([A-Za-z0-9]+)$/);
  if (tariffMatch) {
    const r = db.tariffList.find(x => x.id === tariffMatch[1]);
    if (!r) return send(res, 404, { ok: false, error: 'Tarif tidak ditemukan.' });
    if (req.method === 'PUT') {
      const v = validateTariffInput(body, r.id);
      if (v.error) return send(res, 400, { ok: false, error: v.error });
      r.class = v.cls; r.type = v.type; r.amount = v.amount; r.teacherId = v.teacherId;
      saveDb(db);
      return send(res, 200, { ok: true, tariff: tariffListView().find(x => x.id === r.id) });
    }
    if (req.method === 'DELETE') {
      db.tariffList = db.tariffList.filter(x => x.id !== r.id);
      saveDb(db);
      return send(res, 200, { ok: true });
    }
  }
  // ----- tarif & pembagian (Pengaturan) -----
  // Tiap isian opsional: form Tarif baru hanya mengirim discountPercent,
  // form Pembagian Gaji hanya mengirim persen/gaji admin, form lama yang
  // mengirim semuanya tetap jalan. settings.tariffs lama dipertahankan
  // sebagai fallback bila daftar tarif tidak punya baris yang cocok.
  if (p === '/api/settings/pricing' && req.method === 'POST') {
    if (body.tariffs !== undefined) {
      const t = body.tariffs || {};
      const tariffs = {
        regular: Number(t.regular), biola: Number(t.biola),
        hp_dalam: Number(t.hp_dalam), hp_luar: Number(t.hp_luar),
      };
      if (Object.values(tariffs).some(v => isNaN(v) || v <= 0)) return send(res, 400, { ok: false, error: 'Semua tarif harus lebih dari 0.' });
      db.settings.tariffs = tariffs;
    }
    if (body.discountPercent !== undefined) {
      const discountPercent = Number(body.discountPercent);
      if (isNaN(discountPercent) || discountPercent < 0 || discountPercent >= 100) return send(res, 400, { ok: false, error: 'Diskon harus 0–100%.' });
      db.settings.discountPercent = discountPercent;
    }
    if (body.teacherPercent !== undefined) {
      const teacherPercent = Number(body.teacherPercent);
      if (isNaN(teacherPercent) || teacherPercent < 0 || teacherPercent > 100) return send(res, 400, { ok: false, error: 'Persen guru harus 0–100%.' });
      db.settings.teacherPercent = teacherPercent;
    }
    if (body.ownerPercent !== undefined) {
      const ownerPercent = Number(body.ownerPercent);
      if (isNaN(ownerPercent) || ownerPercent < 0 || ownerPercent > 100) return send(res, 400, { ok: false, error: 'Persen owner harus 0–100%.' });
      db.settings.ownerPercent = ownerPercent;
    }
    if (body.adminSalary !== undefined) {
      const adminSalary = Number(body.adminSalary);
      if (isNaN(adminSalary) || adminSalary < 0) return send(res, 400, { ok: false, error: 'Gaji admin harus 0 atau lebih.' });
      db.settings.adminSalary = Math.round(adminSalary);
    }
    if (body.biayaPendaftaran !== undefined) {
      const biayaPendaftaran = Number(body.biayaPendaftaran);
      if (!Number.isInteger(biayaPendaftaran) || biayaPendaftaran < 0) return send(res, 400, { ok: false, error: 'Biaya pendaftaran harus bilangan bulat 0 atau lebih.' });
      db.settings.biayaPendaftaran = biayaPendaftaran;
    }
    saveDb(db);
    return send(res, 200, { ok: true, settings: db.settings, tariffList: tariffListView() });
  }

  // ----- murid -----
  if (p === '/api/students' && req.method === 'GET') {
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const cls = url.searchParams.get('class') || '';
    let list = db.students;
    if (q) {
      const qd = normDigits(q);
      list = list.filter(s => s.name.toLowerCase().includes(q) || (s.nickname || '').toLowerCase().includes(q) || s.nim.toLowerCase().includes(q) || (qd.length >= 3 && normDigits(s.phone).includes(qd)));
    }
    if (cls) list = list.filter(s => currentEnrollments(s).some(e => e.class === cls));
    return send(res, 200, { ok: true, students: list });
  }
  // Validasi pendaftaran kelas: kelas dikenal, satu kelas satu guru, dan
  // guru yang dipilih benar-benar mengajar kelas itu (seperti aplikasi asli).
  // Mengembalikan pesan kesalahan atau null bila valid.
  function validateEnrollments(enrollments) {
    const seen = new Set();
    for (const e of enrollments) {
      if (!CLASSES.includes(e.class)) return `Kelas "${e.class}" tidak dikenal.`;
      if (seen.has(e.class)) return `Kelas ${e.class} hanya boleh dipilih sekali.`;
      seen.add(e.class);
      const t = db.teachers.find(x => x.id === e.teacherId);
      if (!t) return `Guru untuk kelas ${e.class} tidak ditemukan.`;
      if (!(t.classes || []).includes(e.class)) return `${t.name} tidak mengajar kelas ${e.class}. Pilih guru yang mengajar kelas itu.`;
      if (e.freq !== undefined && e.freq !== null && e.freq !== '' && ![1, 2, '1', '2'].includes(e.freq)) return `Frekuensi kelas ${e.class} harus Seminggu 1 kali atau Seminggu 2 kali.`;
    }
    return null;
  }
  // Field tambahan murid (seperti aplikasi asli): orang tua, alamat,
  // tanggal lahir, tanggal bergabung, catatan. Dipakai ekspor/impor.
  function studentExtra(body, cur) {
    const cap = (v, curV, n) => String(v ?? curV ?? '').trim().slice(0, n);
    return {
      nickname: cap(body.nickname, cur && cur.nickname, 60),
      gender: normalizeGender(body.gender === undefined ? (cur && cur.gender) : body.gender),
      parent: cap(body.parent, cur && cur.parent, 120),
      address: cap(body.address, cur && cur.address, 300),
      birthDate: cap(body.birthDate, cur && cur.birthDate, 10),
      joinDate: cap(body.joinDate, cur && cur.joinDate, 10),
      notes: cap(body.notes, cur && cur.notes, 500),
    };
  }
  // Tanggal dari file Excel/CSV → YYYY-MM-DD. Menerima string YYYY-MM-DD,
  // DD/MM/YYYY, dan nomor seri Excel (kolom tanggal di file contoh).
  function excelDateToISO(v) {
    if (v == null || String(v).trim() === '') return '';
    if (typeof v === 'number' && v > 20000 && v < 80000) {
      return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
    }
    const s = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return s;
  }
  if (p === '/api/students' && req.method === 'POST') {
    const name = (body.name || '').trim();
    if (!name) return send(res, 400, { ok: false, error: 'Nama murid wajib diisi.' });
    if (!body.enrollments || !body.enrollments.length) return send(res, 400, { ok: false, error: 'Pilih minimal satu kelas.' });
    const enrErr = validateEnrollments(body.enrollments);
    if (enrErr) return send(res, 400, { ok: false, error: enrErr });
    const extra = studentExtra(body);
    if (extra.gender === null) return send(res, 400, { ok: false, error: 'Jenis kelamin harus Laki-laki atau Perempuan.' });
    db.counters.student += 1;
    const st = {
      id: newId(), nim: 'SMC-' + String(db.counters.student).padStart(4, '0'),
      name, phone: (body.phone || '').trim(), active: body.active !== false,
      ...extra,
      joinDate: (body.joinDate || '').trim() || TODAY(),
      enrollments: body.enrollments.map(e => ({ class: e.class, teacherId: e.teacherId, type: e.type || 'reguler', freq: freqOf(e), since: MONTH_NOW() })),
    };
    db.students.push(st);
    // Biaya administrasi pendaftaran (hanya Tambah Murid manual, bukan
    // impor): dicatat sebagai pemasukan kind 'pendaftaran' — tanpa nomor
    // kwitansi dan tanpa menaikkan counters.payment. Masuk total Keuangan
    // lewat monthFlows (semua payments ber-period bulan itu), tapi class
    // kosong sehingga ledgerFor/billingForMonth/penggajian mengabaikannya.
    // Pengali = jumlah frekuensi semua kelas (total registrasi): 1 kelas
    // seminggu 2 kali = 2x, dua kelas masing-masing 1 kali = 2x, dst.
    // Murid tanpa kelas tetap 1x.
    let regFee = null;
    if (body.chargeRegFee === true) {
      const fee = (db.settings.biayaPendaftaran ?? 100000);
      if (Number(fee) > 0) {
        const method = ['tunai', 'transfer', 'qris', 'lainnya'].includes(body.regFeeMethod) ? body.regFeeMethod : 'tunai';
        const regCount = Math.max(1, st.enrollments.reduce((a, e) => a + freqOf(e), 0));
        regFee = {
          id: newId(), kind: 'pendaftaran', studentId: st.id, class: '', teacherId: null,
          amount: Math.round(Number(fee)) * regCount, regCount, method,
          date: TODAY(), period: MONTH_NOW(),
          description: 'Biaya administrasi pendaftaran — ' + name + (regCount > 1 ? ` (${regCount}× registrasi)` : ''),
          note: '', receipt: null, groupCode: null, pairId: null,
          viaTeacherId: null, viaDestination: null, viaTeacherShare: 0, viaSchoolShare: 0,
          proof: null,
        };
        db.payments.push(regFee);
      }
    }
    saveDb(db);
    return send(res, 200, { ok: true, student: st, regFee });
  }
  // Template & ekspor (harus sebelum /api/students/:id).
  // Format 31 kolom: No, NIM, Nama, Nama Panggilan, Jenis Kelamin, No HP,
  // Orang Tua, Alamat, Tanggal Lahir, Tanggal Bergabung, Status, Kelas,
  // Guru Drum, Guru Vokal, Guru Biola, Guru Gitar, Guru Piano, Guru Bass,
  // Jenis Drum, Jenis Vokal, Jenis Biola, Jenis Gitar, Jenis Piano,
  // Jenis Bass, Frekuensi Drum, Frekuensi Vokal, Frekuensi Biola,
  // Frekuensi Gitar, Frekuensi Piano, Frekuensi Bass, Catatan. Impor
  // membaca berdasarkan NAMA kolom dan mengabaikan kolom No, jadi format
  // lama 25/24/23/22/16 kolom tetap diterima (tanpa kolom Frekuensi =
  // seminggu 1 kali).
  const STUDENT_EXPORT_HEADERS = ['No', 'NIM', 'Nama', 'Nama Panggilan', 'Jenis Kelamin', 'No HP', 'Orang Tua', 'Alamat', 'Tanggal Lahir', 'Tanggal Bergabung', 'Status', 'Kelas', ...CLASSES.map(c => 'Guru ' + c), ...CLASSES.map(c => 'Jenis ' + c), ...CLASSES.map(c => 'Frekuensi ' + c), 'Catatan'];
  const STUDENT_EXPORT_TYPES = STUDENT_EXPORT_HEADERS.map(h => h === 'No' ? 'count' : (h === 'Status' || h === 'Jenis Kelamin' || h.startsWith('Tanggal') || h.startsWith('Frekuensi')) ? 'center' : 'text');
  const STUDENT_EXPORT_WIDTHS = [7, 14, 26, 17, 15, 17, 21, 30, 15, 17, 12, 22, ...CLASSES.map(() => 17), ...CLASSES.map(() => 24), ...CLASSES.map(() => 19), 30];
  function studentExportRow(s, index) {
    const teacherFor = cls => {
      const e = currentEnrollments(s).find(x => x.class === cls);
      if (!e) return '';
      return (db.teachers.find(t => t.id === e.teacherId) || {}).name || '';
    };
    const typeFor = cls => {
      const e = currentEnrollments(s).find(x => x.class === cls);
      if (!e) return '';
      return e.type === 'home_privat_dalam_kota' ? 'Home Privat Dalam Kota' : e.type === 'home_privat_luar_kota' ? 'Home Privat Luar Kota' : 'Reguler';
    };
    const freqFor = cls => {
      const e = currentEnrollments(s).find(x => x.class === cls);
      if (!e) return '';
      return freqOf(e) === 2 ? 'Seminggu 2 kali' : 'Seminggu 1 kali';
    };
    return [
      index + 1, s.nim, s.name, s.nickname || '', s.gender || '', s.phone || '', s.parent || '', s.address || '',
      s.birthDate || '', s.joinDate || '', s.active ? 'Aktif' : 'Nonaktif',
      currentEnrollments(s).map(e => e.class).join(', '),
      ...CLASSES.map(teacherFor),
      ...CLASSES.map(typeFor),
      ...CLASSES.map(freqFor),
      s.notes || '',
    ];
  }
  if (p === '/api/students/template') {
    const petunjuk = [
      ['PETUNJUK IMPORT MURID'],
      ['Isi satu murid per baris pada sheet "Murid". Template ini sudah bernomor urut sampai 1.000 baris; dua baris contoh di atas boleh dihapus atau ditimpa.'],
      ['HANYA kolom Nama yang wajib diisi. Kolom lain boleh dikosongkan dulu dan dilengkapi kemudian lewat menu Murid di web.'],
      ['Kolom No hanya nomor urut baris supaya enak dilihat; saat impor kolom ini diabaikan.'],
      ['Kolom NIM dikosongkan saja; NIM dibuat otomatis berurutan oleh web saat file diunggah. Bila NIM diisi, NIM itu dipakai apa adanya dan ditolak per baris bila sudah dipakai murid lain.'],
      ['Kolom pilihan bisa DIKLIK (dropdown), tidak perlu mengetik: Jenis Kelamin (Laki-laki/Perempuan), Status (Aktif/Nonaktif), Kelas, Guru per kelas, Jenis per kelas (Reguler/Home Privat Dalam Kota/Home Privat Luar Kota), dan Frekuensi per kelas (Seminggu 1 kali/Seminggu 2 kali).'],
      ['Kolom Kelas: klik satu kelas, atau ketik beberapa kelas dipisah koma untuk murid multi-kelas, mis. "Piano, Gitar". Kelas boleh dikosongkan; murid tetap dibuat dan kelasnya bisa dipilih kemudian di web.'],
      ['Kolom Guru Drum / Guru Vokal / dst.: klik nama guru pengajar kelas itu, atau ketik NIG (mis. SMC-G001). Boleh dikosongkan; bila kelasnya terisi, guru pertama pengajar kelas itu yang dipakai dan bisa diganti di web.'],
      ['Kolom Jenis per kelas (mis. "Jenis Piano"): klik pilihannya. Kosong = Reguler.'],
      ['Kolom Frekuensi per kelas (mis. "Frekuensi Piano"): klik Seminggu 1 kali (4 pertemuan/bulan, tarif normal) atau Seminggu 2 kali (8 pertemuan/bulan, tagihan tarif x2). Kosong = Seminggu 1 kali.'],
      ['Kolom Status: klik Aktif atau Nonaktif. Kosong = Aktif.'],
      ['Kolom Tanggal Lahir / Tanggal Bergabung: format YYYY-MM-DD (mis. 2015-06-12). Boleh dikosongkan; Tanggal Bergabung kosong dianggap hari ini.'],
      ['Baris yang salah dilaporkan per nomor baris dan tidak menghentikan baris lain.'],
    ];
    const rows = [
      [1, '', 'Contoh Murid', 'Contoh', 'Perempuan', '081200099001', 'Budi Santoso', 'Jl. Melati No. 1', '2015-06-12', '2026-01-05', 'Aktif', 'Piano', '', '', '', '', 'Fonso', '', '', '', '', '', 'Reguler', '', '', '', '', '', 'Seminggu 1 kali', '', ''],
      [2, '', 'Contoh Murid Dua', '', 'Laki-laki', '081200099002', '', '', '', '', 'Aktif', 'Gitar, Piano', '', '', '', 'Ary Pran', 'Fonso', '', '', '', '', 'Reguler', 'Reguler', '', '', '', '', 'Seminggu 2 kali', 'Seminggu 1 kali', '', ''],
    ];
    for (let i = 3; i <= 1000; i++) {
      const blank = Array(STUDENT_EXPORT_HEADERS.length).fill('');
      blank[0] = i;
      rows.push(blank);
    }
    const colLetter = i => { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }; // A..AE (31 kolom)
    const colOf = header => colLetter(STUDENT_EXPORT_HEADERS.indexOf(header));
    const rangeOf = header => `${colOf(header)}2:${colOf(header)}1001`;
    const validations = [
      { range: rangeOf('Jenis Kelamin'), values: ['Laki-laki', 'Perempuan'] },
      { range: rangeOf('Status'), values: ['Aktif', 'Nonaktif'] },
      {
        range: rangeOf('Kelas'), values: CLASSES,
        promptTitle: 'Pilih kelas',
        prompt: 'Klik satu kelas, atau ketik beberapa kelas dipisah koma (mis. Piano, Gitar). Boleh dikosongkan.',
      },
      ...CLASSES.map(c => ({
        range: rangeOf('Guru ' + c),
        values: db.teachers.filter(t => (t.classes || []).includes(c)).map(t => t.name),
      })),
      ...CLASSES.map(c => ({
        range: rangeOf('Jenis ' + c),
        values: ['Reguler', 'Home Privat Dalam Kota', 'Home Privat Luar Kota'],
      })),
      ...CLASSES.map(c => ({
        range: rangeOf('Frekuensi ' + c),
        values: ['Seminggu 1 kali', 'Seminggu 2 kali'],
      })),
    ];
    const buf = await buildStyledXlsx([
      { name: 'Petunjuk', title: petunjuk[0][0], widths: [118], blocks: [{ rows: petunjuk.slice(1), types: ['text'], plain: true }] },
      { name: 'Murid', autofilter: true, widths: STUDENT_EXPORT_WIDTHS, validations, blocks: [{ headers: STUDENT_EXPORT_HEADERS, types: STUDENT_EXPORT_TYPES, rows }] },
    ]);
    res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="template-murid-smc.xlsx"' });
    return res.end(buf);
  }
  if (p === '/api/students/export') {
    const fmt = (url.searchParams.get('format') || 'xlsx').toLowerCase();
    const rows = [STUDENT_EXPORT_HEADERS];
    db.students.forEach((s, i) => rows.push(studentExportRow(s, i)));
    if (fmt === 'csv') {
      const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="murid-smc.csv"' });
      return res.end('\ufeff' + csv);
    }
    const buf = await buildStyledXlsx([
      { name: 'Murid', autofilter: true, widths: STUDENT_EXPORT_WIDTHS, blocks: [{ headers: STUDENT_EXPORT_HEADERS, types: STUDENT_EXPORT_TYPES, rows: rows.slice(1) }] },
    ]);
    res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="murid-smc.xlsx"' });
    return res.end(buf);
  }
  if (p === '/api/students/import' && req.method === 'POST') {
    const filename = String(body.filename || '');
    const b64 = String(body.dataBase64 || '');
    if (!b64) return send(res, 400, { ok: false, error: 'Tidak ada file yang dikirim.' });
    const buf = Buffer.from(b64.replace(/^data:[^;]+;base64,/, ''), 'base64');
    let rows = [];
    try {
      if (/\.csv$/i.test(filename)) {
        const text = buf.toString('utf8').replace(/^\ufeff/, '');
        rows = text.split(/\r?\n/).filter(l => l.trim()).map(l => {
          const out = []; let cur = '', inQ = false;
          for (const ch of l) {
            if (ch === '"') inQ = !inQ;
            else if (ch === ',' && !inQ) { out.push(cur); cur = ''; }
            else cur += ch;
          }
          out.push(cur);
          return out.map(c => c.trim());
        });
      } else {
        const wb = XLSX.read(buf, { type: 'buffer' });
        const ws = wb.Sheets['Murid'] || wb.Sheets[wb.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      }
    } catch (e) {
      return send(res, 400, { ok: false, error: 'File tidak bisa dibaca. Pastikan format .xlsx atau .csv.' });
    }
    if (!rows.length) return send(res, 400, { ok: false, error: 'File kosong.' });
    const header = rows[0].map(h => String(h).replace(/^\ufeff/, '').toLowerCase().trim());
    const ci = name => header.findIndex(h => h.includes(name));
    const exact = name => header.findIndex(h => h === name);
    const iNo = exact('no') >= 0 ? exact('no') : exact('nomor');
    const iNim = exact('nim') >= 0 ? exact('nim') : exact('nomor induk');
    const iName = exact('nama'), iNickname = exact('nama panggilan'), iGender = exact('jenis kelamin'), iPhone = header.findIndex(h => h.includes('hp') || h.includes('telepon') || h.includes('wa'));
    const iClass = exact('kelas') >= 0 ? exact('kelas') : header.findIndex(h => h.startsWith('kelas'));
    const iStatus = ci('status');
    const iParent = ci('orang tua'), iAddress = ci('alamat'), iNotes = ci('catatan') >= 0 ? ci('catatan') : ci('keterangan');
    const iBirth = ci('tanggal lahir'), iJoin = ci('tanggal bergabung');
    // Guru, Jenis & Frekuensi per kelas (format aplikasi asli: "Guru Drum",
    // "Jenis Piano", "Frekuensi Piano", dst.); fallback kolom tunggal lama
    // "Guru"/"Jenis"/"Frekuensi". Format lama tanpa kolom Frekuensi tetap
    // diterima: kosong = seminggu 1 kali.
    const iTeacherByClass = {}, iTypeByClass = {}, iFreqByClass = {};
    for (const c of CLASSES) {
      const lc = c.toLowerCase();
      iTeacherByClass[c] = exact('guru ' + lc);
      iTypeByClass[c] = exact('jenis ' + lc);
      iFreqByClass[c] = exact('frekuensi ' + lc);
    }
    const iTeacher = exact('guru'), iType = exact('jenis'), iFreq = exact('frekuensi');
    if (iName < 0) return send(res, 400, { ok: false, error: 'Kolom Nama wajib ada di file.' });
    const typeMap = { 'reguler': 'reguler', 'regular': 'reguler', 'home privat dalam kota': 'home_privat_dalam_kota', 'dalam kota': 'home_privat_dalam_kota', 'home privat luar kota': 'home_privat_luar_kota', 'luar kota': 'home_privat_luar_kota' };
    const freqMap = { '': 1, '1': 1, '1x': 1, '1 kali': 1, 'seminggu 1 kali': 1, 'seminggu sekali': 1, 'sekali seminggu': 1, '2': 2, '2x': 2, '2 kali': 2, 'seminggu 2 kali': 2, 'seminggu dua kali': 2, 'dua kali seminggu': 2 };
    const dateOk = v => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v);
    // NIM terisi dihormati; NIM kosong diberi nomor otomatis berikutnya.
    // Semua NIM terisi di file dicadangkan dulu supaya nomor otomatis
    // tidak menabrak NIM terisi di baris bawahnya.
    const cleanNim = v => {
      const t = String(v ?? '').trim().toUpperCase();
      if (!t || t === '-' || t.includes('KOSONG') || t.includes('OTOMATIS')) return '';
      return t.slice(0, 40);
    };
    const existingNims = new Set(db.students.map(s => String(s.nim || '').trim().toUpperCase()).filter(Boolean));
    const reservedNims = new Set();
    if (iNim >= 0) for (let r = 1; r < rows.length; r++) {
      const nim = cleanNim(rows[r] && rows[r][iNim]);
      if (nim) reservedNims.add(nim);
    }
    const createdNims = new Set();
    const nims = [];
    let created = 0;
    const errors = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const lineNo = r + 1;
      // Baris kosong dilewati; kolom No (nomor urut template) diabaikan,
      // jadi baris bernomor yang belum diisi tidak jadi error.
      if (!row || row.every((c, i) => i === iNo || String(c ?? '').trim() === '')) continue;
      const name = String(row[iName] || '').trim();
      if (!name) { errors.push({ row: lineNo, message: 'Nama kosong.' }); continue; }
      const birthDate = excelDateToISO(iBirth >= 0 ? row[iBirth] : '');
      const joinDate = excelDateToISO(iJoin >= 0 ? row[iJoin] : '');
      if (!dateOk(birthDate)) { errors.push({ row: lineNo, message: `Tanggal lahir "${row[iBirth]}" harus berformat YYYY-MM-DD.` }); continue; }
      if (!dateOk(joinDate)) { errors.push({ row: lineNo, message: `Tanggal bergabung "${row[iJoin]}" harus berformat YYYY-MM-DD.` }); continue; }
      const gender = normalizeGender(iGender >= 0 ? row[iGender] : '');
      if (gender === null) { errors.push({ row: lineNo, message: `Jenis Kelamin "${row[iGender]}" tidak dikenal (pilih Laki-laki atau Perempuan).` }); continue; }
      const statusText = iStatus >= 0 ? String(row[iStatus] || '').trim().toLowerCase() : '';
      if (statusText && !['aktif', 'nonaktif', 'active', 'inactive'].includes(statusText)) {
        errors.push({ row: lineNo, message: `Status "${row[iStatus]}" tidak dikenal (pilih Aktif atau Nonaktif).` });
        continue;
      }
      const filledNim = iNim >= 0 ? cleanNim(row[iNim]) : '';
      if (filledNim && (existingNims.has(filledNim) || createdNims.has(filledNim))) {
        errors.push({ row: lineNo, message: `NIM ${filledNim} sudah dipakai murid lain.` });
        continue;
      }
      // Kelas boleh kosong (dilengkapi di web). Bila Kelas kosong tetapi
      // kolom Guru/Jenis per kelas terisi, kelasnya disimpulkan dari sana.
      const classByLower = Object.fromEntries(CLASSES.map(c => [c.toLowerCase(), c]));
      let classes = iClass >= 0
        ? String(row[iClass] || '').split(/[,;/]/).map(s => s.trim()).filter(Boolean)
        : [];
      const unknownClass = classes.find(c => !classByLower[c.toLowerCase()]);
      if (unknownClass) { errors.push({ row: lineNo, message: `Kelas "${unknownClass}" tidak dikenal.` }); continue; }
      classes = [...new Set(classes.map(c => classByLower[c.toLowerCase()]))];
      if (!classes.length) {
        classes = CLASSES.filter(c =>
          (iTeacherByClass[c] >= 0 && String(row[iTeacherByClass[c]] || '').trim()) ||
          (iTypeByClass[c] >= 0 && String(row[iTypeByClass[c]] || '').trim()) ||
          (iFreqByClass[c] >= 0 && String(row[iFreqByClass[c]] || '').trim()));
      }
      const teacherCells = iTeacher >= 0 ? String(row[iTeacher] || '').split(',').map(s => s.trim()) : [];
      const typeCells = iType >= 0 ? String(row[iType] || '').split(',').map(s => s.trim().toLowerCase()) : [];
      const freqCells = iFreq >= 0 ? String(row[iFreq] || '').split(',').map(s => s.trim().toLowerCase()) : [];
      const enrollments = [];
      let bad = null;
      for (let k = 0; k < classes.length; k++) {
        const cls = classes[k];
        // Guru: kolom per kelas ("Guru Drum") didahulukan, lalu kolom
        // tunggal lama. Kosong = guru pertama yang mengajar kelas itu.
        const tKey = (iTeacherByClass[cls] >= 0 ? String(row[iTeacherByClass[cls]] || '').trim() : '') || teacherCells[k] || '';
        let teacher;
        if (!tKey) teacher = db.teachers.find(t => (t.classes || []).includes(cls));
        else teacher = db.teachers.find(t => t.nig.toLowerCase() === tKey.toLowerCase() || t.name.toLowerCase() === tKey.toLowerCase());
        if (!teacher) { bad = `Guru "${tKey || '(kosong)'}" untuk kelas ${cls} tidak ditemukan (pilih nama guru atau isi NIG).`; break; }
        if (!teacher.classes.includes(cls)) { bad = `Guru ${teacher.name} tidak mengajar kelas ${cls}.`; break; }
        const typeCell = (iTypeByClass[cls] >= 0 ? String(row[iTypeByClass[cls]] || '').trim().toLowerCase() : '') || typeCells[k] || '';
        if (typeCell && !typeMap[typeCell]) { bad = `Jenis les "${typeCell}" untuk kelas ${cls} tidak dikenal (pilih Reguler, Home Privat Dalam Kota, atau Home Privat Luar Kota).`; break; }
        const freqCell = (iFreqByClass[cls] >= 0 ? String(row[iFreqByClass[cls]] || '').trim().toLowerCase() : '') || freqCells[k] || '';
        if (!(freqCell in freqMap)) { bad = `Frekuensi "${freqCell}" untuk kelas ${cls} tidak dikenal (pilih Seminggu 1 kali atau Seminggu 2 kali).`; break; }
        enrollments.push({ class: cls, teacherId: teacher.id, type: typeMap[typeCell] || 'reguler', freq: freqMap[freqCell], since: (joinDate || MONTH_NOW()).slice(0, 7) });
      }
      if (bad) { errors.push({ row: lineNo, message: bad }); continue; }
      let nim = filledNim;
      if (!nim) {
        do {
          db.counters.student += 1;
          nim = 'SMC-' + String(db.counters.student).padStart(4, '0');
        } while (existingNims.has(nim) || reservedNims.has(nim) || createdNims.has(nim));
      } else {
        const m = nim.match(/^SMC-(\d+)$/);
        if (m) db.counters.student = Math.max(db.counters.student, parseInt(m[1], 10));
      }
      let phone = iPhone >= 0 ? String(row[iPhone] || '').trim() : '';
      if (/^8\d{8,}$/.test(phone.replace(/\D/g, ''))) phone = '0' + phone.replace(/\D/g, '');
      db.students.push({
        id: newId(), nim,
        name, nickname: iNickname >= 0 ? String(row[iNickname] || '').trim().slice(0, 60) : '', gender, phone,
        parent: iParent >= 0 ? String(row[iParent] || '').trim().slice(0, 120) : '',
        address: iAddress >= 0 ? String(row[iAddress] || '').trim().slice(0, 300) : '',
        birthDate, joinDate: joinDate || TODAY(),
        notes: iNotes >= 0 ? String(row[iNotes] || '').trim().slice(0, 500) : '',
        active: statusText !== 'nonaktif' && statusText !== 'inactive',
        enrollments,
      });
      createdNims.add(nim);
      nims.push(nim);
      created += 1;
    }
    saveDb(db);
    return send(res, 200, { ok: true, created, errors, nims });
  }
  // Murid yang perlu tindak lanjut: nonaktif, atau tidak pernah hadir & belum bayar > 1 bulan.
  if (p === '/api/students/followup') {
    const now = MONTH_NOW();
    const out = [];
    for (const st of db.students) {
      const reasons = [];
      if (!st.active) reasons.push('Murid nonaktif');
      const everAttended = db.attendance.some(a => a.studentId === st.id && a.status === 'Hadir');
      // Biaya pendaftaran TIDAK dihitung dari "pernah bayar" — murid yang
      // baru membayar biaya pendaftaran saja belum membayar SPP.
      const everPaid = db.payments.some(x => x.studentId === st.id && x.kind !== 'pendaftaran');
      // Tunggakan dihitung langsung dari buku besar per kelas (ledgerFor),
      // bukan dari billingForMonth — tagihan bulanan hanya mencakup murid
      // aktif, padahal murid nonaktif di tab ini pun bisa menunggak.
      const ledgers = studentClasses(st).map(cls => ledgerFor(st.id, cls, now));
      if (!everAttended && !everPaid && st.active) {
        // Belum bayar lebih dari 1 bulan = ada tunggakan dari bulan lewat.
        if (ledgers.some(l => l.arrears > 0)) reasons.push('Belum pernah hadir dan belum bayar lebih dari 1 bulan');
      }
      if (!reasons.length) continue;
      const arrearsMonths = Math.max(0, ...ledgers.map(l => l.arrearsMonths));
      const firstArrearsMonth = ledgers.map(l => l.firstArrearsMonth).filter(Boolean).sort()[0] || null;
      out.push({ student: st, reasons, remaining: ledgers.reduce((a, l) => a + l.totalRemaining, 0), arrearsMonths, firstArrearsMonth });
    }
    return send(res, 200, { ok: true, items: out });
  }
  // Detail murid lengkap (seperti aplikasi asli): data murid + tagihan/
  // tunggakan per kelas, sisa pertemuan, riwayat pembayaran dan riwayat
  // absensi — keduanya terbaru dulu.
  const stuHistMatch = p.match(/^\/api\/students\/([A-Za-z0-9]+)\/history$/);
  if (stuHistMatch && req.method === 'GET') {
    const st = db.students.find(s => s.id === stuHistMatch[1]);
    if (!st) return send(res, 404, { ok: false, error: 'Murid tidak ditemukan.' });
    const month = url.searchParams.get('month') || MONTH_NOW();
    const billing = billingForMonth(month).filter(b => b.studentId === st.id);
    const meetings = studentClasses(st).map(cls => meetingsFor(st.id, cls, month)).filter(Boolean);
    // Riwayat pembayaran murid: biaya pendaftaran disaring — bukan
    // pembayaran SPP dan tidak punya kwitansi/kelas, jadi tampil aneh di
    // sini (muncul di Keuangan & Laporan Bulanan sebagai pemasukan).
    const payments = db.payments.filter(x => x.studentId === st.id && x.kind !== 'pendaftaran')
      .sort((a, b) => (b.date + b.receipt).localeCompare(a.date + a.receipt))
      .map(x => ({ ...x, teacherName: (db.teachers.find(t => t.id === x.teacherId) || {}).name || '', hasProof: !!x.proof }));
    const attendance = db.attendance.filter(a => a.studentId === st.id)
      .sort((a, b) => (b.date + (b.slotKey || '')).localeCompare(a.date + (a.slotKey || '')))
      .map(a => {
        const slot = a.slotKey ? slotByKey(a.slotKey) : null;
        const klass = a.class || (slot && slot.class) || '';
        const enr = enrForMonth(st, klass, String(a.date || '').slice(0, 7));
        const teacher = enr ? (db.teachers.find(t => t.id === enr.teacherId) || {}) : {};
        return { ...a, class: klass, teacherName: teacher.name || '', time: slot ? slot.time : null, manual: !a.slotKey };
      });
    return send(res, 200, {
      ok: true, month,
      student: { ...st, enrollments: segmentsOf(st).map(e => ({ ...e, teacherName: (db.teachers.find(t => t.id === e.teacherId) || {}).name || '', status: e.until && e.until < MONTH_NOW() ? 'selesai' : (e.since && e.since > MONTH_NOW() ? 'terjadwal' : 'aktif') })) },
      billing, meetings, payments, attendance,
    });
  }
  // Pindah Kelas: menutup segmen kelas lama dan membuka segmen kelas baru
  // mulai bulan berlaku. Murid/NIM sama; riwayat pembayaran, absensi, dan
  // jadwal lama tidak dihapus; biaya pendaftaran tidak dikenakan lagi.
  // Aturan bulan berlaku yang aman: tidak boleh di masa lalu, harus sesudah
  // bulan mulai kelas lama, dan ditolak bila sudah ada pembayaran kelas
  // lama yang teralokasi ke bulan >= bulan berlaku atau absensi kelas lama
  // di bulan >= bulan berlaku, supaya bulan yang sudah tertagih/terbayar
  // tidak berubah. Template mingguan kelas lama dibatasi sampai bulan
  // sebelum pindah; jadwal harian manual kelas lama mulai bulan berlaku
  // yang belum ada absensinya dihapus (jadwal mendatang, bukan riwayat).
  const transferMatch = p.match(/^\/api\/students\/([A-Za-z0-9]+)\/transfer$/);
  if (transferMatch && req.method === 'POST') {
    const st = db.students.find(s => s.id === transferMatch[1]);
    if (!st) return send(res, 404, { ok: false, error: 'Murid tidak ditemukan.' });
    const fromClass = String(body.fromClass || '');
    const toClass = String(body.toClass || '');
    const eff = String(body.effectiveMonth || '');
    const now = MONTH_NOW();
    if (!CLASSES.includes(fromClass) || !CLASSES.includes(toClass)) return send(res, 400, { ok: false, error: 'Kelas tidak dikenal.' });
    if (toClass === fromClass) return send(res, 400, { ok: false, error: 'Kelas baru harus berbeda dari kelas lama.' });
    if (!isMonthStr(eff)) return send(res, 400, { ok: false, error: 'Bulan mulai berlaku harus berformat YYYY-MM.' });
    if (eff < now) return send(res, 400, { ok: false, error: `Bulan mulai berlaku tidak boleh di masa lalu (sekarang ${now}), supaya bulan yang sudah tertagih tidak berubah.` });
    const old = openEnrollments(st).find(e => e.class === fromClass);
    if (!old) return send(res, 400, { ok: false, error: `${st.name} tidak sedang mengambil kelas ${fromClass}, jadi tidak bisa dipindah dari kelas itu.` });
    if (old.since && eff <= old.since) return send(res, 400, { ok: false, error: `Bulan mulai berlaku harus sesudah bulan mulai kelas ${fromClass} (${old.since}).` });
    const teacher = db.teachers.find(t => t.id === body.teacherId);
    if (!teacher || !(teacher.classes || []).includes(toClass)) return send(res, 400, { ok: false, error: `Guru yang dipilih tidak mengajar kelas ${toClass}.` });
    if (segmentsOf(st, toClass).some(e => !e.until || e.until >= eff)) return send(res, 400, { ok: false, error: `${st.name} sudah mengambil kelas ${toClass} pada periode itu, jadi kelas itu tidak bisa jadi tujuan pindah.` });
    const allocated = cashAllocations().filter(a => a.studentId === st.id && a.class === fromClass && a.billMonth >= eff && a.billTariff > 0);
    if (allocated.length) return send(res, 400, { ok: false, error: `Sudah ada pembayaran kelas ${fromClass} yang teralokasi ke bulan ${allocated[0].billMonth}. Pilih bulan berlaku sesudah bulan itu supaya pembayaran yang sudah masuk tidak berubah.` });
    const futureAtt = db.attendance.find(a => a.studentId === st.id && a.class === fromClass && String(a.date || '').slice(0, 7) >= eff);
    if (futureAtt) return send(res, 400, { ok: false, error: `Sudah ada absensi kelas ${fromClass} pada ${futureAtt.date}. Pilih bulan berlaku sesudah tanggal itu.` });
    const lastOld = PREV_MONTH(eff);
    old.until = lastOld;
    st.enrollments.push({ class: toClass, teacherId: teacher.id, type: ['reguler','home_privat_dalam_kota','home_privat_luar_kota'].includes(body.type) ? body.type : 'reguler', freq: freqOf(body), since: eff, until: null, transferFrom: fromClass });
    let templatesStopped = 0;
    for (const t of db.templates) {
      if (t.studentId === st.id && t.class === fromClass && (!t.untilMonth || t.untilMonth > lastOld)) { t.untilMonth = lastOld; templatesStopped++; }
    }
    const beforeSlots = db.manualSlots.length;
    db.manualSlots = db.manualSlots.filter(x => !(x.studentId === st.id && x.class === fromClass && String(x.date || '').slice(0, 7) >= eff && !x.attendanceId));
    saveDb(db);
    return send(res, 200, { ok: true, student: st, fromClass, toClass, teacherId: teacher.id, effectiveMonth: eff, lastOldMonth: lastOld, templatesStopped, removedFutureSlots: beforeSlots - db.manualSlots.length });
  }
  const stuMatch = p.match(/^\/api\/students\/([A-Za-z0-9]+)$/);
  if (stuMatch) {
    const st = db.students.find(s => s.id === stuMatch[1]);
    if (!st) return send(res, 404, { ok: false, error: 'Murid tidak ditemukan.' });
    if (req.method === 'PUT') {
      const extra = studentExtra(body, st);
      if (extra.gender === null) return send(res, 400, { ok: false, error: 'Jenis kelamin harus Laki-laki atau Perempuan.' });
      st.name = (body.name || st.name).trim();
      st.phone = (body.phone || '').trim();
      if (typeof body.active === 'boolean') st.active = body.active;
      Object.assign(st, extra);
      if (Array.isArray(body.enrollments)) {
        const enrErr = validateEnrollments(body.enrollments);
        if (enrErr) return send(res, 400, { ok: false, error: enrErr });
        // Form Ubah Murid hanya mengirim segmen yang belum ditutup (kelas
        // berjalan + terjadwal). Segmen lama yang sudah ditutup karena
        // pindah kelas selalu dipertahankan sebagai riwayat.
        const closedSegs = (st.enrollments || []).filter(e => e.until);
        const removedClasses = openEnrollments(st).map(e => e.class).filter(c => !body.enrollments.some(e => e.class === c) && !closedSegs.some(e => e.class === c));
        st.enrollments = [...closedSegs, ...body.enrollments.map(e => {
          const old = openEnrollments(st).find(x => x.class === e.class);
          return { class: e.class, teacherId: e.teacherId, type: e.type || 'reguler', freq: freqOf(e), since: (old && old.since) || MONTH_NOW(), until: null, ...(old && old.transferFrom ? { transferFrom: old.transferFrom } : {}) };
        })];
        // Kelas yang dihapus dari pendaftaran: jadwal template dan jadwal
        // manual mendatang untuk kelas itu ikut dihapus supaya tidak
        // tertinggal sebagai jadwal murid yang sudah tidak mengambil kelas
        // itu. Riwayat absensi dan pembayaran tetap tersimpan.
        if (removedClasses.length) {
          db.templates = db.templates.filter(t => !(t.studentId === st.id && removedClasses.includes(t.class)));
          db.manualSlots = db.manualSlots.filter(s => !(s.studentId === st.id && removedClasses.includes(s.class) && s.date >= TODAY()));
        }
      }
      saveDb(db);
      return send(res, 200, { ok: true, student: st });
    }
    if (req.method === 'DELETE') {
      db.students = db.students.filter(s => s.id !== st.id);
      saveDb(db);
      return send(res, 200, { ok: true });
    }
  }

  // ----- tagihan (halaman Bayar) -----
  if (p === '/api/billing') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    return send(res, 200, { ok: true, month, rows: billingForMonth(month) });
  }

  // ----- pembayaran -----
  function makePayment({ studentId, cls, amount, method, date, period, note, viaTeacherId, viaDestination, proof, groupCode }) {
    const payId = newId();
    const st = db.students.find(s => s.id === studentId);
    const per = period || (date || TODAY()).slice(0, 7);
    // Guru/jenis/frekuensi dari segmen yang berlaku pada periode bayar
    // (pembayaran tunggakan kelas lama memakai guru lama).
    const enr = enrForMonth(st, cls, per);
    const tariff = tariffFor(enr);
    // Kredit yang tersedia dipakai dulu untuk periode ini.
    const cred = creditAvailable(studentId, cls, per);
    const paidThisPeriod = db.payments.filter(x => x.studentId === studentId && x.class === cls && x.period === per).reduce((a, x) => a + x.amount, 0);
    // Sisa yang bisa ditutup pembayaran ini = seluruh sisa tagihan kelas
    // itu sampai periode bayar (termasuk tunggakan bulan-bulan sebelumnya,
    // mis. tunggakan kelas lama yang dilunasi sesudah pindah kelas).
    const remaining = Math.max(0, ledgerFor(studentId, cls, per).totalRemaining);
    // Kredit dipakai menutup tagihan; bila kredit melebihi tagihan, sisanya
    // TETAP tersimpan (kredit tidak boleh hangus karena dipakai sebagian).
    let need = Math.max(0, tariff - paidThisPeriod);
    for (const c of cred.list) {
      if (need <= 0) break;
      const take = Math.min(c.amount, need);
      if (take >= c.amount) { c.used = true; c.usedFor = per; }
      else {
        c.amount -= take;
        db.credits.push({ id: newId(), studentId, class: cls, amount: take, fromPeriod: c.fromPeriod, used: true, usedFor: per });
      }
      need -= take;
    }
    const excess = amount - remaining;
    if (excess > 0) db.credits.push({ id: newId(), studentId, class: cls, amount: excess, fromPeriod: per, used: false, usedFor: null, paymentId: payId });
    let viaTeacherShare = 0, viaSchoolShare = 0;
    if (viaTeacherId && viaDestination === 'guru') {
      const share = teacherShare(enr);
      viaTeacherShare = share.amount;
      viaSchoolShare = tariff - share.amount;
    }
    db.counters.payment += 1;
    const pay = {
      id: payId, receipt: 'SMC-BYR-' + String(db.counters.payment).padStart(4, '0'),
      studentId, class: enr.class, teacherId: enr.teacherId, freq: freqOf(enr),
      amount, method: method || 'tunai',
      date: date || TODAY(), period: per,
      note: (note || '').trim(),
      viaTeacherId: viaTeacherId || null, viaDestination: viaTeacherId ? (viaDestination || 'admin') : null,
      viaTeacherShare, viaSchoolShare,
      proof: proof || null, groupCode: groupCode || null,
      pairId: null,
    };
    db.payments.push(pay);
    return pay;
  }
  // Kelebihan bayar tercatat sebagai kredit yang tertaut ke pembayarannya
  // (paymentId). Bila pembayaran diubah/dihapus, kredit yang MASIH BELUM
  // TERPAKAI dari pembayaran itu dihapus; bila nominal diubah, kelebihan
  // dihitung ulang dari nominal baru (memperhitungkan pembayaran lain di
  // periode yang sama) dan dibuatkan record kredit baru bila masih ada.
  function refreshExcessCredit(pay) {
    db.credits = db.credits.filter(c => !(c.paymentId === pay.id && !c.used));
    const st = db.students.find(s => s.id === pay.studentId);
    const enr = st && enrForMonth(st, pay.class, pay.period);
    if (!st || !enr) return;
    const remaining = Math.max(0, ledgerFor(pay.studentId, pay.class, pay.period).totalRemaining);
    const excess = pay.amount - remaining;
    if (excess > 0) db.credits.push({ id: newId(), studentId: pay.studentId, class: pay.class, amount: excess, fromPeriod: pay.period, used: false, usedFor: null, paymentId: pay.id });
  }
  if (p === '/api/payments' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    const list = db.payments.filter(x => x.period === month).map(x => {
      const s = db.students.find(v => v.id === x.studentId) || {};
      const enr = s.enrollments ? enrForMonth(s, x.class, x.period) : null;
      return { ...x, freq: x.freq || freqOf(enr), studentName: s.name || '(murid dihapus)', studentNickname: s.nickname || '', studentNim: s.nim || '', studentPhone: s.phone || '', hasProof: !!x.proof };
    });
    return send(res, 200, { ok: true, payments: list });
  }
  // Kelas boleh dibayar bila segmennya berlaku pada periode bayar, atau
  // masih ada tunggakan/sisa tagihan kelas lama, atau segmennya terjadwal
  // mulai bulan depan (bayar di muka). Kelas yang tidak pernah diambil
  // tetap ditolak.
  function paymentEnrollment(st, cls, period) {
    const segs = segmentsOf(st, cls);
    if (!segs.length) return null;
    if (segs.some(e => enrInMonth(e, period))) return enrForMonth(st, cls, period);
    if (ledgerFor(st.id, cls, period).totalRemaining > 0) return enrForMonth(st, cls, period);
    if (segs.some(e => e.since && e.since > period)) return enrForMonth(st, cls, period);
    return null;
  }
  if (p === '/api/payments' && req.method === 'POST') {
    const st = db.students.find(s => s.id === body.studentId);
    if (!st) return send(res, 400, { ok: false, error: 'Pilih murid dulu.' });
    const payPeriod = String(body.date || TODAY()).slice(0, 7);
    const enr = paymentEnrollment(st, body.class, payPeriod);
    if (!enr) return send(res, 400, { ok: false, error: `${st.name} tidak terdaftar di kelas ${body.class} pada ${payPeriod} dan tidak ada tunggakan kelas itu. Kelas yang berlaku: ${classListLabel(st)}.` });
    if (body.double === true && !segmentsOf(st, body.class).some(e => enrInMonth(e, NEXT_MONTH(payPeriod)))) {
      return send(res, 400, { ok: false, error: `Bayar dobel kelas ${body.class} tidak bisa: murid tidak lagi mengambil kelas ${body.class} pada ${NEXT_MONTH(payPeriod)} (mis. karena pindah kelas). Bayar bulan depan untuk kelas barunya secara terpisah.` });
    }
    const amount = Number(body.amount);
    if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Nominal tidak valid.' });
    const proofErr = validProof(body.proof);
    if (proofErr) return send(res, 400, { ok: false, error: proofErr });
    if (body.viaTeacherId && !db.teachers.some(t => t.id === body.viaTeacherId)) return send(res, 400, { ok: false, error: 'Guru yang dipilih tidak ditemukan.' });
    const pay = makePayment({ studentId: st.id, cls: enr.class, amount, method: body.method, date: body.date, note: body.note, viaTeacherId: body.viaTeacherId, viaDestination: body.viaDestination, proof: body.proof });
    // Bayar dobel (2 bulan): lunasi bulan ini + bulan depan sekaligus.
    let extra = null;
    if (body.double === true) {
      const nextPeriod = NEXT_MONTH(pay.period);
      extra = makePayment({ studentId: st.id, cls: enr.class, amount, method: body.method, date: nextPeriod + '-01', period: nextPeriod, note: (body.note || '') + ' (bulan depan)', viaTeacherId: body.viaTeacherId, viaDestination: body.viaDestination, proof: body.proof });
      // Tautkan pasangan dobel supaya kwitansi bisa menampilkan kedua bulan.
      pay.pairId = extra.id;
      extra.pairId = pay.id;
    }
    saveDb(db);
    return send(res, 200, { ok: true, payment: pay, payments: extra ? [pay, extra] : [pay] });
  }
  // Pembayaran gabungan: beberapa baris, satu kode gabungan, satu lampiran.
  if (p === '/api/payments/group' && req.method === 'POST') {
    const lines = body.lines || [];
    if (!lines.length) return send(res, 400, { ok: false, error: 'Tambahkan minimal satu baris pembayaran.' });
    const proofErr = validProof(body.proof);
    if (proofErr) return send(res, 400, { ok: false, error: proofErr });
    if (body.viaTeacherId && !db.teachers.some(t => t.id === body.viaTeacherId)) return send(res, 400, { ok: false, error: 'Guru yang dipilih tidak ditemukan.' });
    // Validasi SEMUA baris dulu sebelum menyimpan apa pun.
    const checked = [];
    for (const ln of lines) {
      const st = db.students.find(s => s.id === ln.studentId);
      if (!st) return send(res, 400, { ok: false, error: 'Ada baris tanpa murid yang valid.' });
      const grpPeriod = String(body.date || TODAY()).slice(0, 7);
      const enr = paymentEnrollment(st, ln.class, grpPeriod);
      if (!enr) return send(res, 400, { ok: false, error: `${st.name} tidak terdaftar di kelas ${ln.class} pada ${grpPeriod} dan tidak ada tunggakan kelas itu. Kelas yang berlaku: ${classListLabel(st)}.` });
      if (body.double === true && !segmentsOf(st, ln.class).some(e => enrInMonth(e, NEXT_MONTH(grpPeriod)))) {
        return send(res, 400, { ok: false, error: `Bayar dobel kelas ${ln.class} untuk ${st.name} tidak bisa: murid tidak lagi mengambil kelas itu pada ${NEXT_MONTH(grpPeriod)} (mis. karena pindah kelas).` });
      }
      const amount = Number(ln.amount);
      if (!amount || amount <= 0) return send(res, 400, { ok: false, error: `Nominal baris ${st.name} (${ln.class}) tidak valid.` });
      checked.push({ st, enr, amount });
    }
    db.counters.group += 1;
    const groupCode = 'SMC-GAB-' + String(db.counters.group).padStart(4, '0');
    const receipts = [];
    const double = body.double === true;
    for (const c of checked) {
      const date = body.date || TODAY();
      const period = date.slice(0, 7);
      const pay = makePayment({ studentId: c.st.id, cls: c.enr.class, amount: c.amount, method: body.method || 'tunai', date, period, note: body.note, viaTeacherId: body.viaTeacherId, viaDestination: body.viaDestination, proof: body.proof, groupCode });
      receipts.push(pay.receipt);
      if (double) {
        const nextPeriod = NEXT_MONTH(period);
        const nextDate = nextPeriod + '-01';
        const pay2 = makePayment({ studentId: c.st.id, cls: c.enr.class, amount: c.amount, method: body.method || 'tunai', date: nextDate, period: nextPeriod, note: (body.note || '') + ' (bulan depan)', viaTeacherId: body.viaTeacherId, viaDestination: body.viaDestination, proof: body.proof, groupCode });
        pay.pairId = pay2.id;
        pay2.pairId = pay.id;
        receipts.push(pay2.receipt);
      }
    }
    saveDb(db);
    return send(res, 200, { ok: true, groupCode, receipts });
  }
  const payMatch = p.match(/^\/api\/payments\/([A-Za-z0-9-]+)$/);
  if (payMatch && req.method === 'GET') {
    const pay = db.payments.find(x => x.id === payMatch[1] || x.receipt === payMatch[1]);
    if (!pay) return send(res, 404, { ok: false, error: 'Pembayaran tidak ditemukan.' });
    const st = db.students.find(s => s.id === pay.studentId) || {};
    const t = db.teachers.find(x => x.id === pay.teacherId) || {};
    const vt = pay.viaTeacherId ? (db.teachers.find(x => x.id === pay.viaTeacherId) || {}) : null;
    const pair = pay.pairId ? (db.payments.find(x => x.id === pay.pairId) || null) : null;
    // Baris lain dalam satu pembayaran gabungan (periode yang sama — bila
    // bayar dobel, bulan depan memakai groupCode yang sama tapi tampil di
    // kwitansi pasangannya sendiri lewat pair, bukan di sini).
    let group = null;
    if (pay.groupCode) {
      group = db.payments.filter(x => x.groupCode === pay.groupCode && x.period === pay.period).map(x => {
        const gs = db.students.find(v => v.id === x.studentId) || {};
        const gt = db.teachers.find(v => v.id === x.teacherId) || {};
        return { id: x.id, receipt: x.receipt, studentId: x.studentId, studentName: gs.name || '(murid dihapus)', studentNim: gs.nim || '', studentPhone: gs.phone || '', class: x.class, freq: x.freq || freqOf(gs.enrollments ? enrForMonth(gs, x.class, x.period) : null), teacherName: gt.name || '', amount: x.amount, method: x.method, date: x.date, period: x.period };
      });
    }
    return send(res, 200, { ok: true, payment: pay, student: st, teacher: t, viaTeacher: vt, school: db.settings, pair, group });
  }
  // Ubah pembayaran: kelas divalidasi terhadap pendaftaran murid (seperti
  // saat buat); nomor kwitansi tidak berubah. Mengubah nominal/kelas/tanggal
  // menghitung ulang kredit kelebihan bayar dari pembayaran ini
  // (refreshExcessCredit): kredit lama yang belum terpakai dihapus, lalu
  // dihitung ulang dari nominal baru.
  if (payMatch && req.method === 'PUT') {
    const pay = db.payments.find(x => x.id === payMatch[1] || x.receipt === payMatch[1]);
    if (!pay) return send(res, 404, { ok: false, error: 'Pembayaran tidak ditemukan.' });
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Nominal tidak valid.' });
      pay.amount = amount;
    }
    if (body.class !== undefined && body.class !== pay.class) {
      const st = db.students.find(s => s.id === pay.studentId);
      if (!st) return send(res, 400, { ok: false, error: 'Murid pembayaran ini tidak ditemukan.' });
      const enr = paymentEnrollment(st, body.class, pay.period);
      if (!enr) return send(res, 400, { ok: false, error: `${st.name} tidak terdaftar di kelas ${body.class} pada ${pay.period}. Kelas yang berlaku: ${classListLabel(st)}.` });
      pay.class = enr.class;
      pay.teacherId = enr.teacherId;
      pay.freq = freqOf(enr);
      if (pay.viaTeacherId && pay.viaDestination === 'guru') {
        const share = teacherShare(enr);
        pay.viaTeacherShare = share.amount;
        pay.viaSchoolShare = tariffFor(enr) - share.amount;
      }
    }
    if (body.proof !== undefined) {
      if (body.proof !== null) {
        const proofErr = validProof(body.proof);
        if (proofErr) return send(res, 400, { ok: false, error: proofErr });
      }
      pay.proof = body.proof;
    }
    if (body.note !== undefined) pay.note = String(body.note).trim();
    if (body.method) pay.method = body.method;
    if (body.date) { pay.date = body.date; pay.period = body.date.slice(0, 7); }
    refreshExcessCredit(pay);
    saveDb(db);
    return send(res, 200, { ok: true, payment: pay });
  }
  // Hapus pembayaran per baris/kwitansi. Bila bagian dari pembayaran
  // gabungan, hanya baris ini yang terhapus; baris lain tetap ada.
  if (payMatch && req.method === 'DELETE') {
    const idx = db.payments.findIndex(x => x.id === payMatch[1] || x.receipt === payMatch[1]);
    if (idx < 0) return send(res, 404, { ok: false, error: 'Pembayaran tidak ditemukan.' });
    const pay = db.payments[idx];
    // Bila pasangan dobel masih ada, putuskan tautannya.
    if (pay.pairId) {
      const sib = db.payments.find(x => x.id === pay.pairId);
      if (sib) sib.pairId = null;
    }
    // Kredit kelebihan bayar dari pembayaran ini yang masih belum terpakai
    // ikut terhapus; yang sudah terpakai tetap tercatat.
    db.credits = db.credits.filter(c => !(c.paymentId === pay.id && !c.used));
    db.payments.splice(idx, 1);
    saveDb(db);
    return send(res, 200, { ok: true });
  }

  if (p === '/api/finance' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    return send(res, 200, { ok: true, ...financeForMonth(month) });
  }
  // ----- Laporan Bulanan: ringkasan satu bulan dalam SATU panggilan -----
  // GET /api/monthly-report?month=YYYY-MM
  // Menggabungkan financeForMonth + payrollForMonth dengan pengelompokan
  // tambahan (per kelas/metode/kategori, murid baru & aktif, kehadiran).
  // Pembayaran lewat guru yang uangnya dipegang guru TIDAK masuk kas, jadi
  // disaring keluar dari pengelompokan pemasukan supaya totalnya cocok
  // dengan incomeTotal dari financeForMonth.
  if (p === '/api/monthly-report' && req.method === 'GET') {
    let month = url.searchParams.get('month') || MONTH_NOW();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) month = MONTH_NOW();
    return send(res, 200, { ok: true, ...monthlyReportData(month) });
  }
  // ----- laporan keuangan (unduhan): mengikuti filter & bulan -----
  // GET /api/finance/report?month=YYYY-MM&kind=income|expense|all&format=xlsx|csv
  // kind=all -> xlsx berisi dua sheet terpisah (Pemasukan & Pengeluaran);
  // csv berisi satu daftar dengan kolom Jenis. Isi kolom sama seperti layar:
  // Tanggal, Keterangan, Kategori (pengeluaran) / Kelas (pemasukan),
  // Metode/Dompet, Jumlah.
  if (p === '/api/finance/report' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    const kind = ['income', 'expense', 'all'].includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : 'all';
    const fmt = (url.searchParams.get('format') || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const fin = financeForMonth(month);
    const wallet = m => m === 'tunai' ? 'Kas Tunai' : (m === 'transfer' || m === 'rekening') ? 'Rekening' : (m || '');
    const incomeRows = fin.payments.map(pay => {
      const st = db.students.find(s => s.id === pay.studentId) || {};
      const held = pay.viaTeacherId && pay.viaDestination === 'guru';
      const isReg = pay.kind === 'pendaftaran';
      return [pay.date || '', isReg ? `${st.name || '(murid dihapus)'} — Biaya administrasi pendaftaran` : `${st.name || '(murid dihapus)'}${pay.receipt ? ' (' + pay.receipt + ')' : ''}`, isReg ? 'Pendaftaran' : (pay.class || ''), held ? wallet(pay.method) + ' — Dipegang guru' : wallet(pay.method), Number(pay.amount) || 0];
    });
    for (const b of (fin.bankIncome || [])) incomeRows.push([b.date, b.description, b.category, 'Rekening', b.amount]);
    const expenseRows = fin.expenses.map(e => [e.date || '', e.description || '', e.category || '', wallet(e.method), Number(e.amount) || 0]);
    const headers = ['Tanggal', 'Keterangan', 'Kategori', 'Metode/Dompet', 'Jumlah (Rp)'];
    const withTotal = rows => [...rows, ['', '', '', 'Total', rows.reduce((a, r) => a + (Number(r[4]) || 0), 0)]];
    const base = `laporan-keuangan-${month}-${kind}`;
    if (fmt === 'csv') {
      const csvRows = [['Tanggal', 'Jenis', 'Keterangan', 'Kategori', 'Metode/Dompet', 'Jumlah (Rp)']];
      if (kind === 'income' || kind === 'all') for (const r of incomeRows) csvRows.push([r[0], 'Pemasukan', r[1], r[2], r[3], r[4]]);
      if (kind === 'expense' || kind === 'all') for (const r of expenseRows) csvRows.push([r[0], 'Pengeluaran', r[1], r[2], r[3], r[4]]);
      const csv = csvRows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${base}.csv"` });
      return res.end('\ufeff' + csv);
    }
    const finSheet = (name, rows) => ({
      name, title: schoolTitle(), subtitle: `Laporan Keuangan · Periode ${month} · ${name}`,
      blocks: [{ headers, types: ['center', 'text', 'text', 'text', 'money'], rows: withTotal(rows), totalLast: true }],
    });
    const finSheets = [];
    if (kind === 'income' || kind === 'all') finSheets.push(finSheet('Pemasukan', incomeRows));
    if (kind === 'expense' || kind === 'all') finSheets.push(finSheet('Pengeluaran', expenseRows));
    const buf = await buildStyledXlsx(finSheets);
    res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="${base}.xlsx"` });
    return res.end(buf);
  }
  // ----- unduh Laporan Bulanan (Excel + CSV) -----
  // GET /api/laporan-bulanan?month=YYYY-MM&format=xlsx|csv
  // Memakai monthlyReportData() yang sama dengan /api/monthly-report, jadi
  // angka unduhan dijamin sama dengan tampilan layar. Memuat SEMUA 9 bagian
  // layar: ringkasan keuangan, pemasukan per kelas, pemasukan per metode,
  // pengeluaran per kategori, murid, kehadiran, penggajian, tunggakan,
  // kelebihan bayar. Bulan tanpa data tetap 200 dengan angka 0.
  if (p === '/api/laporan-bulanan' && req.method === 'GET') {
    let month = url.searchParams.get('month') || MONTH_NOW();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) month = MONTH_NOW();
    const fmt = (url.searchParams.get('format') || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const r = monthlyReportData(month);
    const f = r.finance, pay = r.payroll, a = r.attendance;
    const withTotal = (rows, totalIdx, label) => {
      if (!rows.length) return [[label || 'Tidak ada data']];
      const tot = rows.reduce((s, row) => s + (Number(row[totalIdx]) || 0), 0);
      const t = new Array(rows[0].length).fill('');
      t[0] = 'Total';
      t[totalIdx] = tot;
      return [...rows, t];
    };
    // --- Ringkasan ---
    const summaryRows = [
      ['Pemasukan', f.incomeTotal],
      ['Pengeluaran', f.expenseTotal],
      [f.surplus >= 0 ? 'Surplus' : 'Defisit', Math.abs(f.surplus || 0)],
      ['Saldo kas kumulatif', f.total],
      ['Kas Tunai', f.tunai],
      ['Rekening', f.rekening],
      ['Saldo awal Kas Tunai', f.openingCash],
      ['Saldo awal Rekening', f.openingBank],
    ];
    if (f.viaTeacherTotal > 0) summaryRows.push([`Uang masih dipegang guru (${f.viaTeacherCount} pembayaran, di luar kas)`, f.viaTeacherTotal]);
    const bst = f.bankStatement;
    if (bst && bst.hasStatement) {
      if (bst.interest != null) summaryRows.push(['Mutasi Bank — Bunga Bank (masuk Rekening)', bst.interest]);
      if (bst.interestTax != null) summaryRows.push(['Mutasi Bank — Pajak Bunga (keluar Rekening)', bst.interestTax]);
      if (bst.adminFee != null) summaryRows.push(['Mutasi Bank — Biaya Admin Bank (keluar Rekening)', bst.adminFee]);
      if (bst.transferFeeCount) summaryRows.push([`Biaya Transfer (${bst.transferFeeCount} transaksi, keluar Rekening)`, bst.transferFeeTotal]);
    }
    const tfRows = (bst && bst.transferFees ? bst.transferFees : []).map(t => [t.date, t.recipient, t.amount]);
    const ew = f.expenseByWallet || { rekening: { rows: [], total: 0 }, kas: { rows: [], total: 0 }, total: f.expenseTotal };
    const ag = ew.rekening.adminGroup || { monthlyFee: 0, interestTax: 0, transferFeeCount: 0, transferFeeTotal: 0, transferFees: [], total: 0 };
    const ewRows = [
      ...ew.rekening.rows.filter(r => !['Biaya Admin Bank', 'Pajak Bunga', 'Biaya Transfer'].includes(r.category)).map(r => ['Pengeluaran lewat Rekening Bank', r.category, r.count, r.amount]),
      ...(ag.total > 0 ? [
        ['Pengeluaran lewat Rekening Bank', 'Biaya Admin Bank (kelompok admin bank)', '', ag.total],
        ['  Biaya admin bulanan', '', '', ag.monthlyFee],
        ['  Pajak bunga', '', '', ag.interestTax],
        ['  Biaya transfer', `${ag.transferFeeCount} transaksi`, '', ag.transferFeeTotal],
        ...ag.transferFees.map(t => [`    ${t.date} transfer ke ${t.recipient}`, '', '', t.amount]),
      ] : []),
      ['Total Pengeluaran lewat Rekening Bank', '', '', ew.rekening.total],
      ...ew.kas.rows.map(r => ['Pengeluaran lewat Kas (Cash)', r.category, r.count, r.amount]),
      ['Total Pengeluaran lewat Kas (Cash)', '', '', ew.kas.total],
      ['Total Pengeluaran Gabungan', '', '', ew.total],
    ];
    const summaryHead = ['Keterangan', 'Jumlah (Rp)'];
    // --- Pemasukan per kelas / metode, pengeluaran per kategori ---
    const incClassRows = r.incomeByClass.map(x => [x.class, x.count, x.amount]);
    const incMethodRows = r.incomeByMethod.map(x => [x.label, x.count, x.amount]);
    const expCatRows = r.expenseByCategory.map(x => [x.category, x.count, x.amount]);
    // --- Murid ---
    const newRows = r.students.newStudents.map(s => [s.name, s.nim, s.classes.join(', ')]);
    const activeRows = r.students.activeByClass.map(x => [x.class, x.count]);
    const inactiveRows = r.students.inactive.map(s => [s.name, s.nim, s.classes.join(', ')]);
    // --- Kehadiran ---
    const attRows = [['Hadir', a.Hadir], ['Izin', a.Izin], ['Sakit', a.Sakit], ['Alpa', a.Alpa], ['Libur', a.Libur]];
    // --- Penggajian ---
    const payrollRows = [
      ['Total gaji guru — Reguler', pay.regTotal],
      ['Total gaji guru — Home Privat', pay.hpTotal],
      ['Total gaji guru', pay.teacherTotal],
      ['Gaji guru sudah dibayar (bersih)', pay.teacherPaid],
      ['Potongan hutang guru', pay.teacherDebtPaid || 0],
      ['Sisa gaji guru harus dibayar', pay.teacherRemaining],
      ['Gaji admin', pay.adminSalary],
      ['Gaji admin sudah dibayar (bersih)', pay.adminPaid],
      ['Potongan hutang admin', pay.adminDebtPaid || 0],
      ['Sisa gaji admin', pay.adminRemaining],
      ['Total gaji yang harus dibayar (guru + admin)', pay.totalDue],
    ];
    // --- Tunggakan & kredit ---
    const shu = r.shu;
    const sag = shu.adminGroup || { monthlyFee: 0, interestTax: 0, transferFeeCount: 0, transferFeeTotal: 0, total: 0 };
    const shuRows = [
      ['Bagian SMC dari pembayaran murid', shu.schoolShare],
      ['  Tagihan bulan ini', shu.schoolDetail.current],
      ['  Pelunasan tunggakan', shu.schoolDetail.arrears],
      ['  Titipan bulan lalu yang jatuh bulan ini', shu.schoolDetail.priorTitipan],
      ['Biaya pendaftaran', shu.registration],
      ['Bunga bank', shu.interest],
      ['SHU kotor', shu.gross],
      ['Pengeluaran lewat Rekening Bank', shu.expenseRekening],
      ['  Biaya Admin Bank (kelompok admin bank)', sag.total],
      ['    Biaya admin bulanan', sag.monthlyFee],
      ['    Pajak bunga', sag.interestTax],
      [`    Biaya transfer (${sag.transferFeeCount} transaksi)`, sag.transferFeeTotal],
      ['Pengeluaran lewat Kas (Cash)', shu.expenseKas],
      ['  Termasuk gaji admin dibayar bersih (sudah di kelompok di atas)', shu.adminPaid],
      ['Total pengeluaran', shu.expenses],
      ['SHU bersih', shu.net],
      ['Saldo akhir SMC bulan kemarin', shu.prevBalance],
      ['Saldo akhir SMC', shu.balance],
      ['Total titipan murid', shu.titipanTotal],
      ['Saldo total akhir', shu.totalBalance],
      ['Uang masih di owner', shu.ownerMoneyTotal],
      ['Uang yang benar-benar ada', shu.actualMoney],
    ];
    const shuTitipanRows = shu.titipan.map(t => [t.studentName, t.nim, t.class, t.billMonth, t.amount, t.teacherAmount, t.schoolAmount]);
    const shuOwnerRows = shu.ownerMoney.map(o => [o.name, o.nig, o.amount]);
    const rec = shu.reconciliation;
    const shuReconRows = [
      ['Saldo Kas Tunai sebenarnya', rec.tunai],
      ['Saldo Rekening sebenarnya', rec.rekening],
      ['Saldo Kas + Rekening sebenarnya', rec.total],
      ['Uang yang benar-benar ada', shu.actualMoney],
      ['Selisih (saldo sebenarnya - uang yang benar-benar ada)', rec.diff],
      ['+ Bagian guru sudah dipisah dari pembayaran masuk kas (bukan titipan, kumulatif)', rec.teacherCash],
      ['- Bagian SMC masih dipegang guru', rec.smcHeld],
      ['- Titipan lewat guru (nominal penuh)', rec.titipanHeld],
      ['- Titipan bayar dobel tercatat bulan depan (kas belum masuk bulan ini)', rec.titipanNext],
      ['Sisa selisih tak terjelaskan', rec.unexplained],
    ];
    const arrearsRows = r.arrears.map(x => [x.studentName, x.nim, x.class, x.arrearsMonths || 0, x.firstArrearsMonth || '', x.arrears]);
    const creditRows = r.credits.map(c => [c.studentName, c.nim, c.class, c.amount]);
    const base = `laporan-bulanan-${month}`;
    if (fmt === 'csv') {
      const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [];
      const section = (title, header, rows) => {
        lines.push('', `== ${title} ==`);
        if (header) lines.push(header.map(q).join(','));
        for (const row of rows) lines.push(row.map(q).join(','));
      };
      lines.push(`Laporan Bulanan Synonym Music Course — ${month}`);
      section('Ringkasan Keuangan', summaryHead, summaryRows);
      section('Laporan SHU', summaryHead, shuRows);
      section('Titipan Murid (akhir bulan)', ['Murid', 'NIM', 'Kelas', 'Untuk Bulan', 'Nominal (Rp)', 'Bagian Guru (Rp)', 'Bagian SMC (Rp)'], shuTitipanRows.length ? [...shuTitipanRows, ['Total', '', '', '', shu.titipanTotal, shuTitipanRows.reduce((x, t) => x + t[5], 0), shuTitipanRows.reduce((x, t) => x + t[6], 0)]] : [['Tidak ada titipan murid akhir bulan ini', '', '', '', 0, 0, 0]]);
      section('Uang Masih di Owner', ['Owner', 'NIG', 'Jumlah (Rp)'], shuOwnerRows.length ? [...shuOwnerRows, ['Total', '', shu.ownerMoneyTotal]] : [['Tidak ada uang SMC di owner', '', 0]]);
      section('Rekonsiliasi Kas/Rekening', summaryHead, shuReconRows);
      section('Pemasukan per Kelas', ['Kelas', 'Jumlah Pembayaran', 'Nominal (Rp)'], withTotal(incClassRows, 2));
      section('Pemasukan per Metode', ['Metode', 'Jumlah Pembayaran', 'Nominal (Rp)'], withTotal(incMethodRows, 2));
      section('Pengeluaran per Kategori', ['Kategori', 'Jumlah Pengeluaran', 'Nominal (Rp)'], withTotal(expCatRows, 2));
      section('Pengeluaran per Dompet (Rekening Bank vs Kas)', ['Kelompok', 'Kategori', 'Jumlah Pengeluaran', 'Nominal (Rp)'], ewRows);
      section('Biaya Transfer per Transaksi', ['Tanggal', 'Transfer Ke', 'Biaya (Rp)'], tfRows.length ? [...tfRows, ['Total', `${tfRows.length} transaksi`, bst.transferFeeTotal]] : [['Tidak ada biaya transfer bulan ini', '', 0]]);
      section('Murid Baru Bulan Ini', ['Nama', 'NIM', 'Kelas'], newRows.length ? newRows : [['Tidak ada murid baru bulan ini', '', '']]);
      section('Murid Aktif per Kelas', ['Kelas', 'Murid Aktif'], activeRows.length ? [...activeRows, ['Total', r.students.activeCount]] : [['Tidak ada murid aktif', 0]]);
      section('Murid Nonaktif Saat Ini', ['Nama', 'NIM', 'Kelas'], inactiveRows.length ? inactiveRows : [['Tidak ada murid nonaktif', '', '']]);
      lines.push(`Catatan: ${r.students.inactiveNote}`);
      section('Kehadiran', ['Status', 'Jumlah'], [...attRows, ['Total', a.total]]);
      section('Penggajian', ['Keterangan', 'Jumlah (Rp)'], payrollRows);
      section('Tunggakan', ['Murid', 'NIM', 'Kelas', 'Bulan Menunggak', 'Sejak', 'Jumlah (Rp)'], arrearsRows.length ? [...arrearsRows, ['Total', '', '', '', '', r.arrearsTotal]] : [['Tidak ada murid yang menunggak', '', '', '', '', 0]]);
      section('Kelebihan Bayar / Kredit Murid', ['Murid', 'NIM', 'Kelas', 'Jumlah (Rp)'], creditRows.length ? [...creditRows, ['Total', '', '', r.creditTotal]] : [['Tidak ada kelebihan bayar', '', '', 0]]);
      const csv = lines.join('\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${base}.csv"` });
      return res.end('\ufeff' + csv);
    }
    // Excel berformat berwarna (ExcelJS): judul sekolah + periode, kepala
    // tabel ungu, baris selang-seling, total dibedakan, lebar kolom pas.
    const lapSheet = (name, blocks, extra) => ({
      name, title: schoolTitle(), subtitle: `Laporan Bulanan · Periode ${month}`,
      blocks, ...(extra || {}),
    });
    const buf = await buildStyledXlsx([
      lapSheet('Ringkasan', [{ headers: summaryHead, types: ['text', 'money'], rows: summaryRows, boldRows: [2, 3] }]),
      lapSheet('Laporan SHU', [
        { headers: summaryHead, types: ['text', 'money'], rows: shuRows, boldRows: [6, 15, 17, 19, 21] },
        { heading: `Titipan Murid akhir ${month}`, headers: ['Murid', 'NIM', 'Kelas', 'Untuk Bulan', 'Nominal (Rp)', 'Bagian Guru (Rp)', 'Bagian SMC (Rp)'], types: ['text', 'center', 'text', 'center', 'money', 'money', 'money'], rows: shuTitipanRows.length ? [...shuTitipanRows, ['Total', '', '', '', shu.titipanTotal, shuTitipanRows.reduce((x, t) => x + t[5], 0), shuTitipanRows.reduce((x, t) => x + t[6], 0)]] : [['Tidak ada titipan murid akhir bulan ini', '', '', '', 0, 0, 0]], totalLast: true },
        { heading: 'Uang Masih di Owner', headers: ['Owner', 'NIG', 'Jumlah (Rp)'], types: ['text', 'center', 'money'], rows: shuOwnerRows.length ? [...shuOwnerRows, ['Total', '', shu.ownerMoneyTotal]] : [['Tidak ada uang SMC di owner', '', 0]], totalLast: true },
        { heading: 'Rekonsiliasi Kas/Rekening', headers: summaryHead, types: ['text', 'money'], rows: shuReconRows, boldRows: [2, 4, 9] },
      ]),
      lapSheet('Pemasukan per Kelas', [{ headers: ['Kelas', 'Jumlah Pembayaran', 'Nominal (Rp)'], types: ['text', 'count', 'money'], rows: withTotal(incClassRows, 2), totalLast: true }]),
      lapSheet('Pemasukan per Metode', [{ headers: ['Metode', 'Jumlah Pembayaran', 'Nominal (Rp)'], types: ['text', 'count', 'money'], rows: withTotal(incMethodRows, 2), totalLast: true }]),
      lapSheet('Pengeluaran per Kategori', [{ headers: ['Kategori', 'Jumlah Pengeluaran', 'Nominal (Rp)'], types: ['text', 'count', 'money'], rows: withTotal(expCatRows, 2), totalLast: true }]),
      lapSheet('Pengeluaran per Dompet', [{ heading: 'Pengeluaran lewat Rekening Bank vs Kas (Cash)', headers: ['Kelompok', 'Kategori', 'Jumlah Pengeluaran', 'Nominal (Rp)'], types: ['text', 'text', 'count', 'money'], rows: ewRows }]),
      lapSheet('Biaya Transfer', [{ heading: `Biaya Transfer per Transaksi (${tfRows.length} transaksi)`, headers: ['Tanggal', 'Transfer Ke', 'Biaya (Rp)'], types: ['center', 'text', 'money'], rows: tfRows.length ? [...tfRows, ['Total', `${tfRows.length} transaksi`, bst.transferFeeTotal]] : [['Tidak ada biaya transfer bulan ini', '', 0]], totalLast: true }]),
      lapSheet('Murid', [
        { heading: 'Murid Baru Bulan Ini (' + r.students.newStudents.length + ')', headers: ['Nama', 'NIM', 'Kelas'], types: ['text', 'center', 'text'], rows: newRows.length ? newRows : [['Tidak ada murid baru bulan ini', '', '']] },
        { heading: 'Murid Aktif per Kelas (' + r.students.activeCount + ' murid aktif)', headers: ['Kelas', 'Murid Aktif'], types: ['text', 'count'], rows: activeRows.length ? [...activeRows, ['Total', r.students.activeCount]] : [['Tidak ada murid aktif', 0]], totalLast: true },
        { heading: 'Murid Nonaktif Saat Ini (' + r.students.inactive.length + ')', headers: ['Nama', 'NIM', 'Kelas'], types: ['text', 'center', 'text'], rows: inactiveRows.length ? inactiveRows : [['Tidak ada murid nonaktif', '', '']], note: r.students.inactiveNote },
      ], { freeze: 3 }),
      lapSheet('Kehadiran', [{ headers: ['Status', 'Jumlah'], types: ['text', 'count'], rows: [...attRows, ['Total', a.total]], totalLast: true }]),
      lapSheet('Penggajian', [{ headers: ['Keterangan', 'Jumlah (Rp)'], types: ['text', 'money'], rows: payrollRows, boldRows: [2, 10] }]),
      lapSheet('Tunggakan', [{ headers: ['Murid', 'NIM', 'Kelas', 'Bulan Menunggak', 'Sejak', 'Jumlah (Rp)'], types: ['text', 'center', 'text', 'count', 'center', 'money'], rows: arrearsRows.length ? [...arrearsRows, ['Total', '', '', '', '', r.arrearsTotal]] : [['Tidak ada murid yang menunggak', '', '', '', '', 0]], totalLast: true }]),
      lapSheet('Kelebihan Bayar', [{ headers: ['Murid', 'NIM', 'Kelas', 'Jumlah (Rp)'], types: ['text', 'center', 'text', 'money'], rows: creditRows.length ? [...creditRows, ['Total', '', '', r.creditTotal]] : [['Tidak ada kelebihan bayar', '', '', 0]], totalLast: true }]),
    ]);
    res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="${base}.xlsx"` });
    return res.end(buf);
  }
  // ----- saldo awal (bukan pemasukan/pengeluaran) -----
  if (p === '/api/opening-balance' && req.method === 'GET') {
    return send(res, 200, { ok: true, openingCash: (db.finance && db.finance.openingCash) || 0, openingBank: (db.finance && db.finance.openingBank) || 0 });
  }
  if (p === '/api/opening-balance' && req.method === 'POST') {
    const oc = Number(body.openingCash);
    const ob = Number(body.openingBank);
    if (isNaN(oc) || oc < 0 || isNaN(ob) || ob < 0) return send(res, 400, { ok: false, error: 'Saldo awal harus berupa angka 0 atau lebih.' });
    db.finance = { openingCash: Math.round(oc), openingBank: Math.round(ob) };
    saveDb(db);
    return send(res, 200, { ok: true, openingCash: db.finance.openingCash, openingBank: db.finance.openingBank });
  }
  // ----- biaya admin bank (otomatis, satu kali per bulan) -----
  if (p === '/api/bank-fee' && req.method === 'GET') {
    const month = MONTH_NOW();
    const fin = financeForMonth(month);
    return send(res, 200, {
      ok: true,
      mode: (db.bankFee && db.bankFee.mode) || 'rupiah',
      value: (db.bankFee && db.bankFee.value) || 0,
      effectiveFrom: (db.bankFee && db.bankFee.effectiveFrom) || null,
      currentMonthFee: fin.bankFee.amount,
      currentMonthBase: fin.bankFee.base,
      month,
    });
  }
  if (p === '/api/bank-fee' && req.method === 'POST') {
    const mode = body.mode === 'persen' ? 'persen' : 'rupiah';
    const value = Number(body.value);
    if (isNaN(value) || value < 0) return send(res, 400, { ok: false, error: 'Nilai biaya admin bank harus 0 atau lebih.' });
    if (mode === 'persen' && value > 100) return send(res, 400, { ok: false, error: 'Persen tidak boleh lebih dari 100%.' });
    db.bankFee = db.bankFee || { mode: 'rupiah', value: 0, effectiveFrom: null };
    db.bankFee.mode = mode;
    db.bankFee.value = value;
    // Berlaku mulai bulan saat disimpan; bulan lewat tidak berubah.
    if (!db.bankFee.effectiveFrom) db.bankFee.effectiveFrom = MONTH_NOW();
    saveDb(db);
    const fin = financeForMonth(MONTH_NOW());
    return send(res, 200, { ok: true, mode, value, effectiveFrom: db.bankFee.effectiveFrom, currentMonthFee: fin.bankFee.amount, currentMonthBase: fin.bankFee.base });
  }
  // ----- mutasi bank per bulan (bunga, pajak bunga, biaya admin) -----
  if (p === '/api/bank-statement' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return send(res, 400, { ok: false, error: 'Bulan tidak valid.' });
    const fin = financeForMonth(month);
    return send(res, 200, { ok: true, bankStatement: fin.bankStatement, bankFee: fin.bankFee });
  }
  if (p === '/api/bank-statement' && req.method === 'POST') {
    const month = String(body.month || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return send(res, 400, { ok: false, error: 'Pilih bulan mutasi yang valid.' });
    const parseAmt = (v, label) => {
      if (v === null || v === undefined || v === '') return { value: null };
      const n = Number(v);
      if (!isFinite(n) || n < 0) return { error: label + ' harus berupa angka 0 atau lebih.' };
      return { value: r2(n) };
    };
    const interest = parseAmt(body.interest, 'Bunga');
    if (interest.error) return send(res, 400, { ok: false, error: interest.error });
    const interestTax = parseAmt(body.interestTax, 'Pajak bunga');
    if (interestTax.error) return send(res, 400, { ok: false, error: interestTax.error });
    const adminFee = parseAmt(body.adminFee, 'Biaya admin');
    if (adminFee.error) return send(res, 400, { ok: false, error: adminFee.error });
    // Biaya transfer antarbank per transaksi (tanggal, penerima, biaya).
    let transferFees = [];
    if (body.transferFees !== undefined) {
      if (!Array.isArray(body.transferFees)) return send(res, 400, { ok: false, error: 'Daftar biaya transfer tidak valid.' });
      for (const row of body.transferFees) {
        if (row && (row.auto || row.source === 'penggajian' || row.source === 'pengeluaran')) continue; // baris otomatis tidak disimpan manual
        const date = String((row && row.date) || '');
        const recipient = String((row && row.recipient) || '').trim();
        const amt = Number(row && row.amount);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 7) !== month) return send(res, 400, { ok: false, error: 'Tanggal biaya transfer harus di dalam bulan mutasi ' + month + '.' });
        if (!recipient) return send(res, 400, { ok: false, error: 'Isi transfer ke siapa untuk tiap biaya transfer.' });
        if (!isFinite(amt) || amt <= 0) return send(res, 400, { ok: false, error: 'Biaya transfer harus lebih dari 0.' });
        const rowId = String((row && row.id) || '') || newId();
        const oldRow = ((statementFor(month) || {}).transferFees || []).find(t => t.id === rowId);
        transferFees.push({ id: rowId, date, recipient, amount: r2(amt), source: (row && row.source === 'pdf') || (oldRow && oldRow.source === 'pdf') ? 'pdf' : 'manual' });
      }
    } else {
      const old = statementFor(month);
      transferFees = old ? old.transferFees : [];
    }
    db.bankStatements = db.bankStatements || {};
    if (interest.value == null && interestTax.value == null && adminFee.value == null && !transferFees.length) {
      delete db.bankStatements[month];
    } else {
      db.bankStatements[month] = { interest: interest.value, interestTax: interestTax.value, adminFee: adminFee.value, transferFees };
    }
    // Biaya admin bulan ini dihitung ulang (mutasi menggantikan otomatis,
    // atau otomatis berlaku lagi bila isian mutasi dikosongkan/dihapus).
    if (db.bankFeeCharges) delete db.bankFeeCharges[month];
    saveDb(db);
    const fin = financeForMonth(month);
    return send(res, 200, { ok: true, bankStatement: fin.bankStatement, rekening: fin.rekening, total: fin.total, incomeTotal: fin.incomeTotal, expenseTotal: fin.expenseTotal });
  }
  if (p === '/api/bank-statement' && req.method === 'DELETE') {
    const month = String(url.searchParams.get('month') || body.month || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return send(res, 400, { ok: false, error: 'Bulan tidak valid.' });
    db.bankStatements = db.bankStatements || {};
    delete db.bankStatements[month];
    if (db.bankFeeCharges) delete db.bankFeeCharges[month];
    saveDb(db);
    const fin = financeForMonth(month);
    return send(res, 200, { ok: true, bankStatement: fin.bankStatement, rekening: fin.rekening, total: fin.total });
  }
  // ----- Upload PDF Mutasi Bank: pratinjau (tidak menyimpan apa pun) -----
  if (p === '/api/bank-statement/pdf/preview' && req.method === 'POST') {
    const up = decodePdfUpload(body);
    if (up.error) return send(res, 400, { ok: false, error: up.error });
    let parsed;
    try { parsed = parseBankStatementPdf(up.buf); }
    catch { parsed = { readable: false, message: 'PDF tidak bisa dibaca otomatis. Isi manual seperti biasa; arsip PDF tetap bisa disimpan.', detectedMonth: null, interest: null, interestTax: null, adminFee: null, transferFees: [] }; }
    const month = parsed.detectedMonth || MONTH_NOW();
    const fin = financeForMonth(month);
    const archives = bankArchiveList();
    return send(res, 200, {
      ok: true,
      readable: parsed.readable,
      message: parsed.message,
      detectedMonth: parsed.detectedMonth,
      interest: parsed.interest,
      interestTax: parsed.interestTax,
      adminFee: parsed.adminFee,
      transferFees: parsed.transferFees,
      // Isian yang sudah ada di bulan terdeteksi, untuk pencocokan
      // anti-dobel biaya transfer dan pengisian awal pratinjau.
      existing: fin.bankStatement,
      archiveExists: archives.some(a => a.month === month && a.exists),
      archives,
    });
  }
  // ----- Upload PDF Mutasi Bank: simpan arsip + isian hasil pratinjau -----
  if (p === '/api/bank-statement/pdf/save' && req.method === 'POST') {
    const month = String(body.month || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return send(res, 400, { ok: false, error: 'Pilih bulan mutasi yang valid.' });
    const up = decodePdfUpload(body);
    if (up.error) return send(res, 400, { ok: false, error: up.error });
    const parseAmt = (v, label) => {
      if (v === null || v === undefined || v === '') return { value: null };
      const n = Number(v);
      if (!isFinite(n) || n < 0) return { error: label + ' harus berupa angka 0 atau lebih.' };
      return { value: r2(n) };
    };
    const interest = parseAmt(body.interest, 'Bunga');
    if (interest.error) return send(res, 400, { ok: false, error: interest.error });
    const interestTax = parseAmt(body.interestTax, 'Pajak bunga');
    if (interestTax.error) return send(res, 400, { ok: false, error: interestTax.error });
    const adminFee = parseAmt(body.adminFee, 'Biaya admin');
    if (adminFee.error) return send(res, 400, { ok: false, error: adminFee.error });
    const newFees = [];
    if (body.transferFees !== undefined) {
      if (!Array.isArray(body.transferFees)) return send(res, 400, { ok: false, error: 'Daftar biaya transfer tidak valid.' });
      for (const row of body.transferFees) {
        if (!row || row.include === false) continue; // sudah tercatat / tidak dipilih admin
        const date = String(row.date || '');
        const recipient = String(row.recipient || '').trim();
        const amt = Number(row.amount);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 7) !== month) return send(res, 400, { ok: false, error: 'Tanggal biaya transfer harus di dalam bulan mutasi ' + month + '.' });
        if (!recipient) return send(res, 400, { ok: false, error: 'Isi transfer ke siapa untuk tiap biaya transfer.' });
        if (!isFinite(amt) || amt <= 0) return send(res, 400, { ok: false, error: 'Biaya transfer harus lebih dari 0.' });
        newFees.push({ id: newId(), date, recipient, amount: r2(amt), source: 'pdf' });
      }
    }
    // Arsip per bulan: upload ulang bulan yang sama mengganti arsip lama
    // hanya setelah konfirmasi admin (replaceArchive).
    db.bankStatementArchives = db.bankStatementArchives || {};
    const archivePath = path.join(BANK_ARCHIVE_DIR, month + '.pdf');
    if (fs.existsSync(archivePath) && body.replaceArchive !== true) {
      return send(res, 409, { ok: false, code: 'archive-exists', error: 'Arsip PDF bulan ' + month + ' sudah ada. Ganti dengan berkas baru ini?' });
    }
    fs.mkdirSync(BANK_ARCHIVE_DIR, { recursive: true });
    const tmpPath = archivePath + '.tmp';
    fs.writeFileSync(tmpPath, up.buf);
    fs.renameSync(tmpPath, archivePath);
    db.bankStatementArchives[month] = {
      filename: safePdfFilename(body.filename, month),
      uploadedAt: new Date().toISOString(),
      size: up.buf.length,
      sha256: crypto.createHash('sha256').update(up.buf).digest('hex'),
    };
    // Isian bulan itu diisi dari pratinjau yang disetujui admin (anti-dobel:
    // baris biaya transfer lama tetap, hanya baris terpilih yang ditambah).
    const old = statementFor(month);
    const transferFees = [...(old ? old.transferFees : []), ...newFees];
    db.bankStatements = db.bankStatements || {};
    if (interest.value == null && interestTax.value == null && adminFee.value == null && !transferFees.length) {
      delete db.bankStatements[month];
    } else {
      db.bankStatements[month] = { interest: interest.value, interestTax: interestTax.value, adminFee: adminFee.value, transferFees };
    }
    if (db.bankFeeCharges) delete db.bankFeeCharges[month];
    saveDb(db);
    const fin = financeForMonth(month);
    return send(res, 200, {
      ok: true, month, addedTransferFees: newFees.length,
      bankStatement: fin.bankStatement, archives: bankArchiveList(),
      rekening: fin.rekening, total: fin.total,
    });
  }
  if (p === '/api/bank-statement/archives' && req.method === 'GET') {
    return send(res, 200, { ok: true, archives: bankArchiveList() });
  }
  if (p === '/api/bank-statement/archive' && req.method === 'GET') {
    const month = String(url.searchParams.get('month') || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return send(res, 400, { ok: false, error: 'Bulan tidak valid.' });
    const archivePath = path.join(BANK_ARCHIVE_DIR, month + '.pdf');
    if (!fs.existsSync(archivePath)) return send(res, 404, { ok: false, error: 'Arsip PDF bulan ' + month + ' tidak ditemukan.' });
    const meta = (db.bankStatementArchives || {})[month] || {};
    const filename = safePdfFilename(meta.filename, month);
    const inline = url.searchParams.get('inline') === '1';
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Length': fs.statSync(archivePath).size,
      'Content-Disposition': (inline ? 'inline' : 'attachment') + '; filename="' + filename.replace(/"/g, '') + '"',
    });
    return fs.createReadStream(archivePath).pipe(res);
  }
  // ---------- Biaya admin / bunga per transaksi ----------
  // Bukan setting Pengaturan: admin mengisi nominalnya di tiap form
  // transaksi keluar yang dibayar via transfer (Pengeluaran, Bayar Gaji).
  // Bila > 0, server membuat catatan pengeluaran TERPISAH dari Rekening
  // berkategori "Biaya Admin / Bunga" yang tertaut ke sumbernya (feeFor).
  // Catatan itu ikut berubah/dihapus mengikuti sumbernya dan tidak bisa
  // dibuat/diubah/dihapus manual (pola sama seperti Biaya Admin Bank).
  const RE_BANK_FEE_CAT = /biaya[_\s-]?admin[_\s-]?bank/i;
  const RE_ADMIN_FEE_CAT = /biaya[\s_\-]*admin[\s_\-]*(\/[\s_\-]*)?bunga/i;
  const TRANSFER_FEE_CATEGORY = 'Biaya Transfer';
  const RE_PAJAK_BUNGA_CAT = /pajak[_\s-]?bunga/i;
  const RE_BUNGA_BANK_CAT = /bunga[_\s-]?bank/i;
  const RE_BIAYA_TRANSFER_CAT = /^biaya[_\s-]?transfer$/i;
  const isAutoExpenseCategory = cat => RE_BANK_FEE_CAT.test(cat) || RE_ADMIN_FEE_CAT.test(cat) || RE_PAJAK_BUNGA_CAT.test(cat) || RE_BUNGA_BANK_CAT.test(cat) || RE_BIAYA_TRANSFER_CAT.test(cat);
  const autoCategoryError = cat => RE_BANK_FEE_CAT.test(cat)
    ? 'Biaya Admin Bank tercatat dari pengaturan/Mutasi Bank, tidak bisa dibuat manual.'
    : RE_BIAYA_TRANSFER_CAT.test(cat)
      ? 'Biaya Transfer dicatat per transaksi lewat tombol Mutasi Bank di Keuangan, tidak bisa dibuat manual.'
      : (RE_PAJAK_BUNGA_CAT.test(cat) || RE_BUNGA_BANK_CAT.test(cat))
        ? 'Bunga dan pajak bunga dicatat lewat tombol Mutasi Bank di Keuangan, tidak bisa dibuat manual.'
      : 'Biaya Transfer tercatat otomatis dari transaksi sumbernya atau lewat Mutasi Bank, tidak bisa dibuat manual.';
  const normTransferFee = v => { const n = Math.floor(Number(v) || 0); return n > 0 ? n : 0; };
  const findFeeExpense = (kind, id) => (db.expenses || []).find(e => e.feeFor && e.feeFor.kind === kind && e.feeFor.id === id);
  // Sinkronkan catatan biaya tertaut: buat/perbarui bila metode transfer &
  // biaya > 0, hapus bila tidak. source: {kind, id, date, method, fee, label}.
  function syncTransferFee(source) {
    const fee = source.method === 'transfer' ? normTransferFee(source.fee) : 0;
    const old = findFeeExpense(source.kind, source.id);
    if (fee <= 0) {
      if (old) db.expenses = db.expenses.filter(e => e.id !== old.id);
      return null;
    }
    const recipient = source.recipient || source.label;
    const srcLabel = source.kind === 'slip' ? 'penggajian' : 'pengeluaran';
    if (old) {
      old.amount = fee;
      old.date = source.date || old.date;
      old.category = TRANSFER_FEE_CATEGORY;
      old.feeRecipient = recipient;
      old.description = 'Biaya transfer ke ' + recipient + ' (otomatis dari ' + srcLabel + ')';
      return old.id;
    }
    db.counters.expense += 1;
    const rec = {
      id: newId(), category: TRANSFER_FEE_CATEGORY,
      description: 'Biaya transfer ke ' + recipient + ' (otomatis dari ' + srcLabel + ')',
      amount: fee, method: 'transfer', date: source.date || TODAY(),
      eventId: null, feeFor: { kind: source.kind, id: source.id }, feeRecipient: recipient, auto: true,
    };
    db.expenses.push(rec);
    return rec.id;
  }
  if (p === '/api/expenses' && req.method === 'POST') {
    const amount = Number(body.amount);
    if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Nominal tidak valid.' });
    const cat = String(body.category || 'Lainnya');
    if (isAutoExpenseCategory(cat)) return send(res, 400, { ok: false, error: autoCategoryError(cat) });
    // Tautan acara/konser (opsional): bila diisi, acaranya harus ada.
    const eventId = (body.eventId || '').toString().trim() || null;
    if (eventId && !(db.events || []).find(x => x.id === eventId)) return send(res, 400, { ok: false, error: 'Acara tidak ditemukan.' });
    db.counters.expense += 1;
    const ex = { id: newId(), category: body.category || 'Lainnya', description: (body.description || '').trim(), amount, method: body.method || 'tunai', date: body.date || TODAY(), eventId };
    db.expenses.push(ex);
    // Biaya admin/bunga per transaksi (hanya bila via transfer).
    ex.transferFee = ex.method === 'transfer' ? normTransferFee(body.transferFee) : 0;
    syncTransferFee({ kind: 'expense', id: ex.id, date: ex.date, method: ex.method, fee: ex.transferFee, label: ex.description || ex.category, recipient: ex.description || ex.category });
    saveDb(db);
    return send(res, 200, { ok: true, expense: ex });
  }
  const expMatch = p.match(/^\/api\/expenses\/([A-Za-z0-9]+)$/);
  if (expMatch && req.method === 'DELETE') {
    const ex = db.expenses.find(e => e.id === expMatch[1]);
    if (ex && ex.feeFor) return send(res, 400, { ok: false, error: 'Biaya Transfer tercatat otomatis dari transaksi sumbernya — hapus dari pengeluaran/gaji sumbernya.' });
    db.expenses = db.expenses.filter(e => e.id !== expMatch[1]);
    // Hapus catatan biaya admin/bunga yang tertaut ke pengeluaran ini.
    db.expenses = db.expenses.filter(e => !(e.feeFor && e.feeFor.kind === 'expense' && e.feeFor.id === expMatch[1]));
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // Ubah pengeluaran (tetap tolak kategori otomatis seperti POST).
  if (expMatch && req.method === 'PUT') {
    const ex = db.expenses.find(e => e.id === expMatch[1]);
    if (!ex) return send(res, 404, { ok: false, error: 'Pengeluaran tidak ditemukan.' });
    if (ex.feeFor) return send(res, 400, { ok: false, error: 'Biaya Transfer tercatat otomatis dari transaksi sumbernya — ubah dari pengeluaran/gaji sumbernya.' });
    if (body.category !== undefined) {
      const cat = String(body.category || 'Lainnya');
      if (isAutoExpenseCategory(cat)) return send(res, 400, { ok: false, error: autoCategoryError(cat) });
      ex.category = cat;
    }
    if (body.description !== undefined) ex.description = String(body.description || '').trim();
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Nominal tidak valid.' });
      ex.amount = amount;
    }
    if (body.method !== undefined) {
      if (!['tunai', 'transfer'].includes(body.method)) return send(res, 400, { ok: false, error: 'Metode tidak dikenal.' });
      ex.method = body.method;
    }
    if (body.date !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
      ex.date = body.date;
    }
    if (body.eventId !== undefined) {
      const eventId = (body.eventId || '').toString().trim() || null;
      if (eventId && !(db.events || []).find(x => x.id === eventId)) return send(res, 400, { ok: false, error: 'Acara tidak ditemukan.' });
      ex.eventId = eventId;
    }
    // Biaya admin/bunga mengikuti metode & nominal terbaru (0 / bukan
    // transfer = catatan tertaut dihapus oleh syncTransferFee).
    ex.transferFee = ex.method === 'transfer' ? normTransferFee(body.transferFee !== undefined ? body.transferFee : ex.transferFee) : 0;
    syncTransferFee({ kind: 'expense', id: ex.id, date: ex.date, method: ex.method, fee: ex.transferFee, label: ex.description || ex.category, recipient: ex.description || ex.category });
    saveDb(db);
    return send(res, 200, { ok: true, expense: ex });
  }
  // ----- Acara/konser (Menu Konser) -----
  // Staff acara: {kind:'teacher', teacherId, name} / {kind:'admin', name:'Admin'}
  // / {kind:'crew', name}. Nama guru selalu diambil dari data guru terbaru.
  const normEventStaff = arr => {
    const out = [];
    const seen = new Set();
    for (const s of (Array.isArray(arr) ? arr : [])) {
      if (!s || typeof s !== 'object') continue;
      if (s.kind === 'teacher') {
        const t = db.teachers.find(x => x.id === s.teacherId);
        if (!t) continue;
        const k = 't:' + t.id;
        if (seen.has(k)) continue; seen.add(k);
        out.push({ kind: 'teacher', teacherId: t.id, name: t.name });
      } else if (s.kind === 'admin') {
        if (seen.has('admin')) continue; seen.add('admin');
        out.push({ kind: 'admin', name: 'Admin' });
      } else if (s.kind === 'crew') {
        const name = String(s.name || '').trim();
        if (!name) continue;
        const k = 'c:' + name.toLowerCase();
        if (seen.has(k)) continue; seen.add(k);
        out.push({ kind: 'crew', name });
      }
    }
    return out;
  };
  const eventTotals = id => {
    const list = db.expenses.filter(e => e.eventId === id);
    return { count: list.length, total: list.reduce((a, e) => a + (Number(e.amount) || 0), 0) };
  };
  if (p === '/api/events' && req.method === 'GET') {
    const list = [...(db.events || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(a.name).localeCompare(String(b.name)));
    return send(res, 200, { ok: true, events: list.map(ev => ({ ...ev, ...eventTotals(ev.id) })) });
  }
  if (p === '/api/events' && req.method === 'POST') {
    const name = String(body.name || '').trim();
    if (!name) return send(res, 400, { ok: false, error: 'Nama acara wajib diisi.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
    const ev = { id: newId(), name, date: body.date, location: String(body.location || '').trim(), staff: normEventStaff(body.staff) };
    db.events.push(ev);
    saveDb(db);
    return send(res, 200, { ok: true, event: { ...ev, ...eventTotals(ev.id) } });
  }
  const evMatch = p.match(/^\/api\/events\/([A-Za-z0-9]+)$/);
  if (evMatch && req.method === 'GET') {
    const ev = (db.events || []).find(x => x.id === evMatch[1]);
    if (!ev) return send(res, 404, { ok: false, error: 'Acara tidak ditemukan.' });
    const expenses = db.expenses.filter(e => e.eventId === ev.id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return send(res, 200, { ok: true, event: { ...ev, ...eventTotals(ev.id) }, expenses });
  }
  if (evMatch && req.method === 'PUT') {
    const ev = (db.events || []).find(x => x.id === evMatch[1]);
    if (!ev) return send(res, 404, { ok: false, error: 'Acara tidak ditemukan.' });
    if (body.name !== undefined) {
      const name = String(body.name || '').trim();
      if (!name) return send(res, 400, { ok: false, error: 'Nama acara wajib diisi.' });
      ev.name = name;
    }
    if (body.date !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
      ev.date = body.date;
    }
    if (body.location !== undefined) ev.location = String(body.location || '').trim();
    if (body.staff !== undefined) ev.staff = normEventStaff(body.staff);
    saveDb(db);
    return send(res, 200, { ok: true, event: { ...ev, ...eventTotals(ev.id) } });
  }
  if (evMatch && req.method === 'DELETE') {
    const ev = (db.events || []).find(x => x.id === evMatch[1]);
    if (!ev) return send(res, 404, { ok: false, error: 'Acara tidak ditemukan.' });
    // Hapus acara TIDAK menghapus pengeluarannya — tautannya dilepas saja.
    for (const e of db.expenses) if (e.eventId === ev.id) e.eventId = null;
    db.events = db.events.filter(x => x.id !== evMatch[1]);
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/transfer' && req.method === 'POST') {
    const amount = Number(body.amount);
    if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Nominal tidak valid.' });
    if (body.from === body.to) return send(res, 400, { ok: false, error: 'Dompet asal dan tujuan sama.' });
    if (!['tunai', 'rekening'].includes(body.from) || !['tunai', 'rekening'].includes(body.to)) return send(res, 400, { ok: false, error: 'Dompet tidak dikenal.' });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : TODAY();
    const tr = { id: newId(), from: body.from, to: body.to, amount, date };
    db.transfers.push(tr);
    saveDb(db);
    return send(res, 200, { ok: true, transfer: tr });
  }
  // Daftar pindah dana per bulan.
  if (p === '/api/transfers' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    const list = db.transfers.filter(t => (t.date || '').startsWith(month)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return send(res, 200, { ok: true, month, transfers: list });
  }
  const trMatch = p.match(/^\/api\/transfers\/([A-Za-z0-9]+)$/);
  if (trMatch && req.method === 'PUT') {
    const tr = db.transfers.find(x => x.id === trMatch[1]);
    if (!tr) return send(res, 404, { ok: false, error: 'Pindah dana tidak ditemukan.' });
    const from = body.from !== undefined ? body.from : tr.from;
    const to = body.to !== undefined ? body.to : tr.to;
    if (!['tunai', 'rekening'].includes(from) || !['tunai', 'rekening'].includes(to)) return send(res, 400, { ok: false, error: 'Dompet tidak dikenal.' });
    if (from === to) return send(res, 400, { ok: false, error: 'Dompet asal dan tujuan sama.' });
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Nominal tidak valid.' });
      tr.amount = amount;
    }
    if (body.date !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
      tr.date = body.date;
    }
    tr.from = from;
    tr.to = to;
    saveDb(db);
    return send(res, 200, { ok: true, transfer: tr });
  }
  if (trMatch && req.method === 'DELETE') {
    const tr = db.transfers.find(x => x.id === trMatch[1]);
    if (!tr) return send(res, 404, { ok: false, error: 'Pindah dana tidak ditemukan.' });
    db.transfers = db.transfers.filter(x => x.id !== trMatch[1]);
    saveDb(db);
    return send(res, 200, { ok: true });
  }

  if (p === '/api/templates' && req.method === 'GET') {
    return send(res, 200, {
      ok: true,
      templates: db.templates.map(t => {
        const s = db.students.find(x => x.id === t.studentId) || {};
        return {
          ...t,
          studentName: s.name || '(murid dihapus)', studentNim: s.nim || '', studentPhone: s.phone || '',
          teacherName: (db.teachers.find(x => x.id === t.teacherId) || {}).name || '',
        };
      }),
    });
  }
  if (p === '/api/templates' && req.method === 'POST') {
    const st = db.students.find(s => s.id === body.studentId);
    if (!st || !st.active) return send(res, 400, { ok: false, error: 'Pilih murid aktif dulu.' });
    const enr = openEnrollments(st).find(e => e.class === body.class);
    if (!enr) return send(res, 400, { ok: false, error: `${st.name} tidak sedang/akan mengambil kelas ${body.class}. Kelas yang berlaku: ${classListLabel(st)}.` });
    if (body.teacherId !== enr.teacherId) return send(res, 400, { ok: false, error: `Guru kelas ${body.class} untuk ${st.name} adalah ${((db.teachers.find(t => t.id === enr.teacherId) || {}).name || '(tidak ada)')}.` });
    const day = Number(body.day);
    if (isNaN(day) || day < 0 || day > 6) return send(res, 400, { ok: false, error: 'Hari tidak valid.' });
    const sessions = Number(body.sessions) || 1;
    if (sessions < 1 || sessions > 4) return send(res, 400, { ok: false, error: 'Jumlah sesi harus 1–4.' });
    if (!/^\d{2}:\d{2}$/.test(body.time || '')) return send(res, 400, { ok: false, error: 'Jam tidak valid (HH:MM).' });
    const room = body.room || 'Ruangan A';
    if (!(db.settings.rooms || []).includes(room)) return send(res, 400, { ok: false, error: 'Ruangan tidak dikenal.' });
    const freqErr = templateFreqError(st, enr, 0, null);
    if (freqErr) return send(res, 400, { ok: false, error: freqErr });
    // Template kelas yang baru berlaku bulan depan baru terbentuk mulai
    // bulan itu; template kelas yang akan ditinggalkan berhenti di bulan
    // terakhirnya.
    const fromMonth = enr.since && enr.since > MONTH_NOW() ? enr.since : null;
    const untilMonth = enr.until || null;
    const conflict = findTemplateConflict({ day, time: body.time, sessions, room, teacherId: enr.teacherId, studentId: st.id, fromMonth, untilMonth });
    if (conflict) return send(res, 400, { ok: false, error: conflict.message });
    db.counters.template += 1;
    const t = { id: 'TPL' + db.counters.template, day, studentId: st.id, class: enr.class, teacherId: enr.teacherId, time: body.time, sessions, room, ...(fromMonth ? { fromMonth } : {}), ...(untilMonth ? { untilMonth } : {}) };
    db.templates.push(t);
    saveDb(db);
    return send(res, 200, { ok: true, template: t });
  }
  const tplMatch = p.match(/^\/api\/templates\/([A-Za-z0-9]+)$/);
  if (tplMatch && req.method === 'DELETE') {
    db.templates = db.templates.filter(t => t.id !== tplMatch[1]);
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // Ubah template mingguan (validasi bentrok sama seperti tambah template,
  // template yang diubah dikecualikan dari pengecekan).
  if (tplMatch && req.method === 'PUT') {
    const t = db.templates.find(x => x.id === tplMatch[1]);
    if (!t) return send(res, 404, { ok: false, error: 'Template tidak ditemukan.' });
    const st = db.students.find(s => s.id === body.studentId);
    if (!st || !st.active) return send(res, 400, { ok: false, error: 'Pilih murid aktif dulu.' });
    const enr = openEnrollments(st).find(e => e.class === body.class) || enrForMonth(st, body.class, MONTH_NOW());
    if (!enr || (enr.until && enr.until < MONTH_NOW())) return send(res, 400, { ok: false, error: `${st.name} tidak sedang/akan mengambil kelas ${body.class}. Kelas yang berlaku: ${classListLabel(st)}.` });
    if (body.teacherId !== enr.teacherId) return send(res, 400, { ok: false, error: `Guru kelas ${body.class} untuk ${st.name} adalah ${((db.teachers.find(x => x.id === enr.teacherId) || {}).name || '(tidak ada)')}.` });
    const day = Number(body.day);
    if (isNaN(day) || day < 0 || day > 6) return send(res, 400, { ok: false, error: 'Hari tidak valid.' });
    const sessions = Number(body.sessions) || 1;
    if (sessions < 1 || sessions > 4) return send(res, 400, { ok: false, error: 'Jumlah sesi harus 1–4.' });
    if (!/^\d{2}:\d{2}$/.test(body.time || '')) return send(res, 400, { ok: false, error: 'Jam tidak valid (HH:MM).' });
    const room = body.room || 'Ruangan A';
    if (!(db.settings.rooms || []).includes(room)) return send(res, 400, { ok: false, error: 'Ruangan tidak dikenal.' });
    // Batas frekuensi hanya dicek bila template dipindah ke murid/kelas lain;
    // mengubah hari/jam template yang sama tetap boleh walau jumlah template
    // sudah mencapai/melebihi frekuensi (mis. frekuensi baru saja diturunkan).
    if (st.id !== t.studentId || enr.class !== t.class) {
      const freqErr = templateFreqError(st, enr, 0, t.id);
      if (freqErr) return send(res, 400, { ok: false, error: freqErr });
    }
    const conflict = findTemplateConflict({ day, time: body.time, sessions, room, teacherId: enr.teacherId, studentId: st.id, excludeId: t.id, fromMonth: t.fromMonth || null, untilMonth: t.untilMonth || null });
    if (conflict) return send(res, 400, { ok: false, error: conflict.message });
    Object.assign(t, { day, studentId: st.id, class: enr.class, teacherId: enr.teacherId, time: body.time, sessions, room });
    saveDb(db);
    return send(res, 200, { ok: true, template: t });
  }
  // Buat template semua kelas murid sekaligus: validasi SEMUA baris dulu,
  // bila satu baris gagal tidak ada yang tersimpan.
  if (p === '/api/templates/batch' && req.method === 'POST') {
    const st = db.students.find(s => s.id === body.studentId);
    if (!st || !st.active) return send(res, 400, { ok: false, error: 'Pilih murid aktif dulu.' });
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length) return send(res, 400, { ok: false, error: 'Tidak ada baris jadwal.' });
    const checked = [];
    for (const [i, r] of rows.entries()) {
      const label = `Baris ${i + 1}`;
      const enr = openEnrollments(st).find(e => e.class === r.class);
      if (!enr) return send(res, 400, { ok: false, error: `${label}: ${st.name} tidak sedang/akan mengambil kelas ${r.class}.` });
      const day = Number(r.day);
      if (isNaN(day) || day < 0 || day > 6) return send(res, 400, { ok: false, error: `${label}: Hari tidak valid.` });
      const sessions = Number(r.sessions) || 1;
      if (sessions < 1 || sessions > 4) return send(res, 400, { ok: false, error: `${label}: Jumlah sesi harus 1–4.` });
      if (!/^\d{2}:\d{2}$/.test(r.time || '')) return send(res, 400, { ok: false, error: `${label}: Jam tidak valid (HH:MM).` });
      const room = r.room || 'Ruangan A';
      if (!(db.settings.rooms || []).includes(room)) return send(res, 400, { ok: false, error: `${label}: Ruangan tidak dikenal.` });
      const freqErr = templateFreqError(st, enr, checked.filter(c => c.class === enr.class).length, null);
      if (freqErr) return send(res, 400, { ok: false, error: `${label}: ${freqErr}` });
      const fromMonth = enr.since && enr.since > MONTH_NOW() ? enr.since : null;
      const untilMonth = enr.until || null;
      const cand = { day, time: r.time, sessions, room, teacherId: enr.teacherId, studentId: st.id, fromMonth, untilMonth };
      const conflict = findTemplateConflict(cand) || conflictWithList(cand, checked);
      if (conflict) return send(res, 400, { ok: false, error: `${label}: ${conflict.message}` });
      checked.push({ ...cand, class: enr.class, label: `${r.time} · ${st.name} · ${enr.class} · ${room}` });
    }
    const created = [];
    for (const c of checked) {
      db.counters.template += 1;
      const t = { id: 'TPL' + db.counters.template, day: c.day, studentId: st.id, class: c.class, teacherId: c.teacherId, time: c.time, sessions: c.sessions, room: c.room, ...(c.fromMonth ? { fromMonth: c.fromMonth } : {}), ...(c.untilMonth ? { untilMonth: c.untilMonth } : {}) };
      db.templates.push(t);
      created.push(t);
    }
    saveDb(db);
    return send(res, 200, { ok: true, templates: created });
  }
  // Terapkan template mingguan ke satu tanggal tertentu. Jadwal yang pernah
  // dihapus di tanggal itu ikut terbentuk lagi (penanda "dilewati"-nya
  // dibersihkan), tapi template yang bentrok dengan jadwal yang sudah ada
  // tetap dilewati.
  if (p === '/api/templates/apply' && req.method === 'POST') {
    const date = body.date || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
    const day = new Date(date + 'T00:00:00').getDay();
    db.slotOverrides = (db.slotOverrides || []).filter(o => !(o.key.endsWith('-' + date) && o.action === 'deleted'));
    const manual = db.manualSlots.filter(x => x.date === date).map(s => ({ ...s, studentName: (db.students.find(x => x.id === s.studentId) || {}).name || '' }));
    const accepted = [];
    const skipped = [];
    for (const t of db.templates.filter(x => x.day === day && templateInMonth(x, date.slice(0, 7))).sort((a, b) => a.time.localeCompare(b.time))) {
      const st = db.students.find(s => s.id === t.studentId) || {};
      const cand = { time: t.time, sessions: t.sessions, room: t.room, teacherId: t.teacherId, studentId: t.studentId };
      const conflict = conflictWithList(cand, [...manual, ...accepted]);
      const key = `tpl-${t.id}-${date}`;
      if (conflict) {
        if (!db.slotOverrides.some(o => o.key === key)) db.slotOverrides.push({ key, action: 'deleted' });
        skipped.push({ templateId: t.id, studentName: st.name || '(murid dihapus)', class: t.class, time: t.time, reason: conflict.message });
      } else {
        accepted.push({ ...cand, class: t.class, studentName: st.name || '', label: `${t.time} · ${st.name || ''} · ${t.class} · ${t.room}` });
      }
    }
    saveDb(db);
    return send(res, 200, { ok: true, date, applied: accepted.length, skipped });
  }

  if (p === '/api/schedule' && req.method === 'GET') {
    const date = url.searchParams.get('date') || TODAY();
    const slots = slotsOnDate(date);
    const att = db.attendance.filter(a => a.date === date);
    return send(res, 200, { ok: true, date, slots, attendance: att, holiday: pubHoliday(holidayOn(date)) });
  }
  // Kesiapan jadwal per murid aktif: sudah punya jadwal atau belum, dan
  // status bayar bulan itu (lunas bila semua tagihan kelasnya lunas).
  // Per kelas juga dikirim freq + templateCount (jumlah template mingguan
  // kelas itu) + weekCount (jumlah jadwal nyata kelas itu dalam minggu
  // Senin–Minggu yang memuat ?date=, template yang terbentuk + slot manual),
  // supaya pemilih murid di form template/jadwal harian tetap menampilkan
  // murid seminggu 2 kali sampai jadwalnya mencapai frekuensinya.
  if (p === '/api/schedule/readiness' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    const dateParam = url.searchParams.get('date');
    const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam || '') ? dateParam : TODAY();
    const base = new Date(baseDate + 'T00:00:00');
    const monday = new Date(base);
    monday.setDate(base.getDate() - ((base.getDay() + 6) % 7));
    const weekSlots = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      weekSlots.push(...slotsOnDate(ds));
    }
    const bills = billingForMonth(month);
    const students = db.students.filter(s => s.active).map(st => {
      const classes = openEnrollments(st).map(enr => {
        const bill = bills.find(b => b.studentId === st.id && b.class === enr.class);
        const tplCount = db.templates.filter(t => t.studentId === st.id && t.class === enr.class && (!t.untilMonth || t.untilMonth >= MONTH_NOW())).length;
        return {
          class: enr.class, type: enr.type, freq: freqOf(enr),
          teacherId: enr.teacherId, since: enr.since || null, until: enr.until || null,
          teacherName: (db.teachers.find(t => t.id === enr.teacherId) || {}).name || '',
          templateCount: tplCount,
          weekCount: weekSlots.filter(s => s.studentId === st.id && s.class === enr.class).length,
          hasSchedule: tplCount > 0 || db.manualSlots.some(s => s.studentId === st.id && s.class === enr.class && s.date >= TODAY()),
          paid: bill ? bill.status === 'lunas' : null,
        };
      });
      const known = classes.filter(c => c.paid !== null);
      return {
        studentId: st.id, name: st.name, nim: st.nim, phone: st.phone,
        hasSchedule: classes.some(c => c.hasSchedule),
        templateCount: db.templates.filter(t => t.studentId === st.id).length,
        manualCount: db.manualSlots.filter(s => s.studentId === st.id).length,
        paid: known.length ? known.every(c => c.paid) : null,
        classes,
      };
    });
    return send(res, 200, { ok: true, month, students });
  }
  // Jadwal lengkap dalam satu permintaan (jadwal harian + template + tanggal merah).
  if (p === '/api/jadwal-data' && req.method === 'GET') {
    const date = url.searchParams.get('date') || TODAY();
    const slots = slotsOnDate(date);
    const templates = db.templates.map(t => {
      const s = db.students.find(x => x.id === t.studentId) || {};
      return { ...t, studentName: s.name || '(murid dihapus)', studentNickname: s.nickname || '', studentNim: s.nim || '', studentPhone: s.phone || '', teacherName: (db.teachers.find(x => x.id === t.teacherId) || {}).name || '' };
    });
    return send(res, 200, {
      ok: true, date,
      slots, attendance: db.attendance.filter(a => a.date === date),
      holiday: pubHoliday(holidayOn(date)),
      templates,
      holidays: [...db.holidays].sort((a, b) => a.date.localeCompare(b.date)).map(pubHoliday),
    });
  }
  if (p === '/api/slots' && req.method === 'POST') {
    const date = body.date || TODAY();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
    const st = db.students.find(s => s.id === body.studentId);
    if (!st || !st.active) return send(res, 400, { ok: false, error: 'Pilih murid aktif dulu.' });
    const enr = segmentsOf(st, body.class).find(e => enrInMonth(e, date.slice(0, 7)));
    if (!enr) return send(res, 400, { ok: false, error: `${st.name} tidak mengambil kelas ${body.class} pada ${date.slice(0, 7)}. Kelas yang berlaku: ${classListLabel(st)}.` });
    if (body.teacherId !== enr.teacherId) return send(res, 400, { ok: false, error: `Guru kelas ${body.class} untuk ${st.name} adalah ${((db.teachers.find(t => t.id === enr.teacherId) || {}).name || '(tidak ada)')}.` });
    const sessions = Number(body.sessions) || 1;
    if (sessions < 1 || sessions > 4) return send(res, 400, { ok: false, error: 'Jumlah sesi harus 1–4.' });
    if (!/^\d{2}:\d{2}$/.test(body.time || '')) return send(res, 400, { ok: false, error: 'Jam tidak valid (HH:MM).' });
    const room = body.room || 'Ruangan A';
    if (!(db.settings.rooms || []).includes(room)) return send(res, 400, { ok: false, error: 'Ruangan tidak dikenal.' });
    const conflict = findConflict({ date, time: body.time, sessions, room, teacherId: enr.teacherId, studentId: st.id });
    if (conflict) return send(res, 400, { ok: false, error: conflict.message });
    db.counters.slot += 1;
    const m = { id: 'M' + db.counters.slot, date, studentId: st.id, class: enr.class, teacherId: enr.teacherId, time: body.time, sessions, room };
    db.manualSlots.push(m);
    saveDb(db);
    return send(res, 200, { ok: true, slot: m });
  }
  // Buat jadwal harian semua kelas murid sekaligus: validasi SEMUA baris
  // dulu, bila satu baris gagal tidak ada yang tersimpan.
  if (p === '/api/slots/batch' && req.method === 'POST') {
    const date = body.date || TODAY();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
    const st = db.students.find(s => s.id === body.studentId);
    if (!st || !st.active) return send(res, 400, { ok: false, error: 'Pilih murid aktif dulu.' });
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length) return send(res, 400, { ok: false, error: 'Tidak ada baris jadwal.' });
    const checked = [];
    for (const [i, r] of rows.entries()) {
      const label = `Baris ${i + 1}`;
      const enr = segmentsOf(st, r.class).find(e => enrInMonth(e, date.slice(0, 7)));
      if (!enr) return send(res, 400, { ok: false, error: `${label}: ${st.name} tidak mengambil kelas ${r.class} pada ${date.slice(0, 7)}.` });
      const sessions = Number(r.sessions) || 1;
      if (sessions < 1 || sessions > 4) return send(res, 400, { ok: false, error: `${label}: Jumlah sesi harus 1–4.` });
      if (!/^\d{2}:\d{2}$/.test(r.time || '')) return send(res, 400, { ok: false, error: `${label}: Jam tidak valid (HH:MM).` });
      const room = r.room || 'Ruangan A';
      if (!(db.settings.rooms || []).includes(room)) return send(res, 400, { ok: false, error: `${label}: Ruangan tidak dikenal.` });
      const cand = { time: r.time, sessions, room, teacherId: enr.teacherId, studentId: st.id };
      const conflict = findConflict({ date, ...cand }) || conflictWithList(cand, checked);
      if (conflict) return send(res, 400, { ok: false, error: `${label}: ${conflict.message}` });
      checked.push({ ...cand, class: enr.class, label: `${r.time} · ${st.name} · ${enr.class} · ${room}` });
    }
    const created = [];
    for (const c of checked) {
      db.counters.slot += 1;
      const m = { id: 'M' + db.counters.slot, date, studentId: st.id, class: c.class, teacherId: c.teacherId, time: c.time, sessions: c.sessions, room: c.room };
      db.manualSlots.push(m);
      created.push(m);
    }
    saveDb(db);
    return send(res, 200, { ok: true, slots: created });
  }
  // Ubah / hapus satu jadwal harian. Kunci bisa id slot manual ('M1') atau
  // kunci kemunculan template ('tpl-TPL1-2026-12-07'). Mengubah kemunculan
  // template menggantinya dengan slot manual di tanggal itu (template
  // mingguan tidak berubah); menghapusnya menandai dilewati supaya
  // pembentukan otomatis tidak menghidupkannya lagi di tanggal itu.
  const slotMatch = p.match(/^\/api\/slots\/([A-Za-z0-9-]+)$/);
  if (slotMatch && req.method === 'PUT') {
    const key = slotMatch[1].replace(/^man-/, ''); // kunci slot manual "man-<id>" -> id
    const time = body.time || '';
    const sessions = Number(body.sessions) || 1;
    const room = body.room || 'Ruangan A';
    if (!/^\d{2}:\d{2}$/.test(time)) return send(res, 400, { ok: false, error: 'Jam tidak valid (HH:MM).' });
    if (sessions < 1 || sessions > 4) return send(res, 400, { ok: false, error: 'Jumlah sesi harus 1–4.' });
    if (!(db.settings.rooms || []).includes(room)) return send(res, 400, { ok: false, error: 'Ruangan tidak dikenal.' });
    if (key.startsWith('tpl-')) {
      const m = key.match(/^tpl-([A-Za-z0-9]+)-(\d{4}-\d{2}-\d{2})$/);
      if (!m) return send(res, 400, { ok: false, error: 'Jadwal tidak ditemukan.' });
      const t = db.templates.find(x => x.id === m[1]);
      if (!t) return send(res, 400, { ok: false, error: 'Jadwal tidak ditemukan.' });
      const date = m[2];
      const conflict = findConflict({ date, time, sessions, room, teacherId: t.teacherId, studentId: t.studentId, exclude: { templateId: t.id } });
      if (conflict) return send(res, 400, { ok: false, error: conflict.message });
      if (!db.slotOverrides.some(o => o.key === key)) db.slotOverrides.push({ key, action: 'deleted' });
      db.attendance = db.attendance.filter(a => !(a.date === date && a.slotKey === key));
      db.counters.slot += 1;
      const s = { id: 'M' + db.counters.slot, date, studentId: t.studentId, class: t.class, teacherId: t.teacherId, time, sessions, room };
      db.manualSlots.push(s);
      saveDb(db);
      return send(res, 200, { ok: true, slot: s });
    }
    const s = db.manualSlots.find(x => x.id === key);
    if (!s) return send(res, 400, { ok: false, error: 'Jadwal tidak ditemukan.' });
    const conflict = findConflict({ date: s.date, time, sessions, room, teacherId: s.teacherId, studentId: s.studentId, exclude: { slotId: s.id } });
    if (conflict) return send(res, 400, { ok: false, error: conflict.message });
    Object.assign(s, { time, sessions, room });
    saveDb(db);
    return send(res, 200, { ok: true, slot: s });
  }
  if (slotMatch && req.method === 'DELETE') {
    const key = slotMatch[1].replace(/^man-/, ''); // kunci slot manual "man-<id>" -> id
    if (key.startsWith('tpl-')) {
      const m = key.match(/^tpl-([A-Za-z0-9]+)-(\d{4}-\d{2}-\d{2})$/);
      if (!m || !db.templates.some(x => x.id === m[1])) return send(res, 400, { ok: false, error: 'Jadwal tidak ditemukan.' });
      if (!db.slotOverrides.some(o => o.key === key)) db.slotOverrides.push({ key, action: 'deleted' });
      db.attendance = db.attendance.filter(a => !(a.date === m[2] && a.slotKey === key));
      saveDb(db);
      return send(res, 200, { ok: true });
    }
    const s = db.manualSlots.find(x => x.id === key);
    if (!s) return send(res, 400, { ok: false, error: 'Jadwal tidak ditemukan.' });
    db.manualSlots = db.manualSlots.filter(x => x.id !== key);
    db.attendance = db.attendance.filter(a => a.slotKey !== `man-${key}`);
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // Pindah Jadwal: pertemuan asal dicatat izin/sakit (tanpa mengurangi sisa
  // pertemuan), jadwal pengganti langsung dibuat. Khusus asal hari libur
  // SMC: pertemuan asal dicatat Libur (kepakai/hangus kuota bulan asal,
  // tanpa kewajiban pengganti) dan jadwal pindahan ikut kuota bulan
  // tanggal pindahannya — bukan pengganti gratis.
  if (p === '/api/slots/move' && req.method === 'POST') {
    const slotKey = String(body.slotKey || '');
    const origin = slotByKey(slotKey);
    if (!origin) return send(res, 400, { ok: false, error: 'Jadwal asal tidak ditemukan.' });
    const reason = body.reason || 'izin';
    if (!['libur', 'izin', 'sakit', 'guru'].includes(reason)) return send(res, 400, { ok: false, error: 'Alasan tidak valid.' });
    const newDate = body.newDate || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) return send(res, 400, { ok: false, error: 'Tanggal baru tidak valid.' });
    if (!/^\d{2}:\d{2}$/.test(body.newTime || '')) return send(res, 400, { ok: false, error: 'Jam baru tidak valid (HH:MM).' });
    const room = body.newRoom || origin.room;
    if (!(db.settings.rooms || []).includes(room)) return send(res, 400, { ok: false, error: 'Ruangan tidak dikenal.' });
    const originLibur = smcLiburOn(origin.date);
    if (reason === 'libur' && !originLibur) {
      const h = holidayOn(origin.date);
      return send(res, 400, { ok: false, error: h
        ? `${origin.date} adalah tanggal merah (${h.name}) tapi BUKAN libur SMC, jadi jadwalnya hari biasa — alasan pindah tidak bisa Libur. Pilih Izin/Sakit/Guru berhalangan, atau aktifkan dulu status Libur SMC tanggal itu di Jadwal > Tanggal Merah.`
        : `${origin.date} bukan hari libur SMC, jadi alasan pindah tidak bisa Libur. Pilih Izin/Sakit/Guru berhalangan.` });
    }
    if (originLibur && reason !== 'libur') return send(res, 400, { ok: false, error: `Jadwal asal jatuh pada libur SMC (${originLibur.name}, ${origin.date}), jadi pertemuan asal tetap dicatat Libur dan kepakai kuota bulan itu. Alasan pindah harus Libur SMC; jadwal pindahannya ikut kuota bulan tanggal pindahan.` });
    const destLibur = smcLiburOn(newDate);
    if (destLibur) return send(res, 400, { ok: false, error: `Tanggal tujuan ${newDate} adalah libur SMC (${destLibur.name}). Pilih tanggal lain yang bukan libur SMC.` });
    const moveStudent = db.students.find(s => s.id === origin.studentId);
    if (moveStudent && !segmentsOf(moveStudent, origin.class).some(e => enrInMonth(e, newDate.slice(0, 7)))) {
      return send(res, 400, { ok: false, error: `Jadwal pengganti kelas ${origin.class} tidak bisa dibuat pada ${newDate.slice(0, 7)} karena murid sudah tidak mengambil kelas itu di bulan tersebut (mis. pindah kelas).` });
    }
    const exclude = origin.kind === 'template' ? { templateId: origin.id } : { slotId: origin.id };
    const conflict = findConflict({ date: newDate, time: body.newTime, sessions: origin.sessions, room, teacherId: origin.teacherId, studentId: origin.studentId, exclude });
    if (conflict) return send(res, 400, { ok: false, error: conflict.message });
    const originStatus = reason === 'libur' ? 'Libur' : reason === 'sakit' ? 'Sakit' : 'Izin';
    db.attendance = db.attendance.filter(a => !(a.date === origin.date && a.slotKey === slotKey));
    db.attendance.push({ date: origin.date, slotKey, studentId: origin.studentId, status: originStatus });
    // Bila tanggal baru jatuh di hari yang sama dengan template asal, kemunculan
    // template di tanggal baru itu disembunyikan supaya jadwal tidak dobel.
    if (origin.kind === 'template' && newDate !== origin.date) {
      const wd = new Date(newDate + 'T00:00:00').getDay();
      if (wd === origin.day) {
        const newKey = `tpl-${origin.id}-${newDate}`;
        if (!db.slotOverrides.some(o => o.key === newKey)) db.slotOverrides.push({ key: newKey, action: 'moved' });
      }
    }
    db.counters.slot += 1;
    // Pindahan dari libur SMC ditandai movedFromLibur (bukan replacementFor)
    // supaya absensinya menghabiskan kuota bulan pindahan; pengganti
    // Izin/Sakit/guru tetap replacementFor dan tidak menghabiskan kuota.
    const m = reason === 'libur'
      ? { id: 'M' + db.counters.slot, date: newDate, studentId: origin.studentId, class: origin.class, teacherId: origin.teacherId, time: body.newTime, sessions: origin.sessions, room, movedFromLibur: slotKey, reason }
      : { id: 'M' + db.counters.slot, date: newDate, studentId: origin.studentId, class: origin.class, teacherId: origin.teacherId, time: body.newTime, sessions: origin.sessions, room, replacementFor: slotKey, reason };
    db.manualSlots.push(m);
    saveDb(db);
    return send(res, 200, { ok: true, slot: m, originStatus, quotaNote: reason === 'libur' ? 'Pertemuan asal tercatat Libur dan kepakai kuota bulan asal (hangus, tanpa pengganti wajib). Jadwal pindahan ikut kuota bulan tanggal pindahannya.' : 'Pertemuan asal tidak mengurangi kuota; jadwal pengganti tidak menghabiskan kuota.' });
  }
  if (p === '/api/rooms/availability' && req.method === 'GET') {
    const date = url.searchParams.get('date') || TODAY();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
    return send(res, 200, { ok: true, date, rooms: roomAvailability(date) });
  }
  if (p === '/api/attendance' && req.method === 'POST') {
    const { date, slotKey, studentId, status } = body;
    if (!['Hadir', 'Izin', 'Sakit', 'Alpa', 'Libur'].includes(status)) return send(res, 400, { ok: false, error: 'Status tidak valid.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
    const st = db.students.find(s => s.id === studentId);
    if (!st) return send(res, 400, { ok: false, error: 'Murid tidak ditemukan.' });
    if (status === 'Libur') {
      const originSlot = slotKey ? slotByKey(slotKey) : null;
      const effDate = originSlot ? originSlot.date : date;
      if (!smcLiburOn(effDate)) {
        const h = holidayOn(effDate);
        return send(res, 400, { ok: false, error: h
          ? `Status Libur hanya bisa dipilih pada hari libur SMC aktif. ${effDate} tanggal merah (${h.name}) tapi BUKAN libur SMC, jadi hari biasa — pilih Hadir/Izin/Sakit/Alpa.`
          : `Status Libur hanya bisa dipilih pada hari libur SMC aktif. ${effDate} bukan libur SMC — pilih Hadir/Izin/Sakit/Alpa.` });
      }
    }
    if (!slotKey) {
      // Absensi manual (tanpa jadwal), bobot 1 pertemuan — seperti aplikasi
      // asli: satu record per murid+kelas+tanggal, bisa diubah dengan kirim
      // ulang. Tidak boleh bentrok dengan absensi jadwal murid+kelas itu di
      // tanggal yang sama.
      const klass = body.class || body.cls || '';
      const enr = segmentsOf(st, klass).find(e => enrInMonth(e, date.slice(0, 7)));
      if (!enr) return send(res, 400, { ok: false, error: `${st.name} tidak mengambil kelas ${klass || '(belum dipilih)'} pada ${date.slice(0, 7)}. Kelas yang berlaku: ${classListLabel(st) || '(belum ada)'}.` });
      const clash = db.attendance.find(a => a.date === date && a.studentId === studentId && a.slotKey && ((slotByKey(a.slotKey) || {}).class === klass))
        || slotsOnDate(date).find(s => s.studentId === studentId && s.class === klass);
      if (clash) return send(res, 400, { ok: false, error: `Sudah ada jadwal/absensi untuk ${st.name} (${klass}) pada ${date}. Ubah statusnya di baris jadwal itu.` });
      // Upsert per murid+kelas+tanggal; id record dipertahankan bila sudah ada.
      const existing = db.attendance.find(a => a.date === date && !a.slotKey && a.studentId === studentId && a.class === klass);
      if (existing) { existing.status = status; saveDb(db); return send(res, 200, { ok: true }); }
      db.attendance.push({ id: newId(), date, slotKey: null, studentId, class: klass, status, manual: true });
      saveDb(db);
      return send(res, 200, { ok: true });
    }
    db.attendance = db.attendance.filter(a => !(a.date === date && a.slotKey === slotKey));
    db.attendance.push({ date, slotKey, studentId, status });
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // Hapus satu absensi jadwal (berdasarkan tanggal + slotKey). Record
  // absensi jadwal tidak punya id, jadi dihapus lewat query. Kuota dan
  // rekap dihitung ulang dari db.attendance, jadi penghapusan otomatis
  // mengembalikan kuota pertemuan murid itu.
  if (p === '/api/attendance' && req.method === 'DELETE') {
    const date = url.searchParams.get('date') || '';
    const slotKey = url.searchParams.get('slotKey') || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !slotKey) return send(res, 400, { ok: false, error: 'Tanggal dan slot jadwal wajib diisi.' });
    const before = db.attendance.length;
    db.attendance = db.attendance.filter(a => !(a.date === date && a.slotKey === slotKey));
    if (db.attendance.length === before) return send(res, 404, { ok: false, error: 'Absensi tidak ditemukan.' });
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // Hapus satu absensi manual (berdasarkan id record).
  const attDelMatch = p.match(/^\/api\/attendance\/([A-Za-z0-9-]+)$/);
  if (attDelMatch && req.method === 'DELETE') {
    const idx = db.attendance.findIndex(a => a.id === attDelMatch[1] && !a.slotKey);
    if (idx < 0) return send(res, 404, { ok: false, error: 'Absensi manual tidak ditemukan.' });
    db.attendance.splice(idx, 1);
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // Rekap bulanan absensi per murid (dalam pertemuan): absensi jadwal
  // berbobot jumlah sesinya, absensi manual berbobot 1.
  if (p === '/api/attendance/recap' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return send(res, 400, { ok: false, error: 'Bulan tidak valid (YYYY-MM).' });
    const byStudent = new Map();
    for (const a of db.attendance.filter(x => (x.date || '').slice(0, 7) === month)) {
      const weight = a.slotKey ? (Number((slotByKey(a.slotKey) || {}).sessions) || 1) : 1;
      const cur = byStudent.get(a.studentId) || { hadir: 0, izin: 0, sakit: 0, alpa: 0, libur: 0 };
      if (a.status === 'Hadir') cur.hadir += weight;
      else if (a.status === 'Izin') cur.izin += weight;
      else if (a.status === 'Sakit') cur.sakit += weight;
      else if (a.status === 'Alpa') cur.alpa += weight;
      else if (a.status === 'Libur') cur.libur += weight;
      else continue;
      byStudent.set(a.studentId, cur);
    }
    const rows = [...byStudent.entries()].map(([studentId, c]) => {
      const s = db.students.find(x => x.id === studentId) || {};
      return { studentId, studentName: s.name || '(murid dihapus)', nim: s.nim || '', ...c, total: c.hadir + c.izin + c.sakit + c.alpa + c.libur };
    }).sort((a, b) => a.studentName.localeCompare(b.studentName));
    return send(res, 200, { ok: true, month, rows });
  }
  // ----- kuota pertemuan -----
  if (p === '/api/meetings' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    const studentId = url.searchParams.get('studentId') || '';
    const rows = [];
    for (const st of db.students.filter(s => s.active && (!studentId || s.id === studentId))) {
      for (const cls of studentClasses(st)) {
        const m = meetingsFor(st.id, cls, month);
        if (m) rows.push(m);
      }
    }
    return send(res, 200, { ok: true, month, rows });
  }

  // ----- tanggal merah & libur SMC -----
  // Tiap tanggal merah punya status smcLibur yang ditentukan admin:
  // aktif = SMC libur (jadwal hari itu hangus kepakai kuota), nonaktif =
  // tanggal merah saja, SMC tetap masuk seperti hari biasa.
  if (p === '/api/holidays' && req.method === 'GET') {
    return send(res, 200, { ok: true, holidays: [...db.holidays].sort((a, b) => a.date.localeCompare(b.date)).map(pubHoliday) });
  }
  if (p === '/api/holidays' && req.method === 'POST') {
    const date = body.date || '';
    const name = (body.name || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { ok: false, error: 'Tanggal tidak valid.' });
    if (!name) return send(res, 400, { ok: false, error: 'Nama libur wajib diisi.' });
    const existing = holidayOn(date);
    if (existing) return send(res, 400, { ok: false, error: `Tanggal itu sudah tercatat: ${existing.name} (${isSmcLibur(existing) ? 'Libur SMC aktif' : 'bukan libur SMC'}). Ubah statusnya dari daftar Tanggal Merah, tidak perlu ditambah lagi.` });
    db.counters.holiday += 1;
    // Hari libur yang ditambah sendiri admin = libur SMC aktif, kecuali
    // admin sengaja memilih hanya mencatat tanggal merah (smcLibur:false).
    const h = { id: 'H' + String(db.counters.holiday).padStart(2, '0'), date, name, source: 'manual', smcLibur: body.smcLibur !== false };
    db.holidays.push(h);
    saveDb(db);
    return send(res, 200, { ok: true, holiday: pubHoliday(h) });
  }
  if (p === '/api/holidays/sync' && req.method === 'POST') {
    const year = Number(body.year) || new Date().getFullYear();
    let events = [];
    let source = '';
    // 1) Kalender publik Google "Hari libur di Indonesia" (ICS).
    const icsUrls = [
      'https://calendar.google.com/calendar/ical/en.indonesian%23holiday%40group.v.calendar.google.com/public-basic.ics',
      'https://www.google.com/calendar/ical/en.indonesian%23holiday%40group.v.calendar.google.com/public-basic.ics',
    ];
    for (const u of icsUrls) {
      try {
        const r = await getText(u);
        if (r.status >= 200 && r.status < 300) {
          const ev = parseICS(r.text).filter(e => e.date.startsWith(String(year)));
          if (ev.length) { events = ev; source = 'Kalender Google (Hari libur di Indonesia)'; break; }
        }
      } catch (e) { console.error('[sync] ICS gagal:', u, e && e.message); }
    }
    // 2) Cadangan: API libur nasional publik (termasuk cuti bersama).
    if (!events.length) {
      try {
        const r = await getText(`https://dayoffapi.vercel.app/api?year=${year}`);
        if (r.status >= 200 && r.status < 300) {
          const arr = JSON.parse(r.text);
          if (Array.isArray(arr) && arr.length) {
            events = arr.map(x => {
              const [y, m, d] = String(x.tanggal).split('-');
              return { date: `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`, name: x.keterangan + (x.is_cuti ? ' (Cuti Bersama)' : '') };
            });
            source = 'Kalender libur nasional Indonesia (dayoffapi)';
          }
        }
      } catch (e) { console.error('[sync] dayoffapi gagal:', e && e.message); }
    }
    if (!events.length) {
      try {
        const r = await getText(`https://api-harilibur.vercel.app/api?year=${year}`);
        if (r.status >= 200 && r.status < 300) {
          const arr = JSON.parse(r.text);
          if (Array.isArray(arr) && arr.length) {
            events = arr.map(x => ({ date: x.holiday_date, name: x.holiday_name }));
            source = 'Kalender libur nasional Indonesia (api-harilibur)';
          }
        }
      } catch (e) { console.error('[sync] api-harilibur gagal:', e && e.message); }
    }
    if (!events.length) {
      return send(res, 502, { ok: false, error: 'Tidak bisa mengambil libur nasional dari internet. Periksa koneksi lalu coba lagi — tidak ada data yang berubah.' });
    }
    let added = 0, kept = 0;
    for (const e of events) {
      if (!e.date || !e.name) continue;
      // Tanggal yang sudah tercatat tidak disentuh sama sekali: status
      // Libur SMC pilihan admin (termasuk yang sudah dinonaktifkan) tidak
      // boleh dihidupkan lagi oleh sinkronisasi.
      if (db.holidays.some(h => h.date === e.date)) { kept += 1; continue; }
      db.counters.holiday += 1;
      // Tanggal merah baru dari sinkronisasi masuk sebagai BUKAN libur SMC;
      // admin mengaktifkan yang SMC memang libur (selaras aplikasi asli).
      db.holidays.push({ id: 'H' + String(db.counters.holiday).padStart(2, '0'), date: e.date, name: e.name, source: 'auto', smcLibur: false });
      added += 1;
    }
    saveDb(db);
    return send(res, 200, { ok: true, added, kept, total: events.length, source, year });
  }
  const holMatch = p.match(/^\/api\/holidays\/([A-Za-z0-9]+)$/);
  if (holMatch && req.method === 'PUT') {
    const h = db.holidays.find(x => x.id === holMatch[1]);
    if (!h) return send(res, 404, { ok: false, error: 'Tanggal merah tidak ditemukan.' });
    if (typeof body.smcLibur === 'boolean') h.smcLibur = body.smcLibur;
    if (typeof body.name === 'string' && body.name.trim()) h.name = body.name.trim();
    saveDb(db);
    return send(res, 200, { ok: true, holiday: pubHoliday(h) });
  }
  if (holMatch && req.method === 'DELETE') {
    db.holidays = db.holidays.filter(h => h.id !== holMatch[1]);
    saveDb(db);
    return send(res, 200, { ok: true });
  }

  // ----- broadcast WA (pengiriman lewat wa.me per murid, bukan massal dari server) -----
  if (p === '/api/broadcasts' && req.method === 'GET') {
    const list = db.broadcasts.map(b => ({
      ...b,
      recipients: b.recipients.map(r => {
        const s = db.students.find(x => x.id === r.studentId) || {};
        return { ...r, studentName: s.name || '(murid dihapus)', nim: s.nim || '', phone: s.phone || '' };
      }),
    }));
    return send(res, 200, { ok: true, broadcasts: list });
  }
  if (p === '/api/broadcasts' && req.method === 'POST') {
    const title = (body.title || '').trim();
    const message = (body.message || '').trim();
    if (!title || !message) return send(res, 400, { ok: false, error: 'Judul dan isi pengumuman wajib diisi.' });
    let targets = [];
    if (body.scope === 'class' && body.className) targets = db.students.filter(s => s.active && currentEnrollments(s).some(e => e.class === body.className));
    else if (body.scope === 'teacher' && body.teacherId) {
      // "Satu Guru" = SEMUA MURID yang diajar guru itu (semua kelas yang
      // diajarnya), masing-masing satu kali. Pesan TIDAK dikirim ke guru.
      const t = db.teachers.find(x => x.id === body.teacherId);
      if (!t) return send(res, 400, { ok: false, error: 'Guru tidak ditemukan.' });
      const ids = new Set(db.students.filter(s => s.active && currentEnrollments(s).some(e => e.teacherId === body.teacherId)).map(s => s.id));
      targets = db.students.filter(s => ids.has(s.id));
    }
    else if (body.scope === 'manual' && Array.isArray(body.studentIds)) targets = db.students.filter(s => body.studentIds.includes(s.id));
    else targets = db.students.filter(s => s.active);
    db.counters.broadcast += 1;
    const bc = { id: newId(), code: 'SMC-BC-' + String(db.counters.broadcast).padStart(4, '0'), title, message, createdAt: TODAY(), recipients: targets.map(s => ({ studentId: s.id, sent: false })) };
    db.broadcasts.push(bc);
    saveDb(db);
    return send(res, 200, { ok: true, broadcast: bc });
  }
  const bcSent = p.match(/^\/api\/broadcasts\/([A-Za-z0-9]+)\/sent$/);
  if (bcSent && req.method === 'POST') {
    const bc = db.broadcasts.find(b => b.id === bcSent[1]);
    if (!bc) return send(res, 404, { ok: false, error: 'Broadcast tidak ditemukan.' });
    const r = bc.recipients.find(x => x.studentId === body.studentId);
    if (!r) return send(res, 400, { ok: false, error: 'Penerima tidak ada di broadcast ini.' });
    r.sent = true;
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  const bcMatch = p.match(/^\/api\/broadcasts\/([A-Za-z0-9]+)$/);
  if (bcMatch && req.method === 'DELETE') {
    db.broadcasts = db.broadcasts.filter(b => b.id !== bcMatch[1]);
    saveDb(db);
    return send(res, 200, { ok: true });
  }

  if (p === '/api/payroll' && req.method === 'GET') {
    const month = url.searchParams.get('month') || MONTH_NOW();
    return send(res, 200, { ok: true, ...payrollForMonth(month) });
  }
  if (p === '/api/slips' && req.method === 'GET') {
    if (url.searchParams.get('all') === '1') {
      const all = [...db.slips].sort((a, b) => (b.period + b.slipNo).localeCompare(a.period + a.slipNo));
      return send(res, 200, { ok: true, slips: all.map(enrichSlip) });
    }
    const month = url.searchParams.get('month') || MONTH_NOW();
    return send(res, 200, { ok: true, slips: db.slips.filter(s => s.period === month).map(enrichSlip) });
  }
  // Detail slip gaji (untuk dokumen slip: rincian per murid + potongan).
  const slipMatch = p.match(/^\/api\/slips\/([A-Za-z0-9-]+)$/);
  if (slipMatch && req.method === 'GET') {
    const slip = db.slips.find(s => s.id === slipMatch[1] || s.slipNo === slipMatch[1]);
    if (!slip) return send(res, 404, { ok: false, error: 'Slip tidak ditemukan.' });
    const pay = payrollForMonth(slip.period);
    const base = {
      period: slip.period, schoolName: db.settings.schoolName, schoolAddress: db.settings.address,
      schoolWhatsapp: db.settings.whatsapp || '', schoolEmail: db.settings.email || '',
      logo: db.settings.logoDokumen || null,
      slipAmount: slip.amount,
      debtRemainingAfter: (slipDebtSnapshot(slip) || {}).debtRemainingAfter ?? null,
      debtRemainingItems: (slipDebtSnapshot(slip) || {}).debtRemainingItems || [],
    };
    if (slip.recipientKind === 'admin') {
      const otherSlipsTotal = db.slips.filter(s => s.period === slip.period && s.recipientKind === 'admin' && s.id !== slip.id).reduce((a, s) => a + s.amount + (Number(s.debtDeduction) || 0), 0);
      const detail = {
        ...base, kind: 'admin', teacherName: 'Admin', teacherPhone: '', nig: '',
        students: [], basis: 0, salary: pay.admin.salary, schoolShare: 0,
        viaReceived: 0, smcDeduction: 0, otherSlipsTotal, debtDeduction: Number(slip.debtDeduction) || 0, debtItems: slip.debtItems || [],
        receivedBefore: otherSlipsTotal, totalReceived: pay.admin.paid + (pay.admin.debtPaid || 0), remaining: pay.admin.remaining,
      };
      return send(res, 200, { ok: true, slip: enrichSlip(slip), detail });
    }
    const line = pay.lines.find(l => l.teacherId === slip.teacherId);
    if (!line) return send(res, 404, { ok: false, error: 'Rincian gaji tidak ditemukan untuk periode ini.' });
    const teacher = db.teachers.find(t => t.id === slip.teacherId) || {};
    const students = [...line.reg.students, ...line.hp.students].map(s => ({
      studentName: s.studentName, class: s.class, type: s.type, freq: s.freq,
      tariff: s.tariff, billTariff: s.billTariff, billMonth: s.billMonth, payDate: s.payDate, receipt: s.receipt,
      teacherAmount: s.teacherAmount, schoolAmount: s.schoolAmount, shareNote: s.shareNote,
    }));
    const otherSlipsTotal = db.slips.filter(s => s.period === slip.period && s.teacherId === slip.teacherId && s.id !== slip.id).reduce((a, s) => a + s.amount + (Number(s.debtDeduction) || 0), 0);
    const detail = {
      ...base, kind: 'guru', teacherName: line.teacherName, teacherPhone: teacher.phone || '', nig: line.nig,
      students, basis: line.basis, salary: line.salary, schoolShare: line.schoolShare,
      viaReceived: line.viaReceived, smcDeduction: line.smcDeduction, otherSlipsTotal, debtDeduction: Number(slip.debtDeduction) || 0, debtItems: slip.debtItems || [],
      receivedBefore: line.viaReceived + otherSlipsTotal, totalReceived: line.viaReceived + line.paid + (line.debtPaid || 0), remaining: line.remaining,
    };
    return send(res, 200, { ok: true, slip: enrichSlip(slip), detail });
  }
  // Hapus slip gaji (id ATAU nomor slip, seperti GET di atas). Gaji dibayar
  // dihitung dari slips, jadi slip yang dihapus otomatis hilang dari
  // keuangan/penggajian. Tidak menghapus hal lain.
  if (slipMatch && req.method === 'DELETE') {
    const idx = db.slips.findIndex(s => s.id === slipMatch[1] || s.slipNo === slipMatch[1]);
    if (idx < 0) return send(res, 404, { ok: false, error: 'Slip tidak ditemukan.' });
    // Hapus catatan biaya admin/bunga yang tertaut ke slip ini.
    db.expenses = db.expenses.filter(e => !(e.feeFor && e.feeFor.kind === 'slip' && e.feeFor.id === db.slips[idx].id));
    db.slips.splice(idx, 1);
    saveDb(db);
    return send(res, 200, { ok: true });
  }
  // GET /api/slips/:id/detail.xlsx — rincian per murid slip gaji sebagai Excel.
  const slipXlsxMatch = p.match(/^\/api\/slips\/([A-Za-z0-9-]+)\/detail\.xlsx$/);
  if (slipXlsxMatch && req.method === 'GET') {
    const slip = db.slips.find(s => s.id === slipXlsxMatch[1] || s.slipNo === slipXlsxMatch[1]);
    if (!slip) return send(res, 404, { ok: false, error: 'Slip tidak ditemukan.' });
    const pay = payrollForMonth(slip.period);
    const typeLabel = t => t === 'home_privat_dalam_kota' ? 'Home Privat Dalam Kota' : t === 'home_privat_luar_kota' ? 'Home Privat Luar Kota' : 'Reguler';
    let rows = [];
    if (slip.recipientKind !== 'admin') {
      const line = pay.lines.find(l => l.teacherId === slip.teacherId);
      if (!line) return send(res, 404, { ok: false, error: 'Rincian gaji tidak ditemukan untuk periode ini.' });
      rows = [...line.reg.students, ...line.hp.students].map(s => [s.studentName, s.class, typeLabel(s.type), freqOf(s) === 2 ? 'Seminggu 2 kali' : 'Seminggu 1 kali', s.billMonth || '', Number(s.tariff) || 0, Number(s.teacherAmount) || 0, Number(s.schoolAmount) || 0, s.shareNote || '']);
    }
    const headers = ['Murid', 'Kelas', 'Jenis', 'Frekuensi', 'Bulan Tagihan', 'Pembayaran Masuk (Rp)', 'Bagian Guru (Rp)', 'Bagian SMC (Rp)', 'Keterangan'];
    const sum = i => rows.reduce((a, r) => a + (Number(r[i]) || 0), 0);
    const buf = await buildStyledXlsx([{
      name: 'Rincian', title: schoolTitle(),
      subtitle: `Rincian Slip Gaji ${slip.slipNo} · Periode ${slip.period} · ${slip.recipientName || ''} · gaji dari pembayaran masuk`,
      blocks: [{ headers, types: ['text', 'text', 'center', 'center', 'center', 'money', 'money', 'money', 'text'], rows: [...rows, ['Total', '', '', '', '', sum(5), sum(6), sum(7), '']], totalLast: true },
        ...(() => {
          // Keterangan sisa hutang selalu tampil bila penerima masih punya
          // sisa (termasuk potongan 0 bulan itu) atau slip ini melunasi.
          const snap = slipDebtSnapshot(slip);
          const ded = Number(slip.debtDeduction) || 0;
          if (!(ded > 0 || (snap && snap.debtRemainingAfter > 0))) return [];
          const allocatedIds = new Set((slip.debtItems || []).map(x => x.debtId));
          const rest = snap ? snap.debtRemainingItems.filter(x => !allocatedIds.has(x.debtId)) : [];
          const debtRows = [
            ...(slip.debtItems || []).map(x => [x.date || '', x.note || '', Number(x.amount) || 0, Number(x.remainingAfter) || 0]),
            ...rest.map(x => [x.date || '', x.note || '', 0, x.remaining]),
          ];
          if (ded > 0) debtRows.push(['Total potongan hutang', '', ded, '']);
          if (snap) debtRows.push([snap.debtRemainingAfter > 0
            ? (ded > 0 ? 'Sisa hutang belum lunas' : 'Sisa hutang belum lunas — bulan ini tidak dipotong')
            : 'Sisa hutang (lunas)', '', '', snap.debtRemainingAfter]);
          return [{ heading: ded > 0 ? 'Potongan Hutang' : 'Sisa Hutang Belum Lunas (bulan ini tidak dipotong)', headers: ['Tanggal Hutang', 'Keterangan Kebutuhan', 'Potongan (Rp)', 'Sisa Hutang (Rp)'], types: ['center', 'text', 'money', 'money'], rows: debtRows, totalLast: true }];
        })()],
    }]);
    res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="rincian-${slip.slipNo}.xlsx"` });
    return res.end(buf);
  }
  // ----- hutang pribadi guru/owner/admin -----
  // sourceWallet ('tunai'|'rekening'|null): hanya hutang owner yang boleh
  // diambil dari saldo SMC; guru biasa/admin/owner tanpa sumber tidak
  // mengambil kas seperti semula.
  const parseSourceWallet = (value, teacher) => {
    if (value === undefined) return { value: undefined };
    if (value === null || value === '') return { value: null };
    if (value !== 'tunai' && value !== 'rekening') return { error: 'Sumber hutang harus Tidak ambil kas, Kas Tunai, atau Rekening.' };
    if (!teacher || !isOwner(teacher.id)) return { error: 'Hutang yang diambil dari kas SMC hanya untuk owner. Untuk guru biasa/admin pilih Tidak ambil kas.' };
    return { value };
  };
  if (p === '/api/debts' && req.method === 'GET') {
    const all = (db.debts || []).map(enrichDebt).sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    return send(res, 200, { ok: true, debts: all });
  }
  if (p === '/api/debts' && req.method === 'POST') {
    const recipientKind = body.recipientKind === 'admin' ? 'admin' : 'guru';
    const teacher = recipientKind === 'guru' ? db.teachers.find(t => t.id === body.teacherId) : null;
    if (recipientKind === 'guru' && !teacher) return send(res, 400, { ok: false, error: 'Guru/owner tidak ditemukan.' });
    const amount = Number(body.amount);
    if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Jumlah hutang harus lebih dari 0.' });
    const note = String(body.note || '').trim();
    if (!note) return send(res, 400, { ok: false, error: 'Keterangan kebutuhan hutang wajib diisi.' });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : TODAY();
    const src = parseSourceWallet(body.sourceWallet, teacher);
    if (src.error) return send(res, 400, { ok: false, error: src.error });
    db.counters.debt = (db.counters.debt || 0) + 1;
    const debt = { id: newId(), recipientKind, teacherId: teacher ? teacher.id : null, recipientName: teacher ? teacher.name : 'Admin', date, amount, note, sourceWallet: src.value || null };
    db.debts.push(debt);
    saveDb(db);
    return send(res, 200, { ok: true, debt: enrichDebt(debt) });
  }
  const debtMatch = p.match(/^\/api\/debts\/([A-Za-z0-9-]+)$/);
  if (debtMatch && (req.method === 'PUT' || req.method === 'DELETE')) {
    const debt = (db.debts || []).find(d => d.id === debtMatch[1]);
    if (!debt) return send(res, 404, { ok: false, error: 'Catatan hutang tidak ditemukan.' });
    if (req.method === 'DELETE') {
      if (debtDeducted(debt.id) > 0) return send(res, 400, { ok: false, error: 'Hutang ini sudah pernah dipotong di slip gaji. Hapus slipnya dulu bila potongannya mau dibatalkan.' });
      db.debts = db.debts.filter(d => d.id !== debt.id);
      saveDb(db);
      return send(res, 200, { ok: true });
    }
    const amount = Number(body.amount);
    if (!amount || amount <= 0) return send(res, 400, { ok: false, error: 'Jumlah hutang harus lebih dari 0.' });
    if (amount < debtDeducted(debt.id)) return send(res, 400, { ok: false, error: 'Jumlah hutang tidak boleh lebih kecil dari yang sudah dipotong di slip gaji.' });
    const note = String(body.note || '').trim();
    if (!note) return send(res, 400, { ok: false, error: 'Keterangan kebutuhan hutang wajib diisi.' });
    const debtTeacher = debt.teacherId ? db.teachers.find(t => t.id === debt.teacherId) : null;
    const src = parseSourceWallet(body.sourceWallet, debtTeacher);
    if (src.error) return send(res, 400, { ok: false, error: src.error });
    debt.amount = amount; debt.note = note;
    if (src.value !== undefined) debt.sourceWallet = src.value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(body.date || '')) debt.date = body.date;
    saveDb(db);
    return send(res, 200, { ok: true, debt: enrichDebt(debt) });
  }
  if (p === '/api/payroll/pay' && req.method === 'POST') {
    const month = body.month || MONTH_NOW();
    const amount = Number(body.amount) || 0;
    const debtDeduction = Math.max(0, Number(body.debtDeduction) || 0);
    if (amount < 0 || (amount <= 0 && debtDeduction <= 0)) return send(res, 400, { ok: false, error: 'Nominal tidak valid.' });
    const recipientKind = body.recipientKind === 'admin' ? 'admin' : 'guru';
    const teacher = recipientKind === 'guru' ? db.teachers.find(t => t.id === body.teacherId) : null;
    if (recipientKind === 'guru' && !teacher) return send(res, 400, { ok: false, error: 'Guru tidak ditemukan.' });
    const payNow = payrollForMonth(month);
    const remainingNow = recipientKind === 'admin' ? payNow.admin.remaining : (payNow.lines.find(l => l.teacherId === teacher.id) || {}).remaining || 0;
    if (amount + debtDeduction > remainingNow) return send(res, 400, { ok: false, error: 'Nominal dibayar + potongan hutang melebihi sisa gaji yang harus dibayar.' });
    const debtLeft = debtRemainingFor(recipientKind, teacher ? teacher.id : null);
    if (debtDeduction > debtLeft) return send(res, 400, { ok: false, error: 'Potongan hutang melebihi sisa hutang.' });
    const debtItems = debtDeduction > 0 ? allocateDebt(recipientKind, teacher ? teacher.id : null, debtDeduction) : [];
    // Snapshot sisa hutang sesudah slip ini (termasuk potongan 0) disimpan
    // di slip agar keterangan sisa hutang belum lunas selalu tampil dan
    // tidak berubah saat slip dibuka ulang.
    const debtSnap = debtSnapshotAfter(recipientKind, teacher ? teacher.id : null, debtItems);
    const method = body.method || 'tunai';
    // Biaya admin/bunga per transaksi (hanya bila via transfer). Gaji guru
    // sendiri tetap tidak masuk Keuangan; biayanya TETAP tercatat sebagai
    // pengeluaran Rekening. Gaji admin via transfer: gaji bersih + biaya
    // sama-sama mengurangi Rekening. Potongan hutang tidak masuk kas.
    const transferFee = method === 'transfer' ? normTransferFee(body.transferFee) : 0;
    db.counters.slip += 1;
    const slip = {
      id: newId(), slipNo: 'SMC-GJI-' + String(db.counters.slip).padStart(4, '0'),
      period: month, recipientKind,
      teacherId: teacher ? teacher.id : null,
      recipientName: recipientKind === 'admin' ? 'Admin' : teacher.name,
      amount, debtDeduction, debtItems, ...debtSnap, method, payDate: TODAY(), transferFee,
    };
    db.slips.push(slip);
    syncTransferFee({ kind: 'slip', id: slip.id, date: slip.payDate, method, fee: transferFee, label: 'gaji ' + slip.recipientName, recipient: slip.recipientName });
    saveDb(db);
    return send(res, 200, { ok: true, slip });
  }

  if (p === '/api/settings/security-question' && req.method === 'POST') {
    const user = db.users.find(u => u.username === sess.username);
    if (!checkSecret(body.currentPassword || '', user.passwordHash)) return send(res, 401, { ok: false, error: 'Password saat ini salah.' });
    if (!body.question || !body.answer) return send(res, 400, { ok: false, error: 'Pertanyaan dan jawaban wajib diisi.' });
    user.securityQuestion = body.question.trim();
    user.securityAnswerHash = hashSecret(body.answer.trim().toLowerCase());
    saveDb(db);
    return send(res, 200, { ok: true, message: 'Pertanyaan keamanan disimpan.' });
  }
  // Ganti password: wajib password lama, mencabut semua sesi.
  if (p === '/api/change-password' && req.method === 'POST') {
    const user = db.users.find(u => u.username === sess.username);
    if (!user) return send(res, 401, { ok: false, error: 'Sesi tidak valid.' });
    if (!checkSecret(body.currentPassword || '', user.passwordHash)) return send(res, 401, { ok: false, error: 'Password saat ini salah.' });
    if (!body.newPassword || body.newPassword.length < 6) return send(res, 400, { ok: false, error: 'Password baru minimal 6 karakter.' });
    user.passwordHash = hashSecret(body.newPassword);
    db.sessions = [];
    saveDb(db);
    return send(res, 200, { ok: true, message: 'Password berhasil diubah. Semua sesi sudah dicabut — silakan masuk lagi.' });
  }
  // Reset demo: bawaan (tanpa body / empty:false) kembali ke data contoh
  // (seed). Tombol Reset Demo di Pengaturan memakai {empty:true} -> kembali
  // ke kondisi kosong seperti reset 2026-12-11 (murid 0, keuangan 0).
  // Selalu mencabut semua sesi login — klien harus masuk lagi.
  if (p === '/api/reset-demo' && req.method === 'POST') {
    const empty = body.empty === true;
    db = empty ? emptySeed() : seed();
    try { fs.rmSync(BANK_ARCHIVE_DIR, { recursive: true, force: true }); } catch { /* abaikan */ }
    saveDb(db);
    return send(res, 200, { ok: true, message: empty ? 'Data demo dikosongkan (murid 0, keuangan 0).' : 'Data demo dikembalikan ke data contoh awal.' });
  }

  return send(res, 404, { ok: false, error: 'Rute tidak dikenal.' });
}

// Ambil URL https lewat proxy egress (terowongan CONNECT mentah).
// Dipakai sinkronisasi libur karena fetch bawaan Node di proses server yang
// sudah lama jalan terbukti menggantung (timeout 15 dtk) walau env proxy sama.
function fetchViaProxy(targetUrl, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(targetUrl); } catch (e) { return reject(e); }
    const proxyEnv = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy || '';
    let proxyHost = 'hatch-egress-proxy', proxyPort = 3128, proxyAuth = '';
    try {
      const pu = new URL(proxyEnv);
      if (pu.hostname) proxyHost = pu.hostname;
      if (pu.port) proxyPort = Number(pu.port);
      if (pu.username) proxyAuth = 'Basic ' + Buffer.from(decodeURIComponent(pu.username) + ':' + decodeURIComponent(pu.password || '')).toString('base64');
    } catch { /* pakai bawaan */ }
    let done = false;
    const finish = (fn, arg) => { if (done) return; done = true; clearTimeout(timer); fn(arg); };
    const timer = setTimeout(() => finish(reject, new Error('timeout')), timeoutMs);
    const req = http.request({
      host: proxyHost, port: proxyPort, method: 'CONNECT', path: `${u.hostname}:443`,
      headers: proxyAuth ? { 'Proxy-Authorization': proxyAuth, Host: `${u.hostname}:443` } : { Host: `${u.hostname}:443` },
    });
    req.on('connect', (res, socket) => {
      if (res.statusCode !== 200) { socket.destroy(); return finish(reject, new Error('Proxy CONNECT gagal: ' + res.statusCode)); }
      const tlsSocket = tls.connect({ socket, servername: u.hostname });
      tlsSocket.on('error', e => finish(reject, e));
      tlsSocket.on('secureConnect', () => {
        const hreq = https.request({
          host: u.hostname, path: u.pathname + u.search, method: 'GET',
          headers: { 'User-Agent': 'SMC-Demo/1.0', Accept: '*/*' },
          createConnection: () => tlsSocket,
        }, hres => {
          const chunks = [];
          hres.on('data', c => chunks.push(c));
          hres.on('end', () => finish(resolve, { status: hres.statusCode, text: Buffer.concat(chunks).toString('utf8') }));
        });
        hreq.on('error', e => finish(reject, e));
        hreq.end();
      });
    });
    req.on('error', e => finish(reject, e));
    req.end();
  });
}
async function getText(url) {
  // 1) curl sebagai subprocess — terbukti bisa menembus proxy dari proses ini.
  try {
    const r = await curlText(url);
    if (r) return r;
  } catch (e) { console.error('[sync] curl gagal:', url, e.message); }
  // 2) Terowongan CONNECT mentah.
  if (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy) {
    try { return await fetchViaProxy(url); } catch (e) { console.error('[sync] fetchViaProxy gagal:', url, e.message); }
  }
  // 3) fetch bawaan Node.
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  return { status: r.status, text: await r.text() };
}
function curlText(url, timeoutMs = 15000) {
  return new Promise(resolve => {
    execFile('curl', ['-s', '-w', '\n__STATUS__:%{http_code}', '--max-time', String(Math.ceil(timeoutMs / 1000)), url],
      { timeout: timeoutMs + 5000, maxBuffer: 5 * 1024 * 1024 }, (err, stdout) => {
        if (err || !stdout) return resolve(null);
        const m = String(stdout).match(/^(.*)\n__STATUS__:(\d+)$/s);
        if (!m) return resolve(null);
        resolve({ status: Number(m[2]), text: m[1] });
      });
  });
}

// Parser ICS sederhana (kalender libur Google).
function parseICS(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const unfolded = [];
  for (const l of lines) {
    if ((l.startsWith(' ') || l.startsWith('\t')) && unfolded.length) unfolded[unfolded.length - 1] += l.slice(1);
    else unfolded.push(l);
  }
  const out = [];
  let cur = null;
  for (const l of unfolded) {
    if (l === 'BEGIN:VEVENT') cur = {};
    else if (l === 'END:VEVENT') { if (cur && cur.date && cur.name) out.push(cur); cur = null; }
    else if (cur) {
      const m = l.match(/^DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/);
      if (m) cur.date = `${m[1]}-${m[2]}-${m[3]}`;
      const s = l.match(/^SUMMARY:(.*)$/);
      if (s) cur.name = s[1].replace(/\\,/g, ',').replace(/\\n/g, ' ').trim();
    }
  }
  return out;
}

// ---------- static ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    let file = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    file = path.normalize(file).replace(/^(\.\.[\/\\])+/, '');
    const full = path.join(PUBLIC_DIR, file);
    if (!full.startsWith(PUBLIC_DIR) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Tidak ditemukan');
    }
    // Gzip file statis teks: tunnel gratis mentransfer app.js 76 KB tanpa
    // kompresi ~21 detik; dengan gzip jadi ~18 KB dan jauh lebih cepat.
    const ext = path.extname(full);
    const compressible = ['.js', '.css', '.html', '.svg', '.json'].includes(ext);
    if (compressible && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      const buf = zlib.gzipSync(fs.readFileSync(full));
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Encoding': 'gzip', 'Content-Length': buf.length, 'Cache-Control': 'no-cache' });
      return res.end(buf);
    }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(full).pipe(res);
  } catch (e) {
    console.error(e);
    send(res, 500, { ok: false, error: 'Kesalahan server.' });
  }
});

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`Demo SMC jalan di http://${HOST === '0.0.0.0' ? '127.0.0.1' : HOST}:${PORT}/`);
});
