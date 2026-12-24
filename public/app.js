// Demo SMC — SPA (data contoh). Tampilan meniru aplikasi asli: sidebar, tema slate/teal.
const $ = s => document.querySelector(s);
const rp = n => { const v = Number(n || 0); return 'Rp' + v.toLocaleString('id-ID', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }); };
// Nominal mutasi bank boleh bersen: tampil 603,24 / 14.000 dan terima isian
// format Indonesia (603,24 atau 14.000) maupun titik desimal (603.24).
const fmtSen = v => v == null ? '' : Number(v).toLocaleString('id-ID', { minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2, maximumFractionDigits: 2 });
const parseSen = txt => {
  const t = String(txt ?? '').replace(/rp/gi, '').replace(/\s/g, '');
  if (!t) return null;
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  const n = Number(norm);
  return isFinite(n) ? n : NaN;
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const monthNow = () => todayStr().slice(0, 7);
const CLASSES = ['Drum', 'Vokal', 'Biola', 'Gitar', 'Piano', 'Bass'];
const TYPES = { reguler: 'Reguler', home_privat_dalam_kota: 'Home Privat Dalam Kota', home_privat_luar_kota: 'Home Privat Luar Kota' };
// Frekuensi les per pendaftaran kelas: 1 = seminggu 1 kali (bawaan),
// 2 = seminggu 2 kali (tagihan tarif x2, kuota 8 pertemuan/bulan).
const freqOf = e => (e && Number(e.freq) === 2 ? 2 : 1);
const freqLabel = e => (freqOf(e) === 2 ? 'Seminggu 2 kali' : 'Seminggu 1 kali');
const freqSuffix = e => (freqOf(e) === 2 ? ' · Seminggu 2 kali' : '');
const freqOptions = cur => `<option value="1" ${freqOf({ freq: cur }) === 1 ? 'selected' : ''}>Seminggu 1 kali</option><option value="2" ${freqOf({ freq: cur }) === 2 ? 'selected' : ''}>Seminggu 2 kali</option>`;
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
// ---------- libur SMC (2026-12-24) ----------
// Tidak semua tanggal merah otomatis libur SMC: status smcLibur ditentukan
// admin di Jadwal > Tanggal Merah. Aktif = SMC libur, jadwal hari itu
// kepakai/hangus kuota tanpa pertemuan pengganti. Nonaktif = tanggal merah
// saja, SMC tetap masuk seperti hari biasa (pilihan absensi Libur tidak ada).
const isSmcLibur = h => !!h && h.smcLibur !== false;
const holBanner = h => !h ? '' : isSmcLibur(h)
  ? `<div class="okmsg" style="margin-top:10px">📅 ${esc(h.date)} — ${esc(h.name)} (<b>Libur SMC</b>). Jadwal tetap tampil berketerangan Libur SMC; absensi <b>Libur</b> mengurangi kuota pertemuan bulan ini (kepakai/hangus, tanpa pertemuan pengganti).</div>`
  : `<div class="okmsg" style="margin-top:10px">📅 ${esc(h.date)} — ${esc(h.name)} (tanggal merah, <b>bukan libur SMC</b>). SMC tetap masuk seperti hari biasa; pilihan absensi Libur tidak tersedia.</div>`;
// ---------- riwayat kelas per murid (Pindah Kelas, 2026-12-20) ----------
// Pendaftaran adalah segmen periode {class, teacherId, type, freq, since,
// until}: since bulan pertama tertagih, until bulan terakhir tertagih
// (kosong = masih berjalan). Tampilan daftar memakai kelas yang berlaku
// bulan ini; kelas yang baru berlaku bulan depan ditandai "mulai ...".
const enrInMonth = (e, month) => !!e && (!e.since || e.since <= month) && (!e.until || month <= e.until);
const currentEnrollments = (st, month) => ((st && st.enrollments) || []).filter(e => enrInMonth(e, month || monthNow()));
const openEnrollments = st => ((st && st.enrollments) || []).filter(e => !e.until);
const pendingEnrollments = st => openEnrollments(st).filter(e => e.since && e.since > monthNow());
const segmentsOf = (st, cls) => ((st && st.enrollments) || []).filter(e => !cls || e.class === cls)
  .slice().sort((a, b) => String(a.since || '').localeCompare(String(b.since || '')));
function enrForMonth(st, cls, month) {
  const segs = segmentsOf(st, cls);
  if (!segs.length) return null;
  return segs.find(e => enrInMonth(e, month)) || segs.filter(e => e.until && e.until < month).pop() || segs.find(e => e.since && e.since > month) || segs[segs.length - 1];
}
const nextMonthStr = ym => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const prevMonthStr = ym => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
// Chip kelas di daftar murid: kelas berlaku sekarang + penanda pindah
// terjadwal ("→ Gitar mulai Januari 2027").
function enrollmentChips(st) {
  const cur = currentEnrollments(st).map(e => `<span class="chip">${e.class} · ${esc((S.teachers.find(t => t.id === e.teacherId) || {}).name || '?')} · ${TYPES[e.type]}${freqSuffix(e)}</span>`);
  const pend = pendingEnrollments(st).map(e => `<span class="chip" style="background:#fef3c7;color:#92400e">→ ${e.class} mulai ${monthLabel(e.since)}</span>`);
  return cur.concat(pend).join('') || '<span class="muted">Belum memilih kelas.</span>';
}
// Baris riwayat kelas di detail murid (semua segmen + periodenya).
function enrollmentHistoryRows(st) {
  return segmentsOf(st).map(e => {
    const now = monthNow();
    const status = e.until && e.until < now ? 'selesai' : (e.since && e.since > now ? 'mulai ' + monthLabel(e.since) : 'aktif');
    const period = `${e.since ? monthLabel(e.since) : '—'} – ${e.until ? monthLabel(e.until) : 'sekarang'}`;
    return `<div class="kv"><span>${e.class} <span class="badge ${status === 'aktif' ? '' : 'grey'}">${status}</span><br><span class="muted">${period}${e.transferFrom ? ` · pindah dari ${e.transferFrom}` : ''}</span></span><b>${esc(e.teacherName || (S.teachers.find(t => t.id === e.teacherId) || {}).name || '')} · ${TYPES[e.type] || e.type} · ${freqLabel(e)}</b></div>`;
  }).join('') || '<p class="muted">Belum memilih kelas.</p>';
}
const normDigits = s => String(s || '').replace(/\D/g, '').replace(/^62/, '0');
const waNumber = phone => {
  const d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('62')) return d;
  if (d.startsWith('0')) return '62' + d.slice(1);
  if (d.startsWith('8')) return '62' + d;
  return d;
};
const waLink = (phone, msg) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(msg)}`;
const matchPerson = (q, name, nim, phone, nickname) => {
  const qq = (q || '').trim().toLowerCase();
  if (!qq) return true;
  const qd = normDigits(qq);
  return (name || '').toLowerCase().includes(qq) || (nickname || '').toLowerCase().includes(qq) || (nim || '').toLowerCase().includes(qq) || (qd.length >= 3 && normDigits(phone).includes(qd));
};
// Label pilihan murid di <select>: nama lengkap + panggilan (bila ada) + NIM,
// supaya pencarian di pemilih (bindStudentSearch) juga cocok dengan panggilan.
// Pilihan jenis kelamin (opsional): kosong = belum diisi.
const genderOptions = cur => `<option value="" ${!cur ? 'selected' : ''}>— Belum diisi —</option><option ${cur === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option><option ${cur === 'Perempuan' ? 'selected' : ''}>Perempuan</option>`;

// ---------- Format jam (24 jam / AM-PM) ----------
// Pilihan per perangkat (localStorage, seperti tema gelap/terang): desktop
// dan HP boleh berbeda. Data jam tersimpan tetap "HH:MM" 24 jam; yang
// berubah hanya tampilan dan pemilih jam. Pemilih jam bawaan browser
// diganti pemilih aplikasi sendiri karena formatnya mengikuti bahasa
// browser — di desktop bisa tampil AM/PM sehingga jam dua siang tanpa
// sadar tersimpan 02:00 (permintaan Oim 2026-12-12).
const timeFormat = () => { try { return localStorage.getItem('smc-time-format') === 'ampm' ? 'ampm' : '24'; } catch (e) { return '24'; } };
const fmtTime = t => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
  if (!m) return t || '';
  const h = Number(m[1]);
  if (timeFormat() !== 'ampm') return `${String(h).padStart(2, '0')}:${m[2]}`;
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h >= 12 ? 'PM' : 'AM'}`;
};
// Pemilih jam aplikasi: input tersembunyi menyimpan "HH:MM" (kode form lama
// tetap membaca .value dan onchange), pilihan jam/menit/(AM-PM) mengikuti
// format terpilih. Menit bisa 00-59.
const timeInput = (attrs, value) => `<span class="timepick" data-timepick><input type="hidden" ${attrs} value="${value || '15:00'}"></span>`;
function initTimePickers(root) {
  (root || document).querySelectorAll('[data-timepick]:not([data-tp-init])').forEach(box => {
    box.dataset.tpInit = '1';
    const hidden = box.querySelector('input[type="hidden"]');
    const ampm = timeFormat() === 'ampm';
    const [hh, mm] = String(hidden.value || '15:00').split(':').map(Number);
    const hours = ampm ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : Array.from({ length: 24 }, (_, i) => i);
    const hSel = document.createElement('select');
    hSel.setAttribute('aria-label', 'Jam');
    hSel.innerHTML = hours.map(h => `<option value="${h}">${ampm ? h : String(h).padStart(2, '0')}</option>`).join('');
    hSel.value = ampm ? (hh % 12 === 0 ? 12 : hh % 12) : hh;
    const mSel = document.createElement('select');
    mSel.setAttribute('aria-label', 'Menit');
    mSel.innerHTML = Array.from({ length: 60 }, (_, i) => `<option value="${i}">${String(i).padStart(2, '0')}</option>`).join('');
    mSel.value = mm || 0;
    let apSel = null;
    if (ampm) {
      apSel = document.createElement('select');
      apSel.setAttribute('aria-label', 'AM/PM');
      apSel.innerHTML = '<option>AM</option><option>PM</option>';
      apSel.value = hh >= 12 ? 'PM' : 'AM';
    }
    const colon = document.createElement('span');
    colon.textContent = ':';
    colon.className = 'tp-colon';
    const sync = () => {
      let h = Number(hSel.value);
      if (ampm) h = h % 12 + (apSel.value === 'PM' ? 12 : 0);
      hidden.value = `${String(h).padStart(2, '0')}:${String(Number(mSel.value)).padStart(2, '0')}`;
      hidden.dispatchEvent(new Event('change', { bubbles: true }));
    };
    [hSel, mSel, apSel].forEach(sel => { if (sel) sel.onchange = sync; });
    box.append(hSel, colon, mSel);
    if (apSel) box.append(apSel);
  });
}
const studentOptLabel = s => `${s.name || ''}${s.nickname ? ` (${s.nickname})` : ''} (${s.nim || ''})`;

const S = { user: null, page: 'beranda', month: monthNow(), date: todayStr(), students: [], teachers: [], settings: null, classRules: [], hpRules: [], tariffList: [], muridTab: 'aktif', payTab: 'bayar', paygTab: 'reguler', jadwalTab: 'harian', absensiTab: 'absensi', kelasClass: null, kelasTeacher: null, kelasQ: '', payProof: null, payPresetStudentId: null, billSort: 'sisa', billFilter: 'semua', tarifTab: 'reguler', finKind: 'all', finTab: 'ringkasan', _followupCount: null, _schedByClass: null, events: [], konserEventId: null };
const BILL_SORTS = [['sisa', 'Sisa Tagihan Terbesar'], ['abjad', 'Abjad'], ['nim', 'Nomor NIM'], ['terbaru', 'Transaksi Terbaru']];
const HIST_SORTS = [['terbaru', 'Transaksi Terbaru'], ['terlama', 'Transaksi Terlama'], ['smc', 'Nomor Kwitansi (SMC)']];

async function api(path, method, body) {
  const r = await fetch(path, {
    method: method || 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({ ok: false, error: 'Jawaban server tidak valid.' }));
  // 401 juga dipakai server untuk "password saat ini salah" (ganti password
  // & pertanyaan keamanan) padahal sesi masih sah — jangan lempar ke halaman
  // masuk untuk kedua endpoint itu; errornya cukup tampil di popup.
  if (r.status === 401 && !path.startsWith('/api/login') && !path.startsWith('/api/forgot') && path !== '/api/change-password' && path !== '/api/settings/security-question') { showLogin(); }
  return j;
}
async function downloadFile(path, filename) {
  const r = await fetch(path);
  if (!r.ok) { alert('Gagal mengunduh file.'); return; }
  const blob = await r.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function errBox(el, msg) { el.innerHTML = msg ? `<div class="err">${esc(msg)}</div>` : ''; }
function okBox(el, msg) { el.innerHTML = msg ? `<div class="okmsg">${esc(msg)}</div>` : ''; }
// ---------- Teks panjang: 2 baris + "Selengkapnya" / "Tutup" ----------
// expandableText() hanya membungkus teks; refreshExpandableText() (dipanggil
// setelah render) menyembunyikan tautan bila teks ternyata tidak meluber,
// jadi teks pendek tetap tampil utuh tanpa tautan.
let xtSeq = 0;
function expandableText(text) {
  const t = String(text ?? '').trim();
  if (!t) return '';
  const id = 'xt' + (++xtSeq);
  return `<span class="xtext" data-xtext="${id}">${esc(t)}</span> <button type="button" class="linklike xtext-toggle" data-xtext-toggle="${id}" hidden>Selengkapnya</button>`;
}
function refreshExpandableText(root) {
  (root || document).querySelectorAll('.xtext').forEach(el => {
    const btn = document.querySelector(`[data-xtext-toggle="${el.dataset.xtext}"]`);
    if (!btn) return;
    btn.hidden = el.scrollHeight <= el.clientHeight + 1;
  });
}
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-xtext-toggle]');
  if (!btn) return;
  const el = document.querySelector(`[data-xtext="${btn.dataset.xtextToggle}"]`);
  if (!el) return;
  const open = el.classList.toggle('open');
  btn.textContent = open ? 'Tutup' : 'Selengkapnya';
});
// Perkecil gambar bukti sebelum dikirim (maks 1200px, JPEG 0.8).
async function fileToProof(file) {
  const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
  const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}
// Perkecil logo sebelum dikirim (maks 512px; PNG tetap PNG supaya transparansi
// tidak hilang, format lain jadi JPEG 0.85).
async function fileToLogo(file) {
  const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
  const scale = Math.min(1, 512 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85);
}
// ---------- Popup modal bersama ----------
// Semua form/detail dibuka lewat openModal(html, {wide}) — BUKAN kartu inline.
// Menutup: tombol ✕, klik di luar kartu, tombol Escape, atau closeModal() dari kode.
// openModal mengembalikan elemen .modal-body supaya pemanggil bisa mengikat handler.
// Catatan: dialog confirm() native untuk hapus TIDAK diganti (di luar cakupan).
function openModal(html, opts) {
  const root = $('#modalRoot');
  const wide = opts && opts.wide;
  root.innerHTML = `<div class="modal-overlay" id="modalOverlay"><div class="modal-card${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><button type="button" class="modal-close" id="modalClose" aria-label="Tutup">✕</button><div class="modal-body" id="modalBody">${html}</div></div></div>`;
  document.body.style.overflow = 'hidden';
  $('#modalClose').onclick = closeModal;
  $('#modalOverlay').addEventListener('mousedown', e => { if (e.target.id === 'modalOverlay') closeModal(); });
  initTimePickers(root);
  return $('#modalBody');
}
function closeModal() {
  const root = $('#modalRoot');
  if (!root) return;
  root.innerHTML = '';
  document.body.style.overflow = '';
  // Slip gaji memakai class print-slip (hanya #slipDoc yang tercetak):
  // harus dilepas di SEMUA jalur tutup (✕, klik di luar, Escape, kode),
  // kalau tidak halaman lain ikut tercetak kosong.
  document.body.classList.remove('print-slip');
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#modalRoot') && $('#modalRoot').innerHTML) closeModal();
});
// Logo WEB (sidebar/topbar/login): logo kustom settings.logo atau logo-web.svg (logo kotak SMC)
// bawaan. Logo DOKUMEN (nota/Bukti Pembayaran, Slip Gaji) terpisah di
// settings.logoDokumen — mengubah yang satu tidak mengubah yang lain.
const logoSrc = () => (S.settings && S.settings.logo) ? S.settings.logo : 'logo-web.svg?v=26';
const docLogoSrc = () => (S.settings && S.settings.logoDokumen) ? S.settings.logoDokumen : 'logo-dokumen.svg?v=26';
// Kepala dokumen nota: logo dokumen + nama/alamat/kontak sekolah di tengah,
// garis ganda, judul + nomor/tanggal di tengah. Dipakai Bukti & Slip.
const docContact = (address, whatsapp, email) => [address, whatsapp ? 'WA ' + whatsapp : '', email].filter(Boolean).join(' · ');
function docHeaderHTML(logo, schoolName, contact, title, subtitle) {
  return `<div class="doc-head"><img src="${logo || 'logo-dokumen.svg?v=26'}" alt="Logo dokumen">
    <div class="doc-school">${esc(schoolName || '')}</div>
    ${contact ? `<div class="doc-addr">${esc(contact)}</div>` : ''}
  </div>
  <hr class="doc-rule">
  <h3 class="doc-title">${esc(title)}</h3>
  <p class="doc-sub">${esc(subtitle)}</p>`;
}

// ---------- views ----------
function showLogin() {
  S.user = null;
  // Logo login = logo web terkini (bukan logo dokumen).
  const li = $('#loginLogo');
  if (li && S.settings) li.src = S.settings.logo || 'logo-web.svg?v=26';
  const b = document.getElementById('bootmsg'); if (b) b.style.display = 'none';
  $('#loginView').style.display = 'flex';
  $('#forgotView').style.display = 'none';
  $('#appView').style.display = 'none';
}
function showForgot() {
  const b = document.getElementById('bootmsg'); if (b) b.style.display = 'none';
  $('#loginView').style.display = 'none';
  $('#forgotView').style.display = 'flex';
  $('#appView').style.display = 'none';
  ['forgotStep1', 'forgotStep2', 'forgotStep3'].forEach((id, i) => document.getElementById(id).style.display = i === 0 ? 'block' : 'none');
  $('#forgotDone').style.display = 'none';
  errBox($('#forgotErr'), '');
}
async function showApp() {
  const b = document.getElementById('bootmsg'); if (b) b.style.display = 'none';
  $('#loginView').style.display = 'none';
  $('#forgotView').style.display = 'none';
  $('#appView').style.display = 'block';
  $('#whoami').textContent = S.user ? S.user.name + ' (' + S.user.username + ')' : '';
  // Satu permintaan bootstrap (user + referensi + dashboard) — jauh lebih
  // cepat lewat tunnel daripada 3-4 permintaan berurutan.
  const bs = await api(`/api/bootstrap?month=${S.month}`);
  if (bs.ok) {
    S.user = bs.user;
    S.students = bs.students; S.teachers = bs.teachers;
    S.settings = bs.settings; S.classRules = bs.classRules; S.hpRules = bs.hpRules;
    S.tariffList = bs.tariffList || [];
    S.events = bs.events || [];
    S._dash = bs.dashboard;
    S._dashFromBoot = true; // hanya untuk render Beranda pertama
  } else {
    await loadRefs();
  }
  renderSidebar();
  // Render halaman awal langsung (bukan lewat go()): go() menutup laci,
  // sehingga bila pengguna membuka Menu selama bootstrap, lacinya akan
  // tertutup sendiri begitu bootstrap selesai.
  const fn0 = { beranda: renderBeranda, murid: renderMurid, guru: renderGuru, kelas: renderKelas, jadwal: renderJadwal, bayar: renderBayar, broadcast: renderBroadcast, absensi: renderAbsensi, penggajian: renderPenggajian, keuangan: renderKeuangan, laporan: renderLaporanBulanan, konser: renderKonser, pengaturan: renderPengaturan }[S.page];
  if (fn0) fn0();
}
async function loadRefs() {
  const [st, te, se, ev] = await Promise.all([api('/api/students'), api('/api/teachers'), api('/api/settings'), api('/api/events')]);
  if (st.ok) S.students = st.students;
  if (te.ok) S.teachers = te.teachers;
  if (ev.ok) S.events = ev.events;
  if (se.ok) { S.settings = se.settings; S.classRules = se.classRules; S.hpRules = se.hpRules; S.tariffList = se.tariffList || S.tariffList || []; }
}

const MENUS = [['beranda', 'Beranda'], ['murid', 'Murid'], ['guru', 'Guru'], ['kelas', 'Kelas'], ['jadwal', 'Jadwal'], ['bayar', 'Bayar'], ['broadcast', 'Broadcast'], ['absensi', 'Absensi'], ['penggajian', 'Penggajian'], ['keuangan', 'Keuangan'], ['laporan', 'Laporan Bulanan'], ['konser', 'Konser'], ['pengaturan', 'Pengaturan']];
// Ikon garis per menu (tampilan sidebar desain baru; menu & urutan tetap sama).
const MENU_ICONS = {
  beranda: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  murid: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  guru: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  kelas: '<rect x="3" y="3" width="18" height="12" rx="2"/><polyline points="7 11 10 8 13 10 17 6"/><path d="M12 15v3"/><path d="m8 21 4-3 4 3"/>',
  jadwal: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  bayar: '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  broadcast: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  absensi: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
  penggajian: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  keuangan: '<path d="M3 3v18h18"/><path d="M8 17v-6M13 17V7M18 17v-3"/>',
  laporan: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
  konser: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
  pengaturan: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
};
const menuSvg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
function renderSidebar() {
  if (S.settings) {
    $('#sideSchoolName').textContent = S.settings.schoolName || 'Synonym Music Course';
    const tn = $('#topSchoolName'); if (tn) tn.textContent = S.settings.schoolName || 'Synonym Music Course';
  }
  const sideLogo = $('#sideLogo'); if (sideLogo) sideLogo.src = logoSrc();
  const topLogo = $('#topLogo'); if (topLogo) topLogo.src = logoSrc();
  $('#sideNav').innerHTML = MENUS.map(([id, label]) =>
    `<button data-page="${id}" class="${S.page === id ? 'active' : ''}">${menuSvg(MENU_ICONS[id] || '')}<span>${label}</span></button>`).join('');
  document.querySelectorAll('#sideNav button').forEach(b => b.onclick = () => go(b.dataset.page));
  // Bar bawah HP (gaya Learnova): 5 menu utama; menu lain tetap di laci sidebar.
  const bb = $('#bottomBar');
  if (bb) {
    const bsvg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const items = [
      ['beranda', 'Beranda', '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'],
      ['murid', 'Murid', '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'],
      ['bayar', 'Bayar', '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'],
      ['jadwal', 'Jadwal', '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'],
      ['absensi', 'Absensi', '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'],
    ];
    bb.innerHTML = items.map(([id, label, p]) => `<button data-page="${id}" class="${S.page === id ? 'active' : ''}">${bsvg(p)}<span>${label}</span></button>`).join('');
    bb.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.page));
  }
  const title = (MENUS.find(([id]) => id === S.page) || [])[1] || 'Beranda';
  $('#pageTitle').textContent = title;
}
function closeDrawer() { $('#sidebar').classList.remove('open'); $('#overlay').classList.remove('show'); }
function go(page) {
  S.page = page;
  document.body.classList.remove('print-slip');
  closeDrawer();
  renderSidebar();
  const fn = { beranda: renderBeranda, murid: renderMurid, guru: renderGuru, kelas: renderKelas, jadwal: renderJadwal, bayar: renderBayar, broadcast: renderBroadcast, absensi: renderAbsensi, penggajian: renderPenggajian, keuangan: renderKeuangan, laporan: renderLaporanBulanan, konser: renderKonser, pengaturan: renderPengaturan }[page];
  if (fn) fn();
}
function monthPicker() {
  return `<label style="margin-top:0">Bulan</label><input type="month" id="monthPick" value="${S.month}">`;
}
function bindMonth(cb) {
  $('#monthPick').onchange = e => { S.month = e.target.value; cb(); };
}

// ---------- auth ----------
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const j = await api('/api/login', 'POST', { username: $('#loginUser').value, password: $('#loginPass').value });
  if (!j.ok) return errBox($('#loginErr'), j.error);
  S.user = j.user;
  showApp();
});
$('#logoutBtn').onclick = async () => { await api('/api/logout', 'POST'); showLogin(); };
// Mode gelap/terang: pilihan tersimpan di perangkat (localStorage).
function applyTheme() {
  const dark = document.documentElement.classList.contains('dark');
  const b = $('#themeBtn');
  if (b) b.textContent = dark ? '☀' : '☾';
}
$('#themeBtn').onclick = () => {
  const dark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem('smc-theme', dark ? 'dark' : 'light'); } catch (e) {}
  applyTheme();
};
applyTheme();
$('#menuBtn').onclick = () => { $('#sidebar').classList.add('open'); $('#overlay').classList.add('show'); };
$('#sideClose').onclick = closeDrawer;
$('#overlay').onclick = closeDrawer;
$('#forgotLink').onclick = showForgot;
$('#forgotBack').onclick = showLogin;
$('#fgToQ').onclick = async () => {
  const j = await api('/api/forgot/question', 'POST', { username: $('#fgUser').value });
  if (!j.ok) return errBox($('#forgotErr'), j.error);
  errBox($('#forgotErr'), '');
  $('#fgQuestion').textContent = j.question;
  $('#forgotStep1').style.display = 'none';
  $('#forgotStep2').style.display = 'block';
};
$('#fgToCode').onclick = async () => {
  const j = await api('/api/forgot/answer', 'POST', { username: $('#fgUser').value, answer: $('#fgAnswer').value });
  if (!j.ok) return errBox($('#forgotErr'), j.error);
  errBox($('#forgotErr'), '');
  $('#fgCode').textContent = j.code;
  $('#forgotStep2').style.display = 'none';
  $('#forgotStep3').style.display = 'block';
};
$('#fgReset').onclick = async () => {
  const j = await api('/api/forgot/reset', 'POST', { username: $('#fgUser').value, code: $('#fgCodeInput').value, newPassword: $('#fgNewPass').value });
  if (!j.ok) return errBox($('#forgotErr'), j.error);
  $('#forgotStep3').style.display = 'none';
  const d = $('#forgotDone');
  d.style.display = 'block';
  d.innerHTML = `<div class="okmsg">${esc(j.message)} Semua sesi lama sudah dicabut.</div>`;
};

// ---------- Beranda ----------
const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const monthLabel = ym => { const [y, m] = String(ym || '').split('-'); return (MONTH_NAMES[Number(m) - 1] || ym) + ' ' + y; };
async function renderBeranda() {
  const m = $('#main');
  // Desain UI baru (mockup disetujui Oim 2026-12-12); data & fungsi tetap sama.
  const now = new Date();
  const hr = now.getHours();
  const greet = hr >= 4 && hr < 11 ? 'Selamat pagi' : hr >= 11 && hr < 15 ? 'Selamat siang' : hr >= 15 && hr < 19 ? 'Selamat sore' : 'Selamat malam';
  const dateLine = `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
  const ic = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const icUser = ic('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>');
  const icBank = ic('<path d="m12 3 9 5H3z"/><path d="M5 21h14"/><path d="M6 18v-7M10 18v-7M14 18v-7M18 18v-7"/><path d="M4 18h16"/>');
  const icArrowUR = ic('<line x1="7" y1="17" x2="17" y2="7"/><polyline points="8 7 17 7 17 16"/>');
  const icInfo = ic('<circle cx="12" cy="12" r="10"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12.01" y2="8"/>');
  const icNote = ic('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>');
  const icShare = ic('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>');
  const icCal = ic('<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>');
  // Ikon alat musik per kelas (Jadwal Hari Ini, seperti gambar desain).
  const CLASS_ICONS = {
    Drum: '<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8"/><path d="m5 3 4 3M19 3l-4 3"/>',
    Piano: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14M15 5v14"/><path d="M6.5 5v7M12 5v7M17.5 5v7"/>',
    Biola: '<circle cx="8.5" cy="15.5" r="4.5"/><circle cx="12.5" cy="11.5" r="3"/><path d="m14.5 9.5 6-6"/><circle cx="20.5" cy="3.5" r="1.3"/>',
    Gitar: '<circle cx="9" cy="15" r="5.5"/><circle cx="9" cy="15" r="1.8"/><path d="m13 11 7-7"/><path d="M17 4h3v3"/>',
    Bass: '<circle cx="8" cy="16" r="5"/><circle cx="8" cy="16" r="1.6"/><path d="m11.5 12.5 8-8"/><path d="M16.5 4.5h3v3"/>',
    Vokal: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
  };
  const classIcon = cls => ic(CLASS_ICONS[cls] || '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>');
  const icUsers = ic('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>');
  const icUp = ic('<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>');
  m.innerHTML = `<div class="lv-head"><h2>${greet}, Admin</h2><p class="muted">${dateLine} · Ringkasan ${monthLabel(S.month)} — data contoh (fiktif).</p></div>
    <div id="dash"><div class="skel">Memuat ringkasan…</div><div class="skel"></div><div class="skel"></div></div>`;
  // Data bootstrap hanya dipakai untuk render pertama setelah masuk.
  // Kunjungan Beranda berikutnya selalu ambil segar dari server, supaya
  // angka (Murid Aktif, pemasukan, saldo, tunggakan, gaji) ikut berubah
  // setelah tambah murid / catat pembayaran tanpa harus muat ulang halaman.
  const useBootDash = S._dash && S._dashFromBoot && S._dash.month === S.month;
  S._dashFromBoot = false;
  const [j, sched] = await Promise.all([
    useBootDash ? Promise.resolve({ ok: true, ...S._dash }) : api(`/api/dashboard?month=${S.month}`),
    api(`/api/schedule?date=${todayStr()}`).catch(() => ({ ok: false })),
  ]);
  if (!j.ok) { $('#dash').innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
  S._dash = j;
  // Baris Jadwal Hari Ini: pil jam berwarna, nama murid, kelas · ruangan,
  // lencana status dari jam sekarang (Berlangsung / Akan Datang / Selesai).
  let jadwalHtml;
  if (sched && sched.ok) {
    const slots = sched.slots || [];
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const rows = slots.slice(0, 6).map((s, i) => {
      const [hh, mm] = String(s.time || '00:00').split(':').map(Number);
      const start = hh * 60 + mm, end = start + (Number(s.sessions) || 1) * 45;
      const st = nowMin >= start && nowMin < end ? ['Berlangsung', 'now'] : nowMin < start ? ['Akan Datang', ''] : ['Selesai', 'done'];
      return `<div class="jrow"><span class="jtime jt-${i % 3}">${esc(fmtTime(s.time))}</span><div class="t"><b>${esc(s.studentName)}</b><span><span class="cic">${classIcon(s.class)}</span>Kelas ${esc(s.class)}${s.room ? ` · ${esc(s.room)}` : ''}</span></div><span class="jbadge ${st[1]}">${st[0]}</span></div>`;
    }).join('');
    jadwalHtml = `<h3><span class="hic hic-blue">${icCal}</span>Jadwal Hari Ini<span class="hchip">${slots.length} Kelas · ${now.getDate()} ${MONTH_NAMES[now.getMonth()].slice(0, 3)}</span></h3>`
      + (sched.holiday ? (isSmcLibur(sched.holiday)
        ? `<p class="muted" style="margin-bottom:6px">📅 <b>Libur SMC</b> — ${esc(sched.holiday.name)}. Jadwal hari ini berketerangan Libur SMC dan kepakai kuota pertemuan (hangus, tanpa pengganti).</p>`
        : `<p class="muted" style="margin-bottom:6px">📅 Tanggal merah — ${esc(sched.holiday.name)}, tapi <b>bukan libur SMC</b>: les berjalan seperti hari biasa.</p>`) : '')
      + (slots.length ? rows + (slots.length > 6 ? `<p class="muted" style="margin-top:8px">dan ${slots.length - 6} jadwal lainnya hari ini.</p>` : '')
        : '<p class="muted">Tidak ada jadwal les hari ini.</p>')
      + `<button type="button" class="lv-foot" data-goto="jadwal">Lihat Semua Jadwal →</button>`;
  } else {
    jadwalHtml = `<h3><span class="hic hic-blue">${icCal}</span>Jadwal Hari Ini</h3><p class="muted">Jadwal hari ini belum bisa dimuat.</p><button type="button" class="lv-foot" data-goto="jadwal">Lihat Semua Jadwal →</button>`;
  }
  $('#dash').innerHTML = `
    <div class="lv-stats">
      <div class="lv-stat" data-goto="murid"><div class="ic lv-ic-blue">${icUsers}</div><div class="lbl">Murid Aktif</div><div class="num">${j.studentsActive}</div><div class="sub">dari ${j.studentsTotal} murid terdaftar</div></div>
      <div class="lv-stat" data-goto="guru"><div class="ic lv-ic-violet">${icUser}</div><div class="lbl">Guru</div><div class="num">${j.teachers}</div><div class="sub">pengajar aktif</div></div>
      <div class="lv-stat" data-goto="keuangan-pemasukan"><div class="ic lv-ic-green">${icUp}</div><div class="lbl">Pemasukan</div><div class="num">${rp(j.incomeTotal)}</div><div class="sub">Bulan ${monthLabel(S.month)}</div></div>
      <div class="lv-stat grad" data-goto="keuangan-saldo"><div class="ic">${icBank}</div><div class="lbl">Saldo Kas</div><div class="num">${rp(j.balance)}</div><div class="sub">Tunai ${rp(j.tunai)} · Rekening ${rp(j.rekening)}</div></div>
    </div>
    <div class="lv-row">
      <div class="lv-card"><h3><span class="hic hic-violet">${icShare}</span>Keuangan ${monthLabel(S.month)}</h3>
        <div class="lv-line" data-goto="keuangan-pengeluaran"><div class="ic lv-ic-rose">${icArrowUR}</div><div class="t"><b>Pengeluaran</b><span>total bulan ini</span></div><div class="v">${rp(j.expenseTotal)}</div></div>
        <div class="lv-line" data-goto="bayar-tunggakan"><div class="ic lv-ic-amber">${icInfo}</div><div class="t"><b>Tunggakan</b><span>${j.arrearsCount} tagihan menunggak</span></div><div class="v">${rp(j.arrearsTotal)}</div></div>
        <div class="lv-line" data-goto="penggajian"><div class="ic lv-ic-violet">${icNote}</div><div class="t"><b>Gaji harus dibayar</b><span>dari total ${rp(j.payrollDue)}</span></div><div class="v">${rp(j.payrollRemaining)}</div></div>
        <button type="button" class="lv-foot" data-goto="keuangan-saldo">Lihat Detail Keuangan →</button>
      </div>
      <div class="lv-card">${jadwalHtml}</div>
    </div>
    <div class="lv-card" style="margin-top:14px"><h3>Cara mencoba demo ini</h3>
      <ol class="lv-howto">
        <li>Tambah murid baru di menu <b>Murid</b> (pilih kelas + guru), atau impor banyak murid lewat Excel/CSV.</li>
        <li>Catat pembayaran di menu <b>Bayar</b> — coba bayar gabungan, bayar lewat guru, atau lampirkan bukti transfer.</li>
        <li>Kirim pengumuman ke murid dari menu <b>Broadcast</b>.</li>
        <li>Lihat jadwal &amp; tandai kehadiran di menu <b>Jadwal</b> / <b>Absensi</b>, termasuk hari libur SMC.</li>
        <li>Cek hitungan gaji guru di menu <b>Penggajian</b> dan saldo di <b>Keuangan</b>.</li>
        <li>Coba <b>Lupa Password</b> di halaman masuk — pertanyaan keamanan sudah dibuat untuk akun demo.</li>
      </ol>
    </div>`;
  // Kartu & baris Beranda bisa diklik — buka menu yang bersangkutan.
  const GOTO = {
    murid: () => { S.muridTab = 'aktif'; go('murid'); },
    guru: () => go('guru'),
    jadwal: () => go('jadwal'),
    'keuangan-pemasukan': () => { S.finTab = 'io'; S.finKind = 'income'; go('keuangan'); },
    'keuangan-saldo': () => { S.finTab = 'ringkasan'; go('keuangan'); },
    'keuangan-pengeluaran': () => { S.finTab = 'io'; S.finKind = 'expense'; go('keuangan'); },
    'bayar-tunggakan': () => { S.payTab = 'bayar'; S.billFilter = 'tunggakan'; go('bayar'); },
    penggajian: () => { S.paygTab = 'reguler'; go('penggajian'); },
  };
  document.querySelectorAll('#dash [data-goto]').forEach(el => el.onclick = () => { const fn = GOTO[el.dataset.goto]; if (fn) fn(); });
}

// ---------- Murid ----------
// ---------- Detail murid lengkap (popup, seperti aplikasi asli) ----------
async function renderStudentDetail(id) {
  const body = openModal(`<div id="studentDetail"><div class="skel">Memuat detail murid…</div></div>`, { wide: true });
  const j = await api(`/api/students/${id}/history?month=${S.month}`);
  if (!j.ok) { body.querySelector('#studentDetail').innerHTML = `<div class="err">${esc(j.error || 'Murid tidak ditemukan.')}</div>`; return; }
  const s = j.student;
  const billHtml = j.billing.length ? j.billing.map(b => `<div class="kv"><span>${b.class} · ${esc((S.teachers.find(t => t.id === b.teacherId) || {}).name || '')} · ${TYPES[b.type] || b.type}${freqSuffix(b)}<br><span class="muted">Tarif ${rp(b.tariff)} · Sudah bayar ${rp(b.paid)}${b.creditApplied ? ` · Kredit dipakai ${rp(b.creditApplied)}` : ''}</span></span><span style="text-align:right"><b>${b.remaining > 0 ? 'Sisa ' + rp(b.remaining) : 'Lunas'}</b>${b.arrearsMonths ? `<br><span class="badge red">${esc(arrearsText(b))}</span><br><span class="muted">Tunggakan ${rp(b.arrears)}</span>` : ''}<br><span class="muted" style="white-space:nowrap">${b.status === 'lunas' ? 'Lunas' : b.status === 'tunggakan' ? 'Tunggakan' : 'Belum bayar'} · ${b.month}</span></span></div>`).join('') : '<p class="muted">Belum ada tagihan (murid belum terdaftar di kelas mana pun).</p>';
  const meetHtml = j.meetings.length ? j.meetings.map(r => `<div class="kv"><span>${r.class} · ${TYPES[r.type] || r.type}${freqSuffix(r)}</span><b>Sisa ${r.remaining} dari ${r.quota} (terpakai ${r.used}${r.libur ? `, termasuk libur SMC kepakai ${r.libur}` : ''})${r.replacementRemaining ? ` · Pengganti kurang ${r.replacementRemaining}` : ''}</b></div>`).join('') : '<p class="muted">Belum ada data pertemuan.</p>';
  const payHtml = j.payments.filter(p => p.kind !== 'pendaftaran').length ? j.payments.filter(p => p.kind !== 'pendaftaran').slice(0, 10).map(p => `<div class="kv"><span><b>${rp(p.amount)}</b> · ${p.class}<br><span class="muted">${p.receipt} · ${p.period} · ${p.date} · ${p.method}${p.groupCode ? ` · ${p.groupCode}` : ''}${p.viaTeacherId ? ' · Lewat guru' : ''}${p.hasProof ? ' · Ada bukti' : ''}</span></span><span class="muted">${p.note ? expandableText(p.note) : ''}</span></div>`).join('') + (j.payments.filter(p => p.kind !== 'pendaftaran').length > 10 ? `<p class="muted">dan ${j.payments.filter(p => p.kind !== 'pendaftaran').length - 10} pembayaran lainnya.</p>` : '') : '<p class="muted">Belum ada pembayaran tercatat untuk murid ini.</p>';
  const attHtml = j.attendance.length ? j.attendance.slice(0, 10).map(a => `<div class="kv"><span><b>${a.class || '-'}</b>${a.time ? ` · ${fmtTime(a.time)}` : ''} · ${a.date}<br><span class="muted">${esc(a.teacherName || '')}${a.manual ? ' · Absensi manual' : ' · Dari jadwal'}</span></span><span class="badge">${a.status}</span></div>`).join('') + (j.attendance.length > 10 ? `<p class="muted">dan ${j.attendance.length - 10} absensi lainnya — lihat rekap di menu Absensi.</p>` : '') : '<p class="muted">Belum ada absensi tercatat untuk murid ini.</p>';
  body.innerHTML = `<div class="card"><h3>${esc(s.name)} (${s.nim})</h3>
      <div class="kv"><span>Nama Lengkap</span><b>${esc(s.name)}</b></div>
      <div class="kv"><span>Nama Panggilan</span><b>${esc(s.nickname || '-')}</b></div>
      <div class="kv"><span>Jenis Kelamin</span><b>${esc(s.gender || '—')}</b></div>
      <div class="kv"><span>No HP</span><b>${esc(s.phone || '-')}</b></div>
      <div class="kv"><span>Alamat</span><b>${esc(s.address || '-')}</b></div>
      <div class="kv"><span>Status</span><b>${s.active ? 'Aktif' : 'Nonaktif'}</b></div>
      <h4 style="margin:12px 0 4px">Kelas &amp; Riwayat Pindah Kelas</h4>
      ${enrollmentHistoryRows(s)}
      <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn ghost small" id="sdEdit">Ubah Data</button>
        ${openEnrollments(s).length ? '<button class="btn ghost small" id="sdTransfer">Pindah Kelas</button>' : ''}
        <a class="btn ghost small" target="_blank" href="${waLink(s.phone, `Halo ${s.name}, ini dari Synonym Music Course.`)}">Hubungi via WhatsApp</a>
        <button class="btn danger small" id="sdDel">Hapus</button>
      </div></div>
    <div class="card"><h3>Sisa Pertemuan (${S.month})</h3>${meetHtml}</div>
    <div class="card"><h3>Status Tagihan (${S.month})</h3>${billHtml}</div>
    <div class="card"><h3>Riwayat Pembayaran</h3>${payHtml}</div>
    <div class="card"><h3>Riwayat Absensi</h3>${attHtml}</div>`;
  refreshExpandableText();
  $('#sdEdit').onclick = () => { closeModal(); studentForm(s.id); };
  const sdTr = $('#sdTransfer');
  if (sdTr) sdTr.onclick = () => transferForm(s.id, () => renderStudentDetail(s.id));
  $('#sdDel').onclick = async () => {
    if (!confirm(`Hapus murid ${s.name} (${s.nim})?`)) return;
    await api(`/api/students/${s.id}`, 'DELETE');
    await loadRefs();
    S._followupCount = null;
    closeModal();
    renderMurid();
  };
}
// ---------- Jumlah murid di tiap tab Murid ----------
// aktif/semua dihitung dari S.students; tindak lanjut dari
// /api/students/followup (kriteria yang sama dengan isi tab itu) dan
// di-cache selama halaman Murid tampil — dimuat ulang tiap ada
// tambah/ubah/hapus murid (cache dikosongkan di sana).
function updateMuridTabLabels() {
  const tabs = document.querySelectorAll('#muridTabs button');
  if (!tabs.length) return;
  const aktif = S.students.filter(s => s.active).length;
  const tindak = (S._followupCount === null || S._followupCount === undefined) ? null : S._followupCount;
  tabs.forEach(b => {
    if (b.dataset.tab === 'aktif') b.textContent = `Murid Aktif (${aktif})`;
    else if (b.dataset.tab === 'semua') b.textContent = `Semua Murid SMC (${S.students.length})`;
    else if (b.dataset.tab === 'tindak') b.textContent = tindak === null ? 'Nonaktif / Perlu Tindak Lanjut (…)' : `Nonaktif / Perlu Tindak Lanjut (${tindak})`;
  });
}
async function refreshFollowupCount() {
  if (S._followupCount !== null && S._followupCount !== undefined) return S._followupCount;
  const j = await api('/api/students/followup');
  if (j.ok) { S._followupCount = j.items.length; updateMuridTabLabels(); }
  return S._followupCount;
}
async function renderMurid() {
  const m = $('#main');
  m.innerHTML = `<h2>Murid</h2>
    <div class="tabs" id="muridTabs">
      <button data-tab="aktif" class="${S.muridTab === 'aktif' ? 'active' : ''}">Murid Aktif</button>
      <button data-tab="semua" class="${S.muridTab === 'semua' ? 'active' : ''}">Semua Murid SMC</button>
      <button data-tab="tindak" class="${S.muridTab === 'tindak' ? 'active' : ''}">Nonaktif / Perlu Tindak Lanjut</button>
    </div>
    <div class="card"><div class="row">
      <div><label style="margin-top:0">Cari nama / panggilan / NIM / HP</label><input id="mq" placeholder="mis. Alya, Lya, SMC-0001, 0812…"></div>
      <div><label style="margin-top:0">Kelas</label><select id="mclass"><option value="">Semua kelas</option>${CLASSES.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div style="flex:0"><label>&nbsp;</label><button class="btn" id="addStudentBtn">+ Tambah Murid</button></div>
    </div></div>
    <div class="card"><h3>Import &amp; Download</h3>
      <p class="muted">Tambah banyak murid sekaligus lewat file Excel/CSV, atau unduh data murid yang sudah ada.</p>
      <div class="row" style="margin-top:10px">
        <button class="btn ghost" id="impBtn">Impor File (.xlsx/.csv)</button>
        <button class="btn ghost" id="expXBtn">Download Excel</button>
        <button class="btn ghost" id="expCBtn">Download CSV</button>
      </div>
    </div>
    <div id="studentList"><div class="skel">Memuat daftar murid…</div></div>`;
  document.querySelectorAll('#muridTabs button').forEach(b => b.onclick = () => { S.muridTab = b.dataset.tab; renderMurid(); });
  updateMuridTabLabels();
  refreshFollowupCount();
  $('#expXBtn').onclick = () => downloadFile('/api/students/export?format=xlsx', 'murid-smc.xlsx');
  $('#expCBtn').onclick = () => downloadFile('/api/students/export?format=csv', 'murid-smc.csv');
  $('#impBtn').onclick = () => openStudentImport();
  // Popup impor murid: pemilih file, tautan unduh template, hasil impor.
  const openStudentImport = () => {
    const body = openModal(`<h3>Impor Murid</h3>
      <p class="muted">Tambah banyak murid sekaligus lewat file Excel/CSV. Di template, kolom pilihan bisa diklik (dropdown) — termasuk Frekuensi per kelas (Seminggu 1 kali/Seminggu 2 kali) — NIM dikosongkan saja karena dibuat otomatis, dan hanya Nama yang wajib — data lain boleh dilengkapi kemudian di web.</p>
      <div style="margin-top:10px"><button class="btn ghost" id="impTplM">Unduh Template (.xlsx)</button></div>
      <label style="margin-top:12px">Pilih file (.xlsx/.csv)</label>
      <input type="file" id="impFileM" accept=".xlsx,.xls,.csv">
      <div id="impMsgM" style="margin-top:10px"></div>
      <div style="margin-top:14px" class="row"><button class="btn ghost" id="impCloseM">Tutup</button></div>`);
    body.querySelector('#impTplM').onclick = () => downloadFile('/api/students/template', 'template-murid-smc.xlsx');
    body.querySelector('#impCloseM').onclick = closeModal;
    body.querySelector('#impFileM').onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      const dataBase64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
      const j = await api('/api/students/import', 'POST', { filename: f.name, dataBase64 });
      const msgEl = body.querySelector('#impMsgM');
      if (!j.ok) { errBox(msgEl, j.error); return; }
      let html = `<div class="okmsg">Impor selesai: ${j.created} murid ditambahkan.${j.errors.length ? ` ${j.errors.length} baris gagal.` : ''}</div>`;
      if (j.errors.length) html += `<div class="err">${j.errors.map(x => `Baris ${x.row}: ${esc(x.message)}`).join('<br>')}</div>`;
      msgEl.innerHTML = html;
      await loadRefs();
      S._followupCount = null;
      updateMuridTabLabels();
      refreshFollowupCount();
      load();
    };
  };
  // Cache tunggakan bulan berjalan selama halaman Murid ini tampil.
  let billArrears = null;
  const load = async () => {
    if (S.muridTab === 'tindak') {
      const j = await api('/api/students/followup');
      if (!j.ok) return;
      S._followupCount = j.items.length;
      updateMuridTabLabels();
      $('#studentList').innerHTML = j.items.length ? `<div class="card"><h3>Kelompok Khusus — Perlu Tindak Lanjut (${j.items.length} murid)</h3>
        ${j.items.map(it => `<div class="kv" style="display:block;padding:10px 0">
          <div><b>${esc(it.student.name)}</b> (${it.student.nim})${it.student.nickname ? ` — panggilan: ${esc(it.student.nickname)}` : ''} — ${it.reasons.map(esc).join('; ')}</div>
          <div class="muted">Sisa tagihan: ${rp(it.remaining)}</div>
          ${it.arrearsMonths ? `<div class="muted"><span class="badge red">${esc(arrearsText(it))}</span></div>` : ''}
          <div style="margin-top:6px">
            ${!it.student.active ? `<button class="btn ghost small" data-act="${it.student.id}">Aktifkan Kembali</button>` : ''}
            <button class="btn ghost small" data-wa="${it.student.id}">Hubungi via WhatsApp</button>
            <button class="btn ghost small" data-pay="${it.student.id}">Catat Pembayaran</button>
            <button class="btn ghost small" data-detail="${it.student.id}">Detail</button>
            <button class="btn danger small" data-del="${it.student.id}">Hapus</button>
          </div></div>`).join('')}
      </div>` : '<div class="card">Tidak ada murid yang perlu tindak lanjut bulan ini (0 murid) — murid masuk ke sini bila berstatus nonaktif, atau tidak pernah hadir dan belum bayar lebih dari 1 bulan.</div>';
      document.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => { await api(`/api/students/${b.dataset.act}`, 'PUT', { active: true }); await loadRefs(); S._followupCount = null; updateMuridTabLabels(); refreshFollowupCount(); load(); });
      document.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { S.payPresetStudentId = b.dataset.pay; S.payTab = 'bayar'; go('bayar'); });
      document.querySelectorAll('[data-detail]').forEach(b => b.onclick = () => renderStudentDetail(b.dataset.detail));
      document.querySelectorAll('[data-wa]').forEach(b => b.onclick = () => {
        const s = S.students.find(x => x.id === b.dataset.wa);
        window.open(waLink(s.phone, `Halo ${s.name}, ini dari Synonym Music Course.`), '_blank');
      });
      document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        if (!confirm('Hapus murid ini?')) return;
        await api(`/api/students/${b.dataset.del}`, 'DELETE');
        await loadRefs();
        S._followupCount = null;
        updateMuridTabLabels();
        refreshFollowupCount();
        load();
      });
      return;
    }
    const j = await api(`/api/students?q=${encodeURIComponent($('#mq').value)}&class=${encodeURIComponent($('#mclass').value)}`);
    if (!j.ok) return;
    // Tanpa saringan, daftar ini adalah semua murid: segarkan salinan lokal
    // + hitungan tab supaya tidak basi (mis. murid baru dari sesi lain).
    if (!$('#mq').value && !$('#mclass').value) { S.students = j.students; updateMuridTabLabels(); }
    // Tunggakan bulan berjalan (sekali per tampilan halaman) untuk badge murid.
    if (!billArrears) {
      billArrears = {};
      const bj = await api(`/api/billing?month=${S.month}`);
      if (bj.ok) bj.rows.forEach(r => {
        if (r.arrearsMonths > 0) {
          const cur = billArrears[r.studentId];
          if (!cur || r.arrearsMonths > cur.months) billArrears[r.studentId] = { months: r.arrearsMonths, first: r.firstArrearsMonth };
        }
      });
    }
    let list = j.students;
    if (S.muridTab === 'aktif') list = list.filter(s => s.active);
    $('#studentList').innerHTML = list.length ? `<div class="cardgrid">` + list.map(s => {
      const a = billArrears[s.id];
      return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div><b>${esc(s.name)}</b> <span class="muted">${s.nim}</span> ${s.active ? '<span class="badge">Aktif</span>' : '<span class="badge grey">Nonaktif</span>'}${a ? ` <span class="badge red">${esc(arrearsText(a))}</span>` : ''}${s.nickname ? `<br><span class="muted">Panggilan: ${esc(s.nickname)}</span>` : ''}<br>
      <span class="muted">${s.gender ? esc(s.gender) + ' · ' : ''}${esc(s.phone || '-')}</span><br>
      ${enrollmentChips(s)}</div>
      <div style="display:flex;gap:6px;align-items:flex-start;flex-wrap:wrap">
        <button class="btn ghost small" data-detail="${s.id}">Detail</button>
        <button class="btn ghost small" data-edit="${s.id}">Ubah</button>
        ${openEnrollments(s).length ? `<button class="btn ghost small" data-transfer="${s.id}">Pindah Kelas</button>` : ''}
        <button class="btn danger small" data-del="${s.id}">Hapus</button>
      </div></div></div>`; }).join('') + `</div>` : '<div class="card">Tidak ada murid yang cocok.</div>';
    document.querySelectorAll('[data-detail]').forEach(b => b.onclick = () => renderStudentDetail(b.dataset.detail));
    document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => studentForm(b.dataset.edit));
    document.querySelectorAll('[data-transfer]').forEach(b => b.onclick = () => transferForm(b.dataset.transfer, load));
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Hapus murid ini?')) return;
      await api(`/api/students/${b.dataset.del}`, 'DELETE');
      await loadRefs();
      S._followupCount = null;
      updateMuridTabLabels();
      refreshFollowupCount();
      load();
    });
  };
  $('#mq').oninput = load;
  $('#mclass').onchange = load;
  $('#addStudentBtn').onclick = () => studentForm(null);
  await load();
}
function teacherOptionsFor(cls, selectedId) {
  const list = S.teachers.filter(t => t.classes.includes(cls));
  return list.map(t => `<option value="${t.id}" ${t.id === selectedId ? 'selected' : ''}>${esc(t.name)} (${t.nig})</option>`).join('') || '<option value="">(tidak ada guru)</option>';
}
function studentForm(id) {
  const st = id ? S.students.find(s => s.id === id) : null;
  const enrRows = (st ? openEnrollments(st) : [{ class: 'Piano', teacherId: 'T07', type: 'reguler' }]).map(e => `
    <div class="row" data-enr="1">
      <div><label>Kelas</label><select class="enr-class">${CLASSES.map(c => `<option ${c === e.class ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div><label>Guru</label><select class="enr-teacher">${teacherOptionsFor(e.class, e.teacherId)}</select></div>
      <div><label>Jenis les</label><select class="enr-type">${Object.entries(TYPES).map(([v, l]) => `<option value="${v}" ${v === e.type ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div><label>Frekuensi</label><select class="enr-freq">${freqOptions(e.freq)}</select></div>
      <div style="flex:0"><label>&nbsp;</label><button type="button" class="btn danger small" data-delrow="1">Hapus baris</button></div>
    </div>`).join('');
  const regFee = (!st && S.settings) ? (Number(S.settings.biayaPendaftaran ?? 100000) || 0) : (!st ? 100000 : 0);
  const body = openModal(`<h3>${st ? 'Ubah Murid' : 'Tambah Murid'}</h3>
    <label>Nama lengkap</label><input id="sfName" value="${st ? esc(st.name) : ''}">
    <label>Nama Panggilan (opsional)</label><input id="sfNickname" value="${st ? esc(st.nickname || '') : ''}" placeholder="mis. Lya" maxlength="60">
    <label>Jenis Kelamin</label><select id="sfGender">${genderOptions(st && st.gender)}</select>
    <label>No HP</label><input id="sfPhone" value="${st ? esc(st.phone) : ''}" placeholder="08xxxxxxxxxx">
    <label>Alamat (opsional)</label><textarea id="sfAddress" rows="2" placeholder="Alamat tempat tinggal">${st ? esc(st.address || '') : ''}</textarea>
    ${!st && regFee > 0 ? `<div class="card" style="background:#f8fafc;margin-top:10px"><p class="muted" style="margin:0 0 6px" id="sfRegFeeLabel">Biaya administrasi pendaftaran: <b>${rp(regFee)}</b></p>
      <label style="margin:0"><input type="checkbox" id="sfRegFee" style="width:auto" checked> <span id="sfRegFeeCheckLabel">Kenakan biaya administrasi pendaftaran (${rp(regFee)})</span></label>
      <div id="sfRegFeeMethodWrap" style="margin-top:8px"><label>Metode pembayaran biaya pendaftaran</label><select id="sfRegFeeMethod"><option value="tunai">Tunai</option><option value="transfer">Transfer</option><option value="qris">QRIS</option><option value="lainnya">Lainnya</option></select></div>
      <p class="muted" style="margin:6px 0 0">Biaya ini tercatat sebagai pemasukan (kategori Pendaftaran) di Keuangan dan Laporan Bulanan; bukan pembayaran SPP, tanpa kwitansi SMC-BYR.</p></div>` : ''}
    <div id="enrBox">${enrRows}</div>
    <div style="margin-top:10px"><button class="btn ghost small" id="sfAddClass">+ Tambah kelas</button></div>
    ${st && (st.enrollments || []).some(e => e.until) ? '<p class="muted" style="margin:6px 0 0">Kelas lama yang sudah selesai karena pindah kelas tidak tampil di sini dan tetap tersimpan sebagai riwayat (lihat Detail murid).</p>' : ''}
    <p class="muted" style="margin:6px 0 0">Frekuensi Seminggu 2 kali: murid les 2 kali seminggu (8 pertemuan/bulan), tagihan bulanannya tarif kategori x2. Biaya pendaftaran dihitung per registrasi: jumlah frekuensi semua kelas x biaya pendaftaran.</p>
    <label>Status</label><select id="sfActive"><option value="1" ${!st || st.active ? 'selected' : ''}>Aktif</option><option value="0" ${st && !st.active ? 'selected' : ''}>Nonaktif</option></select>
    <div style="margin-top:14px" class="row"><button class="btn" id="sfSave">Simpan</button><button class="btn ghost" id="sfCancel">Batal</button></div>
    <div id="sfErr"></div>`);
  const bindClass = row => {
    row.querySelector('.enr-class').onchange = e => {
      row.querySelector('.enr-teacher').innerHTML = teacherOptionsFor(e.target.value, null);
    };
  };
  // Biaya pendaftaran = biaya per registrasi x jumlah frekuensi semua kelas
  // (1 kelas seminggu 2 kali = 2x registrasi; dua kelas 1 kali = 2x; tanpa
  // kelas tetap 1x). Label diperbarui langsung saat baris/frekuensi berubah.
  const syncRegFee = () => {
    const label = $('#sfRegFeeLabel'), checkLabel = $('#sfRegFeeCheckLabel');
    if (!label || !checkLabel) return;
    const mult = Math.max(1, [...document.querySelectorAll('#enrBox .enr-freq')].reduce((a, s) => a + (Number(s.value) === 2 ? 2 : 1), 0));
    const total = regFee * mult;
    const suffix = mult > 1 ? ` (${mult}× registrasi)` : '';
    label.innerHTML = `Biaya administrasi pendaftaran: <b>${rp(total)}</b>${suffix}`;
    checkLabel.textContent = `Kenakan biaya administrasi pendaftaran (${rp(total)}${suffix})`;
  };
  $('#enrBox').addEventListener('change', syncRegFee);
  document.querySelectorAll('#enrBox .row').forEach(bindClass);
  // Hapus baris kelas (delegasi: berlaku juga untuk baris yang baru ditambah).
  // Menyimpan setelah baris dihapus benar-benar menghapus pendaftaran kelas itu.
  $('#enrBox').onclick = e => {
    const btn = e.target.closest('[data-delrow]');
    if (!btn) return;
    btn.closest('.row').remove();
    syncRegFee();
    if (!document.querySelectorAll('#enrBox .row').length) {
      $('#enrBox').innerHTML = '<p class="muted" id="enrEmptyNote">Semua baris kelas dihapus — menyimpan akan menghapus semua pendaftaran kelas murid ini.</p>';
    }
  };
  $('#sfAddClass').onclick = () => {
    const note = $('#enrEmptyNote');
    if (note) note.remove();
    const d = document.createElement('div');
    d.innerHTML = `<div class="row" data-enr="1"><div><label>Kelas</label><select class="enr-class">${CLASSES.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div><label>Guru</label><select class="enr-teacher">${teacherOptionsFor('Drum', null)}</select></div>
      <div><label>Jenis les</label><select class="enr-type">${Object.entries(TYPES).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
      <div><label>Frekuensi</label><select class="enr-freq">${freqOptions(1)}</select></div>
      <div style="flex:0"><label>&nbsp;</label><button type="button" class="btn danger small" data-delrow="1">Hapus baris</button></div></div>`;
    $('#enrBox').appendChild(d);
    bindClass(d.querySelector('.row'));
    syncRegFee();
  };
  $('#sfCancel').onclick = () => closeModal();
  const regFeeCheck = $('#sfRegFee');
  if (regFeeCheck) regFeeCheck.onchange = () => { const w = $('#sfRegFeeMethodWrap'); if (w) w.style.display = regFeeCheck.checked ? 'block' : 'none'; };
  $('#sfSave').onclick = async () => {
    const enrollments = [...document.querySelectorAll('#enrBox .row')].map(r => ({
      class: r.querySelector('.enr-class').value,
      teacherId: r.querySelector('.enr-teacher').value,
      type: r.querySelector('.enr-type').value,
      freq: Number(r.querySelector('.enr-freq').value) || 1,
    }));
    const payload = { name: $('#sfName').value, nickname: $('#sfNickname').value, gender: $('#sfGender').value, phone: $('#sfPhone').value, address: $('#sfAddress').value, active: $('#sfActive').value === '1', enrollments };
    if (!st && regFeeCheck && regFeeCheck.checked) { payload.chargeRegFee = true; payload.regFeeMethod = ($('#sfRegFeeMethod') || {}).value || 'tunai'; }
    const j = st ? await api(`/api/students/${st.id}`, 'PUT', payload) : await api('/api/students', 'POST', payload);
    if (!j.ok) return errBox($('#sfErr'), j.error);
    await loadRefs();
    S._followupCount = null;
    closeModal();
    renderMurid();
  };
}

// ---------- Pindah Kelas ----------
// Popup pindah kelas: kelas lama (yang sedang/akan diambil) diganti kelas
// baru mulai bulan berlaku (bawaan bulan depan). Tagihan bulan berjalan
// tetap kelas lama; riwayat pembayaran/absensi/jadwal lama tetap tersimpan;
// biaya pendaftaran tidak dikenakan lagi. Jadwal kelas baru dibuat
// terpisah di menu Jadwal (template kelas lama berhenti otomatis).
function transferForm(studentId, after) {
  const st = S.students.find(s => s.id === studentId);
  if (!st) return;
  const open = openEnrollments(st);
  if (!open.length) { alert(`${st.name} belum mengambil kelas apa pun, jadi belum bisa pindah kelas.`); return; }
  const body = openModal(`<h3>Pindah Kelas — ${esc(st.name)} (${st.nim})</h3>
    <p class="muted">Murid tetap orang yang sama (NIM sama). Tagihan bulan berjalan tetap kelas lama; mulai bulan berlaku tagihan memakai kelas dan guru baru, dan kelas lama tidak tertagih lagi. Riwayat pembayaran dan absensi kelas lama tetap tersimpan. Jadwal lama berhenti otomatis — jadwal kelas baru dibuat terpisah di menu Jadwal. Tidak ada biaya pendaftaran lagi.</p>
    <label>Kelas lama yang diganti</label>
    <select id="trFrom">${open.map(e => `<option value="${e.class}">${e.class} · ${esc((S.teachers.find(t => t.id === e.teacherId) || {}).name || '')} · ${TYPES[e.type]}${freqSuffix(e)}${e.since && e.since > monthNow() ? ' (mulai ' + monthLabel(e.since) + ')' : ''}</option>`).join('')}</select>
    <label>Kelas baru</label><select id="trTo"></select>
    <label>Guru baru</label><select id="trTeacher"></select>
    <label>Jenis les</label><select id="trType">${Object.entries(TYPES).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
    <label>Frekuensi</label><select id="trFreq">${freqOptions(1)}</select>
    <label>Mulai berlaku bulan</label><input id="trMonth" type="month" value="${nextMonthStr(monthNow())}" min="${monthNow()}">
    <p class="muted" id="trExplain" style="margin:8px 0 0"></p>
    <div style="margin-top:14px" class="row"><button class="btn" id="trSave">Simpan Pindah Kelas</button><button class="btn ghost" id="trCancel">Batal</button></div>
    <div id="trErr"></div>`);
  const fromSel = body.querySelector('#trFrom'), toSel = body.querySelector('#trTo'),
    teacherSel = body.querySelector('#trTeacher'), monthIn = body.querySelector('#trMonth');
  const syncTo = () => {
    const taken = new Set(open.map(e => e.class));
    const opts = CLASSES.filter(c => c !== fromSel.value && !taken.has(c));
    toSel.innerHTML = opts.map(c => `<option>${c}</option>`).join('') || '<option value="">(tidak ada kelas lain)</option>';
    syncTeacher();
  };
  const syncTeacher = () => { teacherSel.innerHTML = teacherOptionsFor(toSel.value, null); syncExplain(); };
  const syncExplain = () => {
    const eff = monthIn.value || nextMonthStr(monthNow());
    body.querySelector('#trExplain').textContent = toSel.value
      ? `Artinya: tagihan ${fromSel.value} terakhir bulan ${monthLabel(prevMonthStr(eff))} — kelas ${toSel.value} mulai ditagih ${monthLabel(eff)}. Tunggakan ${fromSel.value} yang belum lunas tetap bisa dilunasi sesudahnya dan tetap jadi bagian guru ${fromSel.value}.`
      : '';
  };
  fromSel.onchange = syncTo;
  toSel.onchange = syncTeacher;
  monthIn.onchange = syncExplain;
  syncTo();
  body.querySelector('#trCancel').onclick = () => closeModal();
  body.querySelector('#trSave').onclick = async () => {
    const j = await api(`/api/students/${st.id}/transfer`, 'POST', {
      fromClass: fromSel.value, toClass: toSel.value, teacherId: teacherSel.value,
      type: body.querySelector('#trType').value, freq: Number(body.querySelector('#trFreq').value) || 1,
      effectiveMonth: monthIn.value,
    });
    if (!j.ok) return errBox(body.querySelector('#trErr'), j.error);
    await loadRefs();
    clearBillCache();
    closeModal();
    alert(`${st.name} pindah dari ${j.fromClass} ke ${j.toClass} mulai ${monthLabel(j.effectiveMonth)}. Tagihan ${j.fromClass} terakhir ${monthLabel(j.lastOldMonth)}.${j.templatesStopped ? ` ${j.templatesStopped} template jadwal ${j.fromClass} berhenti mulai ${monthLabel(j.effectiveMonth)}.` : ''} Buat jadwal ${j.toClass} di menu Jadwal.`);
    if (after) after();
  };
}

// ---------- Guru ----------
function renderGuru() {
  const m = $('#main');
  m.innerHTML = `<h2>Guru</h2>
    <div class="card"><div class="row">
      <div><label style="margin-top:0">Cari nama / NIG</label><input id="gq" placeholder="mis. Danu, SMC-G001"></div>
      <div style="flex:0"><label>&nbsp;</label><button class="btn" id="addTeacherBtn">+ Tambah Guru</button></div>
    </div></div>
    <div id="guruList"><div class="skel">Memuat daftar guru…</div></div>
    <p class="muted">Aturan pembagian gaji (contoh): guru umum 50% dari pembayaran murid yang masuk; Biola 75% untuk Ari Nugroho; Home Privat Piano mengikuti aturan khusus (dalam kota Rp175.000, luar kota Rp300.000 per murid). Guru baru langsung muncul di pilihan guru pada form Murid dan form Jadwal.</p>`;
  const load = () => {
    const q = $('#gq').value.trim().toLowerCase();
    const list = S.teachers.filter(t => !q || t.name.toLowerCase().includes(q) || t.nig.toLowerCase().includes(q));
    $('#guruList').innerHTML = list.length ? `<div class="cardgrid">` + list.map(t => {
      const n = S.students.filter(s => currentEnrollments(s).some(e => e.teacherId === t.id)).length;
      return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <div><b>${esc(t.name)}</b> <span class="muted">${t.nig}</span>${t.isOwner ? ' <span class="badge amber">Juga owner</span>' : ''}${t.status === 'nonaktif' ? ' <span class="badge">Nonaktif</span>' : ''}<br>
        <span class="muted">${t.classes.join(', ')}</span><br>
        <span class="muted">${esc(t.phone || '-')} · ${n} murid</span></div>
        <div style="display:flex;gap:6px;align-items:flex-start;flex-wrap:wrap">
          <button class="btn ghost small" data-detail="${t.id}">Detail</button>
          <button class="btn ghost small" data-edit="${t.id}">Ubah</button>
          <button class="btn danger small" data-del="${t.id}">Hapus</button>
        </div></div></div>`;
    }).join('') + `</div>` : '<div class="card">Tidak ada guru yang cocok.</div>';
    document.querySelectorAll('[data-detail]').forEach(b => b.onclick = () => showTeacherDetail(b.dataset.detail));
    document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => teacherForm(b.dataset.edit));
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      const t = S.teachers.find(x => x.id === b.dataset.del);
      const n = S.students.filter(s => currentEnrollments(s).some(e => e.teacherId === t.id)).length;
      if (!confirm(`Hapus guru ${t.name} (${t.nig})?${n ? ` Guru ini mengajar ${n} murid — pendaftaran kelas murid-murid itu dan jadwalnya akan dibersihkan.` : ''}`)) return;
      const j = await api(`/api/teachers/${t.id}`, 'DELETE');
      if (!j.ok) return alert(j.error);
      await loadRefs();
      renderGuru();
    });
  };
  const showTeacherDetail = async id => {
    const body = openModal(`<div class="skel">Memuat detail guru…</div>`, { wide: true });
    const j = await api(`/api/teachers/${id}`);
    if (!j.ok) { body.innerHTML = `<div class="err">${esc(j.error || 'Guru tidak ditemukan.')}</div>`; return; }
    const t = j.teacher;
    body.innerHTML = `<h3>${esc(t.name)} (${t.nig})${t.isOwner ? ' <span class="badge amber">Juga owner</span>' : ''}</h3>
      <div class="kv"><span>Jenis Kelamin</span><b>${esc(t.gender || '—')}</b></div>
      <div class="kv"><span>No HP</span><b>${esc(t.phone || '-')}</b></div>
      <div class="kv"><span>Status</span><b>${t.status === 'nonaktif' ? 'Nonaktif' : 'Aktif'}</b></div>
      <div class="kv"><span>Alamat</span><b>${esc(t.address || '-')}</b></div>
      <div class="kv"><span>Catatan</span><span class="xtext-wrap">${t.notes ? expandableText(t.notes) : '-'}</span></div>
      <div class="kv"><span>Kelas yang diajar</span><b>${t.classes.join(', ')}</b></div>
      <div class="kv"><span>Murid yang diajar sekarang</span><b>${j.students.filter(s => s.classes.some(c => c.current)).length} murid</b></div>
      ${j.students.length ? `<table class="fit" style="margin-top:10px"><tr><th>NIM</th><th>Nama</th><th>Kelas</th><th>Status</th></tr>
      ${j.students.map(s => `<tr><td>${s.nim}</td><td><b>${esc(s.name)}</b></td><td>${s.classes.map(c => `${c.class} · ${TYPES[c.type]}${freqSuffix(c)}${c.current ? '' : ` <span class="muted">(${c.until && c.until < monthNow() ? 'selesai ' + monthLabel(c.until) : 'mulai ' + monthLabel(c.since)})</span>`}`).join('<br>')}</td><td>${s.active ? 'Aktif' : 'Nonaktif'}</td></tr>`).join('')}</table>` : '<p class="muted" style="margin-top:10px">Belum ada murid yang diajar guru ini.</p>'}
      <div style="margin-top:14px"><button class="btn ghost small" id="tdEdit">Ubah</button></div>`;
    refreshExpandableText();
    body.querySelector('#tdEdit').onclick = () => { closeModal(); teacherForm(id); };
  };
  const teacherForm = id => {
    const t = id ? S.teachers.find(x => x.id === id) : null;
    openModal(`<h3>${t ? `Ubah Guru — ${esc(t.name)} (${t.nig})` : 'Tambah Guru'}</h3>
      ${t ? '' : '<p class="muted">NIG dibuat otomatis (nomor berikutnya, tidak dipakai ulang).</p>'}
      <label>Nama lengkap</label><input id="tfName" value="${t ? esc(t.name) : ''}">
      <label>Jenis Kelamin</label><select id="tfGender">${genderOptions(t && t.gender)}</select>
      <label>No HP / WA</label><input id="tfPhone" value="${t ? esc(t.phone) : ''}" placeholder="08xxxxxxxxxx">
      <label>Alamat (opsional)</label><textarea id="tfAddress" rows="2" placeholder="Alamat tempat tinggal">${t ? esc(t.address || '') : ''}</textarea>
      <label>Catatan (opsional)</label><textarea id="tfNotes" rows="2" placeholder="Catatan tentang guru">${t ? esc(t.notes || '') : ''}</textarea>
      <label>Status</label><select id="tfStatus"><option value="aktif" ${!t || t.status !== 'nonaktif' ? 'selected' : ''}>Aktif</option><option value="nonaktif" ${t && t.status === 'nonaktif' ? 'selected' : ''}>Nonaktif</option></select>
      <label>Tautkan ke Owner</label><select id="tfOwner"><option value="">Bukan owner</option><option value="owner" ${t && t.isOwner ? 'selected' : ''}>Juga owner</option></select>
      <label>Kelas yang diajar (boleh lebih dari satu)</label>
      <div class="row">${CLASSES.map(c => `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;flex:0 0 auto;min-width:0"><input type="checkbox" class="tf-class" value="${c}" style="width:auto" ${t && t.classes.includes(c) ? 'checked' : ''}> ${c}</label>`).join('')}</div>
      <div style="margin-top:14px" class="row"><button class="btn" id="tfSave">Simpan</button><button class="btn ghost" id="tfCancel">Batal</button></div>
      <div id="tfErr"></div>`);
    $('#tfCancel').onclick = () => closeModal();
    $('#tfSave').onclick = async () => {
      const classes = [...document.querySelectorAll('.tf-class:checked')].map(x => x.value);
      const payload = { name: $('#tfName').value, gender: $('#tfGender').value, phone: $('#tfPhone').value, classes, address: $('#tfAddress').value, notes: $('#tfNotes').value, status: $('#tfStatus').value, isOwner: $('#tfOwner').value === 'owner' };
      const j = t ? await api(`/api/teachers/${t.id}`, 'PUT', payload) : await api('/api/teachers', 'POST', payload);
      if (!j.ok) return errBox($('#tfErr'), j.error);
      await loadRefs();
      closeModal();
      renderGuru();
    };
  };
  $('#gq').oninput = load;
  $('#addTeacherBtn').onclick = () => teacherForm(null);
  load();
}

// ---------- Kelas ----------
function renderKelas() {
  const m = $('#main');
  if (!S.kelasClass) {
    m.innerHTML = `<h2>Kelas</h2>
      <div class="card"><div class="row"><div><label style="margin-top:0">Cari guru / murid</label><input id="kq" placeholder="nama guru, nama murid, NIM…" value="${esc(S.kelasQ)}"></div></div></div>
      <div class="classgrid" id="classGrid"></div>`;
    const draw = () => {
      const q = $('#kq').value.trim();
      $('#classGrid').innerHTML = CLASSES.map(c => {
        const teachers = S.teachers.filter(t => t.classes.includes(c) && matchPerson(q, t.name, t.nig, t.phone));
        const students = S.students.filter(s => currentEnrollments(s).some(e => e.class === c) && matchPerson(q, s.name, s.nim, s.phone, s.nickname));
        return `<button class="card classcard" data-class="${c}">
          <h3>${c}</h3>
          <div class="muted">${teachers.length} guru · ${students.length} murid</div>
          <div style="margin-top:6px">${teachers.map(t => `<span class="chip">${esc(t.name)}</span>`).join('')}</div>
        </button>`;
      }).join('');
      document.querySelectorAll('[data-class]').forEach(b => b.onclick = () => { S.kelasClass = b.dataset.class; S.kelasTeacher = null; renderKelas(); });
    };
    $('#kq').oninput = e => { S.kelasQ = e.target.value; draw(); };
    draw();
    return;
  }
  const cls = S.kelasClass;
  const teachers = S.teachers.filter(t => t.classes.includes(cls));
  const students = S.students.filter(s => currentEnrollments(s).some(e => e.class === cls));
  const shown = S.kelasTeacher ? students.filter(s => currentEnrollments(s).some(e => e.class === cls && e.teacherId === S.kelasTeacher)) : students;
  const q = (S.kelasQ || '').trim();
  const shownF = shown.filter(s => matchPerson(q, s.name, s.nim, s.phone, s.nickname));
  m.innerHTML = `<h2>Kelas ${cls}</h2>
    <p><button class="btn ghost small" id="kBack">← Semua Kelas</button></p>
    <div class="card"><div class="row"><div><label style="margin-top:0">Cari guru / murid di kelas ini</label><input id="kq2" placeholder="nama guru, nama murid, NIM…" value="${esc(S.kelasQ)}"></div></div></div>
    <div class="card"><h3>Guru ${cls}</h3>
      ${teachers.map(t => {
        const n = students.filter(s => currentEnrollments(s).some(e => e.class === cls && e.teacherId === t.id)).length;
        return `<div class="kv"><span><b>${esc(t.name)}</b> (${t.nig}) — ${n} murid</span><button class="btn ghost small" data-teacher="${t.id}">${S.kelasTeacher === t.id ? 'Tampilkan semua' : 'Lihat murid'}</button></div>`;
      }).join('')}
    </div>
    <div class="card"><h3>Murid ${cls}${S.kelasTeacher ? ` — diajar ${esc((teachers.find(t => t.id === S.kelasTeacher) || {}).name || '')}` : ''} (${shownF.length})</h3>
      ${shownF.length ? `<table class="rtable"><tr><th>NIM</th><th>Nama</th><th>Guru</th><th>Jenis</th><th></th></tr>
      ${shownF.map(s => {
        const e = currentEnrollments(s).find(x => x.class === cls);
        return `<tr><td data-label="NIM">${s.nim}</td><td data-label="Nama"><b>${esc(s.name)}</b>${s.nickname ? `<br><span class="muted">Panggilan: ${esc(s.nickname)}</span>` : ''}<br><span class="muted">${esc(s.phone || '-')}</span></td><td data-label="Guru">${esc((S.teachers.find(t => t.id === e.teacherId) || {}).name || '')}</td><td data-label="Jenis">${TYPES[e.type]}${freqSuffix(e)}</td><td data-label=""><button class="btn ghost small" data-profile="${s.id}">Profil</button></td></tr>`;
      }).join('')}</table>` : '<p class="muted">Tidak ada murid yang cocok.</p>'}
    </div>`;
  $('#kBack').onclick = () => { S.kelasClass = null; S.kelasTeacher = null; renderKelas(); };
  $('#kq2').oninput = e => { S.kelasQ = e.target.value; renderKelas(); };
  document.querySelectorAll('[data-teacher]').forEach(b => b.onclick = () => { S.kelasTeacher = S.kelasTeacher === b.dataset.teacher ? null : b.dataset.teacher; renderKelas(); });
  document.querySelectorAll('[data-profile]').forEach(b => b.onclick = async () => {
    const s = S.students.find(x => x.id === b.dataset.profile);
    let meetHtml = '';
    const mj = await api(`/api/meetings?month=${S.month}&studentId=${s.id}`);
    if (mj.ok && mj.rows && mj.rows.length) {
      meetHtml = `<h4 style="margin-top:12px">Sisa Pertemuan (${S.month})</h4>` + mj.rows.map(r => `<div class="kv"><span>${r.class} · ${TYPES[r.type] || r.type}${freqSuffix(r)}</span><b>Sisa ${r.remaining} dari ${r.quota} (terpakai ${r.used})</b></div>`).join('');
    }
    openModal(`<h3>${esc(s.name)} (${s.nim})</h3>
      ${s.nickname ? `<div class="kv"><span>Nama Panggilan</span><b>${esc(s.nickname)}</b></div>` : ''}
      ${s.gender ? `<div class="kv"><span>Jenis Kelamin</span><b>${esc(s.gender)}</b></div>` : ''}
      <div class="kv"><span>No HP</span><b>${esc(s.phone || '-')}</b></div>
      <div class="kv"><span>Alamat</span><b>${esc(s.address || '-')}</b></div>
      <div class="kv"><span>Status</span><b>${s.active ? 'Aktif' : 'Nonaktif'}</b></div>
      ${enrollmentHistoryRows(s)}
      ${meetHtml}
      <div style="margin-top:10px"><a class="btn ghost small" target="_blank" href="${waLink(s.phone, `Halo ${s.name}, ini dari Synonym Music Course.`)}">Hubungi via WhatsApp</a></div>`, { wide: true });
  });
}

// ---------- Jadwal ----------
// ---------- Jadwal ----------
function roomOptions(selected) {
  return (S.settings ? S.settings.rooms : []).map(r => `<option ${r === selected ? 'selected' : ''}>${r}</option>`).join('');
}
// Pendaftaran murid+kelas (dipakai form jadwal & template).
const enrollmentOf = (studentId, cls) => {
  const st = S.students.find(s => s.id === studentId);
  return st && openEnrollments(st).find(e => e.class === cls);
};
// Pilihan berurutan: murid → kelas (hanya kelas murid itu) → guru otomatis.
const syncClassTeacher = (studentSel, classSel, teacherSel) => {
  const st = S.students.find(s => s.id === studentSel.value);
  const syncTeacher = () => {
    const enr = st && enrollmentOf(st.id, classSel.value);
    const t = enr && S.teachers.find(x => x.id === enr.teacherId);
    teacherSel.innerHTML = t ? `<option value="${t.id}">${esc(t.name)} (${t.nig})</option>` : '<option value="">(tidak ada guru)</option>';
  };
  if (!st || !openEnrollments(st).length) { classSel.innerHTML = ''; teacherSel.innerHTML = ''; return; }
  const prev = classSel.value;
  classSel.innerHTML = openEnrollments(st).map(e => `<option value="${e.class}">${e.class} · ${TYPES[e.type]}${e.since && e.since > monthNow() ? ' (mulai ' + monthLabel(e.since) + ')' : ''}</option>`).join('');
  if ([...classSel.options].some(o => o.value === prev)) classSel.value = prev;
  classSel.onchange = syncTeacher;
  syncTeacher();
};
// ---------- Pemilih murid jadwal: yang jadwalnya belum penuh per kelas ----------
// Sumber: /api/schedule/readiness — tiap murid membawa classes[] dengan freq,
// templateCount (template mingguan kelas itu) dan weekCount (jadwal nyata
// kelas itu minggu berjalan). S._schedCount memetakan kelas -> id murid ->
// {tpl, week, freq}. Murid tetap tampil selama hitungannya di bawah
// frekuensinya: form template memakai tpl (seminggu 2 kali tampil sampai
// punya 2 template, mis. Senin + Rabu), form jadwal harian memakai week.
// Murid seminggu 1 kali berperilaku seperti sebelumnya.
function rebuildSchedByClass(ready) {
  const map = {};
  if (ready && ready.ok) ready.students.forEach(r => {
    (r.classes || []).forEach(c => {
      (map[c.class] = map[c.class] || {})[r.studentId] = {
        tpl: c.templateCount || 0,
        week: c.weekCount || 0,
        freq: Number(c.freq) === 2 ? 2 : 1,
        paid: c.paid,
      };
    });
  });
  S._schedCount = map;
}
async function ensureSchedMap() {
  // Selalu ambil segar saat form jadwal dibuka: murid yang baru didaftarkan
  // atau template yang baru dibuat/dihapus harus langsung tercermin,
  // tidak menunggu muat ulang halaman.
  const r = await api(`/api/schedule/readiness?month=${S.month}&date=${S.date}`);
  rebuildSchedByClass(r);
}
// Hitungan jadwal murid untuk satu kelas pada mode tertentu.
function schedCountOf(studentId, cls, mode) {
  const info = ((S._schedCount || {})[cls] || {})[studentId];
  if (!info) return { count: 0, freq: 1, paid: null };
  return { count: mode === 'daily' ? info.week : info.tpl, freq: info.freq, paid: info.paid };
}
// Murid yang boleh dipilih untuk satu kelas: aktif, terdaftar di kelas itu,
// dan jadwal kelas itu belum mencapai frekuensinya. cls null = murid yang
// masih punya minimal satu kelas yang belum penuh (pemilih mode multi-kelas).
// keepId selalu disertakan (form Ubah: murid yang sedang dijadwalkan).
function schedulableStudents(cls, keepId, mode) {
  return S.students.filter(s => {
    if (!s.active) return false;
    if (cls) return openEnrollments(s).some(e => {
      if (e.class !== cls) return false;
      const { count, freq } = schedCountOf(s.id, e.class, mode);
      return count < freq || s.id === keepId;
    });
    return openEnrollments(s).some(e => {
      const { count, freq } = schedCountOf(s.id, e.class, mode);
      return count < freq;
    });
  });
}
// Pencarian nama di form buat-jadwal yang tidak ketemu di kelas terpilih:
// cari murid aktif yang namanya cocok dan masih punya kelas belum penuh di
// kelas lain. Mengembalikan {student, class} atau null.
function searchMissStudent(q, currentCls, mode) {
  const hit = schedulableStudents(null, null, mode).find(s =>
    studentOptLabel(s).toLowerCase().includes(q) &&
    openEnrollments(s).some(e => e.class !== currentCls && schedCountOf(s.id, e.class, mode).count < schedCountOf(s.id, e.class, mode).freq));
  if (!hit) return null;
  const enr = openEnrollments(hit).find(e => e.class !== currentCls && schedCountOf(hit.id, e.class, mode).count < schedCountOf(hit.id, e.class, mode).freq);
  return { student: hit, class: enr.class };
}
function unscheduledEnrollments(studentId, mode) {
  const st = S.students.find(s => s.id === studentId);
  if (!st) return [];
  return openEnrollments(st).filter(e => {
    const { count, freq } = schedCountOf(st.id, e.class, mode);
    return count < freq;
  });
}
// Isi ulang <select> murid dari schedulableStudents(), lalu terapkan lagi
// pencarian yang sedang diketik di atas daftar baru. Pilihan lama
// dipertahankan bila masih tampil; bila tidak, pilih hasil pertama. Murid
// yang sudah punya sebagian jadwal (mis. 1 dari 2) diberi keterangan kecil.
function refreshScheduleStudentList(selectEl, inputEl, cls, keepId, noteEl, mode) {
  const list = schedulableStudents(cls, keepId, mode);
  selectEl._allOptions = list.map(s => {
    let text = studentOptLabel(s);
    if (cls) {
      const { count, freq, paid } = schedCountOf(s.id, cls, mode);
      if (count > 0 && count < freq) text += ` · sudah ${count} dari ${freq} jadwal`;
      if (paid === false) text += ' · Belum bayar';
    } else if (openEnrollments(s).some(e => schedCountOf(s.id, e.class, mode).paid === false)) {
      text += ' · Belum bayar';
    }
    return { value: s.id, text };
  });
  if (inputEl) applyScheduleStudentSearch(inputEl, selectEl, true);
  else selectEl.innerHTML = selectEl._allOptions.map(o => `<option value="${esc(o.value)}">${esc(o.text)}</option>`).join('');
  if (noteEl) noteEl.textContent = list.length
    ? (cls ? `Menampilkan ${list.length} murid kelas ${cls} yang jadwalnya belum penuh. Nama yang dicari tidak ada? Periksa pilihan Kelas di atas — murid kelas lain tidak tampil di sini, atau ketik namanya di kolom cari dan kelasnya berpindah otomatis.` : '')
    : (cls ? `Semua murid kelas ${cls} sudah punya jadwal. Nama yang dicari tidak ada? Periksa pilihan Kelas di atas, atau ketik namanya di kolom cari.` : 'Semua murid aktif sudah punya jadwal untuk semua kelasnya.');
  return list;
}
// Pencarian di pemilih murid jadwal: menyaring _allOptions (daftar yang sudah
// tersaring per kelas), bukan option yang sedang tampil. silent = isi ulang
// dari ganti kelas: pilihan diperbarui tanpa menyiarkan change (pemanggil
// yang menyinkronkan guru/catatan sendiri).
function applyScheduleStudentSearch(inputEl, selectEl, silent) {
  const all = selectEl._allOptions || [...selectEl.options].map(o => ({ value: o.value, text: o.textContent }));
  const q = (inputEl.value || '').trim().toLowerCase();
  const filtered = all.filter(o => !q || o.text.toLowerCase().includes(q));
  // Nama tidak ketemu di kelas yang sedang dipilih tapi ada di kelas lain:
  // form buat-jadwal memasang _onSearchMiss untuk memindahkan pilihan Kelas
  // otomatis ke kelas murid itu (kasus murid Drum saat form terbuka di Piano).
  if (!filtered.length && q && !silent && selectEl._onSearchMiss && selectEl._onSearchMiss(q)) return;
  selectEl.innerHTML = filtered.map(o => `<option value="${esc(o.value)}">${esc(o.text)}</option>`).join('');
  if (!filtered.length) return;
  const lastValid = selectEl._lastValid;
  const target = (lastValid && filtered.some(o => o.value === lastValid)) ? lastValid : filtered[0].value;
  selectEl.value = target;
  selectEl._lastValid = target;
  if (!silent && target !== lastValid) selectEl.dispatchEvent(new Event('change', { bubbles: true }));
}
function bindScheduleStudentSearch(inputEl, selectEl, onStudentChange, onSearchMiss) {
  if (!inputEl || !selectEl) return;
  selectEl._lastValid = selectEl.value;
  selectEl._onSearchMiss = onSearchMiss || null;
  selectEl.addEventListener('change', () => {
    selectEl._lastValid = selectEl.value;
    if (onStudentChange) onStudentChange();
  });
  inputEl.addEventListener('input', () => applyScheduleStudentSearch(inputEl, selectEl, false));
}
// Guru otomatis dari pendaftaran murid untuk kelas yang dipilih
// (dipakai form jadwal yang kelasnya dipilih dulu, bukan dari murid).
const syncTeacherFor = (studentSel, classSel, teacherSel) => {
  const enr = enrollmentOf(studentSel.value, classSel.value);
  const t = enr && S.teachers.find(x => x.id === enr.teacherId);
  teacherSel.innerHTML = t ? `<option value="${t.id}">${esc(t.name)} (${t.nig})</option>` : '<option value="">(tidak ada guru)</option>';
};
// Pencarian nama murid di pemilih <select>: kolom ketik di atas select
// menyaring option berdasarkan nama atau NIM (case-insensitive, cocok
// sebagian — pola yang sama seperti pencarian penerima manual di Broadcast
// #bcQ). Penyaringan ketat: hanya hasil yang cocok yang tampil. Bila
// pilihan lama tersaring habis, pilihan berpindah ke hasil pertama yang
// cocok dan perubahan itu disiarkan (change) supaya pemilih turunan
// (kelas/guru) ikut sinkron dengan murid yang tampil. Pilihan terakhir
// yang sah diingat, supaya daftar yang sempat kosong (tidak ada yang
// cocok) kembali ke pilihan semula saat kolom dikosongkan.
function bindStudentSearch(inputEl, selectEl) {
  if (!inputEl || !selectEl) return;
  const originals = [...selectEl.options].map(o => ({ value: o.value, text: o.textContent }));
  if (!originals.length) return;
  let lastValid = selectEl.value;
  selectEl.addEventListener('change', () => { lastValid = selectEl.value; });
  inputEl.addEventListener('input', () => {
    const q = (inputEl.value || '').trim().toLowerCase();
    const filtered = originals.filter(o => !q || o.text.toLowerCase().includes(q));
    selectEl.innerHTML = filtered.map(o => `<option value="${esc(o.value)}">${esc(o.text)}</option>`).join('');
    if (!filtered.length) return; // tidak ada yang cocok — pilihan terakhir diingat
    const target = filtered.some(o => o.value === lastValid) ? lastValid : filtered[0].value;
    selectEl.value = target;
    if (target !== lastValid) {
      lastValid = target;
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
}
async function renderJadwal() {
  const m = $('#main');
  m.innerHTML = `<h2>Jadwal</h2>
    <div class="tabs" id="jadwalTabs">
      <button data-tab="harian" class="${S.jadwalTab === 'harian' ? 'active' : ''}">Jadwal Harian</button>
      <button data-tab="template" class="${S.jadwalTab === 'template' ? 'active' : ''}">Template Mingguan</button>
      <button data-tab="tanggal" class="${S.jadwalTab === 'tanggal' ? 'active' : ''}">Tanggal Merah</button>
      <button data-tab="ruangan" class="${S.jadwalTab === 'ruangan' ? 'active' : ''}">Ketersediaan Ruangan</button>
    </div>
    <div id="jadwalBody"><div class="skel">Memuat jadwal…</div></div>`;
  document.querySelectorAll('#jadwalTabs button').forEach(b => b.onclick = () => { S.jadwalTab = b.dataset.tab; renderJadwal(); });
  if (S.jadwalTab === 'template') await renderJadwalTemplate();
  else if (S.jadwalTab === 'tanggal') await renderJadwalTanggal();
  else if (S.jadwalTab === 'ruangan') await renderJadwalRuangan();
  else await renderJadwalHarian();
}

// ---------- Jadwal Harian ----------
async function renderJadwalHarian() {
  const body = $('#jadwalBody');
  body.innerHTML = `
    <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Jadwal Harian</h3><button class="btn" id="addSlotBtn">+ Buat Jadwal Harian</button></div>
      <div class="row">
        <div><label style="margin-top:0">Tanggal</label><input type="date" id="schDate" value="${S.date}"></div>
        <div><label style="margin-top:0">Cari NIM / nama / no HP</label><input id="schQ" placeholder="mis. Alya, SMC-0001, 0812…"></div>
      </div>
      <div id="schList"><div class="skel">Memuat jadwal…</div></div>
    </div>`;
  let JD = null, ready = null;
  const readyById = {};
  // ---- Daftar jadwal harian ----
  const slotMap = {};
  const loadSch = () => {
    const j = JD;
    if (!j || !j.ok) return;
    const q = $('#schQ').value;
    const slots = j.slots.filter(s => matchPerson(q, s.studentName, s.studentNim, s.studentPhone, s.studentNickname));
    slots.forEach(s => { slotMap[s.key] = s; });
    let html = '';
    html += holBanner(j.holiday);
    html += slots.length ? `<table class="rtable" style="margin-top:10px">
      <tr><th>Jam</th><th>Murid</th><th>Kelas</th><th>Guru</th><th>Ruangan</th><th>Absensi</th><th></th></tr>
      ${slots.map(s => {
        const a = j.attendance.find(x => x.slotKey === s.key);
        return `<tr><td data-label="Jam">${fmtTime(s.time)}</td><td data-label="Murid">${esc(s.studentName)}<br><span class="muted">${s.studentNim}</span>${s.liburSmc ? '<br><span class="badge red">Libur SMC</span>' : ''}${s.movedFromLibur ? '<br><span class="badge">pindahan dari libur SMC</span>' : ''}${s.replacementFor && s.reason !== 'libur' ? '<br><span class="badge">pengganti</span>' : ''}</td><td data-label="Kelas">${s.class}</td><td data-label="Guru">${esc(s.teacherName)}</td><td data-label="Ruangan">${s.room}</td><td data-label="Absensi">${a ? `<span class="badge">${a.status}</span>` : '<span class="muted">Belum diabsen</span>'}</td><td data-label="" style="white-space:nowrap"><button class="btn ghost small" data-move="${s.key}">Pindah</button> <button class="btn ghost small" data-edit="${s.key}">Ubah</button> <button class="btn danger small" data-del="${s.key}">Hapus</button></td></tr>`;
      }).join('')}</table>` : `<p class="muted" style="margin-top:10px">${q ? `Tidak ada jadwal yang cocok dengan “${esc(q)}” pada tanggal ini.` : 'Tidak ada jadwal pada tanggal ini.'}</p>`;
    if (q && slots.length) html += `<p class="muted" style="margin-top:6px">${slots.length} jadwal cocok.</p>`;
    $('#schList').innerHTML = html;
    document.querySelectorAll('[data-move]').forEach(b => b.onclick = () => openMoveForm(slotMap[b.dataset.move]));
    document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openEditForm(slotMap[b.dataset.edit]));
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => deleteSlot(slotMap[b.dataset.del]));
  };
  // ---- Pindah Jadwal (popup) ----
  const openMoveForm = (slot) => {
    const asalLibur = !!slot.liburSmc;
    openModal(`<h3>Pindah Jadwal — ${esc(slot.studentName)} · ${slot.class}</h3>
      ${asalLibur
        ? '<p class="muted">Jadwal asal jatuh pada <b>libur SMC</b>: pertemuan asal dicatat <b>Libur</b> dan kepakai/hangus kuota bulan asal (bulan asal tetap berkurang satu les, tanpa pertemuan pengganti wajib). Jadwal pindahan boleh ke bulan berikutnya dan ikut kuota bulan tanggal pindahannya — mis. pindah ke Januari, Januari tetap 4 les termasuk pindahan ini, bukan 5.</p>'
        : '<p class="muted">Pertemuan asal dicatat Izin/Sakit (sesuai alasan) tanpa mengurangi sisa pertemuan; jadwal pengganti langsung dibuat dan tidak menghabiskan kuota.</p>'}
      <div class="row">
        <div><label>Tanggal baru</label><input type="date" id="mvDate" value="${S.date}"></div>
        <div><label>Jam baru</label>${timeInput('id="mvTime"', slot.time)}</div>
        <div><label>Ruangan baru</label><select id="mvRoom">${roomOptions(slot.room)}</select></div>
        <div><label>Alasan</label><select id="mvReason">${asalLibur
          ? '<option value="libur" selected>Libur SMC</option>'
          : '<option value="izin">Izin</option><option value="sakit">Sakit</option><option value="guru">Guru berhalangan</option>'}</select></div>
      </div>
      <div id="mvAvail" style="margin-top:10px"><p class="muted">Memuat ketersediaan ruangan…</p></div>
      <div style="margin-top:12px" class="row"><button class="btn" id="mvSave">Simpan Pindahan</button><button class="btn ghost" id="mvCancel">Batal</button></div>
      <div id="mvErr"></div>`, { wide: true });
    const loadAvail = async () => {
      if (!$('#mvAvail')) return;
      const date = $('#mvDate').value;
      if (!date) return;
      const j = await api(`/api/rooms/availability?date=${date}`);
      const box = $('#mvAvail');
      if (!box) return;
      if (!j.ok) { box.innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
      box.innerHTML = `<h4>Ketersediaan ruangan ${date} (${fmtTime('08:00')}–${fmtTime('21:00')})</h4>` + j.rooms.map(r => `<div class="kv" style="display:block">
        <b>${esc(r.room)}</b><br>
        <span class="muted">Terisi: ${r.occupied.length ? r.occupied.map(o => `${fmtTime(o.start)}–${fmtTime(o.end)} · ${esc(o.studentName)} (${o.class})`).join('; ') : '—'}</span><br>
        <span>Jam kosong: ${r.free.length ? r.free.map(f => `${fmtTime(f.start)}–${fmtTime(f.end)}`).join(', ') : '—'}</span>
      </div>`).join('');
    };
    $('#mvDate').onchange = loadAvail;
    $('#mvCancel').onclick = () => closeModal();
    $('#mvSave').onclick = async () => {
      const payload = { slotKey: slot.key, newDate: $('#mvDate').value, newTime: $('#mvTime').value, newRoom: $('#mvRoom').value, reason: $('#mvReason').value };
      const j = await api('/api/slots/move', 'POST', payload);
      if (!j.ok) { const el = $('#mvErr'); if (el) errBox(el, j.error); return; }
      closeModal();
      loadAll();
    };
    loadAvail();
  };
  // ---- Ubah Jadwal Harian (popup) ----
  const openEditForm = (slot) => {
    openModal(`<h3>Ubah Jadwal — ${esc(slot.studentName)} · ${slot.class}</h3>
      <p class="muted">${slot.date} · Guru: ${esc(slot.teacherName)}${slot.templateId ? ' · (berasal dari template mingguan — ubahan ini hanya berlaku untuk tanggal ini, template mingguan tidak berubah)' : ''}</p>
      <div class="row">
        <div><label>Jam</label>${timeInput('id="edTime"', slot.time)}</div>
        <div><label>Sesi (45 menit)</label><select id="edSessions">${[1, 2, 3, 4].map(n => `<option value="${n}" ${slot.sessions === n ? 'selected' : ''}>${n} sesi</option>`).join('')}</select></div>
        <div><label>Jam selesai</label><input id="edEnd" readonly value=""></div>
        <div><label>Ruangan</label><select id="edRoom">${roomOptions(slot.room)}</select></div>
      </div>
      <div style="margin-top:12px" class="row"><button class="btn" id="edSave">Simpan Ubahan</button><button class="btn ghost" id="edCancel">Batal</button></div>
      <div id="edErr"></div>`, { wide: true });
    const syncEnd = () => { const el = $('#edEnd'); if (el) el.value = fmtTime(endTimeOf($('#edTime').value, $('#edSessions').value)); };
    $('#edTime').onchange = syncEnd;
    $('#edSessions').onchange = syncEnd;
    syncEnd();
    $('#edCancel').onclick = () => closeModal();
    $('#edSave').onclick = async () => {
      const payload = { time: $('#edTime').value, sessions: Number($('#edSessions').value), room: $('#edRoom').value };
      const j = await api(`/api/slots/${encodeURIComponent(slot.key)}`, 'PUT', payload);
      if (!j.ok) { const el = $('#edErr'); if (el) errBox(el, j.error); return; }
      closeModal();
      loadAll();
    };
  };
  // ---- Hapus Jadwal Harian ----
  const deleteSlot = async (slot) => {
    if (!confirm(`Hapus jadwal ${slot.studentName} · ${slot.class} pukul ${fmtTime(slot.time)} tanggal ${slot.date}?${slot.templateId ? ' Jadwal template di tanggal ini tidak akan muncul lagi (bisa dibentuk ulang lewat "Terapkan Template" di tab Template Mingguan).' : ''}`)) return;
    const j = await api(`/api/slots/${encodeURIComponent(slot.key)}`, 'DELETE');
    if (!j.ok) { alert(j.error); return; }
    loadAll();
  };
  // ---- Buat Jadwal Harian (popup, satu kelas / semua kelas) ----
  const openCreateSlotForm = async () => {
    if (!ready || !ready.ok) {
      ready = await api(`/api/schedule/readiness?month=${S.date.slice(0, 7)}&date=${S.date}`);
      if (ready && ready.ok) ready.students.forEach(r => { readyById[r.studentId] = r; });
    }
    rebuildSchedByClass(ready);
    openModal(`<h3>Buat Jadwal Harian</h3>
      <p class="muted">Jadwal satu kali (bukan template mingguan). Pilih kelas dulu — daftar murid hanya menampilkan murid yang jadwal minggu itu belum penuh untuk kelas itu (murid seminggu 2 kali tetap tampil sampai punya 2 jadwal dalam seminggu). Guru terisi otomatis dari pendaftaran murid itu.</p>
      <div id="readyBox" style="margin-top:10px"></div>
      <div class="row">
        <div><label>Tanggal</label><input type="date" id="manDate" value="${S.date}"></div>
        <div id="manClassWrap"><label>Kelas</label><select id="manClass">${CLASSES.map(c => `<option ${c === 'Piano' ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div><label>Murid</label><input id="manStudentQ" placeholder="Cari nama / NIM murid…"><select id="manStudent" style="margin-top:6px"></select><div id="manPayNote" style="margin-top:4px"></div><div id="manStudentNote" class="muted" style="margin-top:4px"></div></div>
      </div>
      <div style="margin-top:12px"><label class="muted" style="margin:0"><input type="checkbox" id="manMultiCheck" style="width:auto"> Buat jadwal untuk semua kelas sekaligus</label></div>
      <div id="manSingle">
        <div class="row">
          <div><label>Guru</label><select id="manTeacher" disabled></select></div>
          <div><label>Jam</label>${timeInput('id="manTime"', '15:00')}</div>
          <div><label>Sesi (45 menit)</label><select id="manSessions"><option value="1">1 sesi</option><option value="2">2 sesi</option><option value="3">3 sesi</option><option value="4">4 sesi</option></select></div>
          <div><label>Jam selesai</label><input id="manEnd" readonly value=""></div>
          <div><label>Ruangan</label><select id="manRoom">${roomOptions()}</select></div>
        </div>
      </div>
      <div id="manMulti" style="display:none">
        <p class="muted" style="margin-top:10px">Satu baris per kelas murid itu — semuanya tersimpan sekaligus. Bila satu baris bentrok, tidak ada yang tersimpan.</p>
        <div id="manMultiRows"></div>
      </div>
      <div style="margin-top:12px" class="row"><button class="btn" id="manSave">Simpan Jadwal Harian</button><button class="btn ghost" id="manCancel">Batal</button></div>
      <div id="manErr"></div>`, { wide: true });
    const manStudent = $('#manStudent'), manClass = $('#manClass'), manTeacher = $('#manTeacher');
    // Pemilih murid tersaring per kelas (lihat helper di atas): hanya murid
    // aktif yang terdaftar di kelas itu dan belum punya jadwal untuk kelas itu.
    bindScheduleStudentSearch($('#manStudentQ'), manStudent,
      () => { syncTeacherFor(manStudent, manClass, manTeacher); syncPayNote(); if ($('#manMultiCheck').checked) renderManMulti(); },
      q => {
        if ($('#manMultiCheck').checked) return false;
        const hit = searchMissStudent(q, manClass.value, 'daily');
        if (!hit) return false;
        manClass.value = hit.class;
        refreshManStudents();
        manStudent.value = hit.student.id;
        manStudent._lastValid = hit.student.id;
        syncTeacherFor(manStudent, manClass, manTeacher);
        syncPayNote();
        return true;
      });
    const refreshManStudents = () => {
      refreshScheduleStudentList(manStudent, $('#manStudentQ'), $('#manMultiCheck').checked ? null : manClass.value, null, $('#manStudentNote'), 'daily');
      syncTeacherFor(manStudent, manClass, manTeacher);
      syncPayNote();
    };
    manClass.onchange = refreshManStudents;
    // ---- Kesiapan murid (belum punya jadwal + lencana bayar) ----
    const syncPayNote = () => {
      const r = readyById[manStudent.value];
      const month = S.date.slice(0, 7);
      const el = $('#manPayNote');
      if (!el) return;
      el.innerHTML = !r || r.paid === null ? '' : (r.paid ? `<span class="badge">Sudah Bayar ${month}</span>` : `<span class="badge amber">Belum Bayar ${month}</span>`);
    };
    const renderReadyBox = () => {
      const box = $('#readyBox');
      if (!box) return;
      if (!ready || !ready.ok) { box.innerHTML = ''; return; }
      const nos = ready.students.filter(r => (r.classes || []).some(c => (c.templateCount || 0) < (Number(c.freq) === 2 ? 2 : 1)));
      box.innerHTML = nos.length
        ? `<p class="muted">Murid yang template mingguannya belum lengkap (${nos.length}):</p>` + nos.map(r => `<span class="chip">${esc(r.name)} (${r.nim}) ${r.paid === true ? '<span class="badge">Sudah Bayar</span>' : r.paid === false ? '<span class="badge amber">Belum Bayar</span>' : ''}</span>`).join('')
        : `<p class="muted">Semua murid aktif template mingguannya sudah lengkap.</p>`;
    };
    renderReadyBox();
    const renderManMulti = () => {
      const st = S.students.find(s => s.id === manStudent.value);
      const box = $('#manMultiRows');
      if (!st) { box.innerHTML = ''; return; }
      // Hanya kelas yang jadwal minggu itu belum penuh — kelas yang sudah
      // penuh tidak dibuatkan baris.
      const enrs = unscheduledEnrollments(st.id, 'daily');
      if (!enrs.length) { box.innerHTML = '<p class="muted">Murid ini jadwal minggu itu sudah penuh untuk semua kelasnya.</p>'; return; }
      box.innerHTML = enrs.map(e => {
        const t = S.teachers.find(x => x.id === e.teacherId);
        const { count, freq } = schedCountOf(st.id, e.class, 'daily');
        return `<div class="card" style="background:#f8fafc;margin-top:8px;padding:12px">
          <b>${e.class}</b> <span class="muted">· ${TYPES[e.type]} · Guru: ${esc(t ? t.name : '(tidak ada)')} (${t ? t.nig : ''})${count > 0 ? ` · sudah ${count} dari ${freq} jadwal minggu ini` : ''}</span>
          <div class="row">
            <div><label>Jam</label>${timeInput(`data-mtime="${e.class}"`, '15:00')}</div>
            <div><label>Sesi (45 menit)</label><select data-msessions="${e.class}"><option value="1">1 sesi</option><option value="2">2 sesi</option><option value="3">3 sesi</option><option value="4">4 sesi</option></select></div>
            <div><label>Jam selesai</label><input data-mend="${e.class}" readonly value="${fmtTime(endTimeOf('15:00', 1))}"></div>
            <div><label>Ruangan</label><select data-mroom="${e.class}">${roomOptions()}</select></div>
          </div>
        </div>`;
      }).join('');
      initTimePickers(box);
      box.querySelectorAll('[data-mtime]').forEach(inp => {
        const sync = () => { const end = box.querySelector(`[data-mend="${inp.dataset.mtime}"]`); const ses = box.querySelector(`[data-msessions="${inp.dataset.mtime}"]`); if (end && ses) end.value = fmtTime(endTimeOf(inp.value, ses.value)); };
        inp.onchange = sync;
        const ses = box.querySelector(`[data-msessions="${inp.dataset.mtime}"]`);
        if (ses) ses.onchange = sync;
      });
    };
    refreshManStudents();
    // Ganti tanggal = ganti minggu acuan hitungan jadwal: muat ulang kesiapan.
    $('#manDate').onchange = async () => {
      const d = $('#manDate').value;
      if (!d) return;
      ready = await api(`/api/schedule/readiness?month=${d.slice(0, 7)}&date=${d}`);
      if (ready && ready.ok) { ready.students.forEach(r => { readyById[r.studentId] = r; }); rebuildSchedByClass(ready); }
      renderReadyBox();
      refreshManStudents();
      if ($('#manMultiCheck').checked) renderManMulti();
    };
    const syncManEnd = () => { $('#manEnd').value = fmtTime(endTimeOf($('#manTime').value, $('#manSessions').value)); };
    $('#manTime').onchange = syncManEnd;
    $('#manSessions').onchange = syncManEnd;
    syncManEnd();
    syncPayNote();
    $('#manMultiCheck').onchange = e => {
      const on = e.target.checked;
      $('#manSingle').style.display = on ? 'none' : '';
      $('#manMulti').style.display = on ? '' : 'none';
      $('#manClassWrap').style.display = on ? 'none' : '';
      refreshManStudents();
      if (on) renderManMulti();
    };
    $('#manCancel').onclick = () => closeModal();
    $('#manSave').onclick = async () => {
      if ($('#manMultiCheck').checked) {
        const st = S.students.find(s => s.id === manStudent.value);
        if (!st) { const el = $('#manErr'); if (el) errBox(el, 'Pilih murid dulu.'); return; }
        const rows = [...document.querySelectorAll('#manMultiRows [data-mtime]')].map(inp => ({
          class: inp.dataset.mtime,
          time: inp.value,
          sessions: Number(document.querySelector(`[data-msessions="${inp.dataset.mtime}"]`).value),
          room: document.querySelector(`[data-mroom="${inp.dataset.mtime}"]`).value,
        }));
        if (!rows.length) { const el = $('#manErr'); if (el) errBox(el, 'Murid ini sudah punya jadwal untuk semua kelasnya.'); return; }
        const j = await api('/api/slots/batch', 'POST', { date: $('#manDate').value, studentId: st.id, rows });
        if (!j.ok) { const el = $('#manErr'); if (el) errBox(el, j.error); return; }
        closeModal();
        loadAll();
        return;
      }
      if (!manStudent.value) { const el = $('#manErr'); if (el) errBox(el, 'Tidak ada murid yang belum punya jadwal untuk kelas ini.'); return; }
      const enr = enrollmentOf(manStudent.value, manClass.value);
      const j = await api('/api/slots', 'POST', { date: $('#manDate').value, studentId: manStudent.value, class: manClass.value, teacherId: enr ? enr.teacherId : null, time: $('#manTime').value, sessions: Number($('#manSessions').value), room: $('#manRoom').value });
      if (!j.ok) { const el = $('#manErr'); if (el) errBox(el, j.error); return; }
      closeModal();
      loadAll();
    };
  };
  const loadAll = async () => {
    [JD, ready] = await Promise.all([api(`/api/jadwal-data?date=${S.date}`), api(`/api/schedule/readiness?month=${S.date.slice(0, 7)}&date=${S.date}`)]);
    if (ready && ready.ok) ready.students.forEach(r => { readyById[r.studentId] = r; });
    rebuildSchedByClass(ready);
    if (JD.ok) loadSch();
  };
  $('#schDate').onchange = e => { S.date = e.target.value; loadAll(); };
  $('#schQ').oninput = loadSch;
  $('#addSlotBtn').onclick = () => openCreateSlotForm();
  await loadAll();
}

// ---------- Template Mingguan ----------
async function renderJadwalTemplate() {
  const body = $('#jadwalBody');
  body.innerHTML = `
    <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Template Mingguan</h3><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="applyTplBtn">Terapkan Template</button><button class="btn" id="addTplBtn">+ Tambah Template</button></span></div>
      <div class="row"><div><label style="margin-top:0">Cari NIM / nama / no HP</label><input id="tplQ" placeholder="mis. Alya, SMC-0001, 0812…"></div></div>
      <div id="tplList"><div class="skel">Memuat template…</div></div>
    </div>`;
  let JD = null;
  const tplMap = {};
  const loadTpl = () => {
    const j = JD;
    if (!j || !j.ok) return;
    const q = $('#tplQ').value;
    const list = j.templates.filter(t => matchPerson(q, t.studentName, t.studentNim, t.studentPhone, t.studentNickname));
    list.forEach(t => { tplMap[t.id] = t; });
    if (!list.length) { $('#tplList').innerHTML = `<p class="muted">${q ? `Tidak ada template yang cocok dengan “${esc(q)}”.` : 'Belum ada template.'}</p>`; return; }
    const groups = {};
    list.forEach(t => { (groups[t.day] = groups[t.day] || []).push(t); });
    $('#tplList').innerHTML = Object.keys(groups).sort((a, b) => a - b).map(d => `<h4 style="margin-top:12px">${DAYS[d]}</h4><table class="rtable">
      <tr><th>Jam</th><th>Murid</th><th>Kelas</th><th>Guru</th><th>Ruangan</th><th></th></tr>
      ${groups[d].map(t => `<tr><td data-label="Jam">${fmtTime(t.time)}</td><td data-label="Murid">${esc(t.studentName)}<br><span class="muted">${t.studentNim}</span></td><td data-label="Kelas">${t.class}</td><td data-label="Guru">${esc(t.teacherName)}</td><td data-label="Ruangan">${t.room}</td><td data-label="" style="white-space:nowrap"><button class="btn ghost small" data-tpledit="${t.id}">Ubah</button> <button class="btn danger small" data-tpl="${t.id}">Hapus</button></td></tr>`).join('')}</table>`).join('');
    document.querySelectorAll('[data-tpledit]').forEach(b => b.onclick = () => openTplEditForm(tplMap[b.dataset.tpledit]));
    document.querySelectorAll('[data-tpl]').forEach(b => b.onclick = async () => {
      const t = tplMap[b.dataset.tpl];
      if (!confirm(`Hapus template ${t.studentName} · ${t.class} (${DAYS[t.day]} pukul ${fmtTime(t.time)})? Jadwal harian dari template ini tidak akan terbentuk lagi.`)) return;
      await api(`/api/templates/${b.dataset.tpl}`, 'DELETE');
      reloadTpl();
    });
  };
  const reloadTpl = async () => {
    const [jd, r] = await Promise.all([api(`/api/jadwal-data?date=${S.date}`), api(`/api/schedule/readiness?month=${S.month}&date=${S.date}`)]);
    rebuildSchedByClass(r);
    JD = jd;
    if (JD.ok) loadTpl();
  };
  $('#tplQ').oninput = loadTpl;
  // ---- Ubah Template (popup) ----
  const openTplEditForm = async (t) => {
    await ensureSchedMap();
    openModal(`<h3>Ubah Template — ${esc(t.studentName)} · ${t.class}</h3>
      <p class="muted">Daftar murid hanya menampilkan murid yang template mingguannya belum penuh untuk kelas yang dipilih (murid seminggu 2 kali tampil sampai punya 2 template) — kecuali murid yang sedang dijadwalkan di template ini, yang tetap tampil dan terpilih.</p>
      <div class="row">
        <div><label>Hari</label><select id="edDay">${DAYS.map((d, i) => `<option value="${i}" ${t.day === i ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
        <div><label>Murid</label><input id="edStudentQ" placeholder="Cari nama / NIM murid…"><select id="edStudent" style="margin-top:6px"></select><div id="edStudentNote" class="muted" style="margin-top:4px"></div></div>
        <div><label>Kelas</label><select id="edClass"></select></div>
        <div><label>Guru</label><select id="edTeacher" disabled></select></div>
        <div><label>Jam</label>${timeInput('id="edTime"', t.time)}</div>
        <div><label>Sesi (45 menit)</label><select id="edSessions">${[1, 2, 3, 4].map(n => `<option value="${n}" ${t.sessions === n ? 'selected' : ''}>${n} sesi</option>`).join('')}</select></div>
        <div><label>Jam selesai</label><input id="edEnd" readonly value=""></div>
        <div><label>Ruangan</label><select id="edRoom">${roomOptions(t.room)}</select></div>
      </div>
      <div style="margin-top:12px" class="row"><button class="btn" id="edSave">Simpan Ubahan</button><button class="btn ghost" id="edCancel">Batal</button></div>
      <div id="edErr"></div>`, { wide: true });
    const edStudent = $('#edStudent'), edClass = $('#edClass'), edTeacher = $('#edTeacher');
    const syncEdTeacher = () => syncTeacherFor(edStudent, edClass, edTeacher);
    const rebuildEdClass = () => {
      const st = S.students.find(s => s.id === edStudent.value);
      const prev = edClass.value;
      edClass.innerHTML = st ? openEnrollments(st).map(e => `<option value="${e.class}">${e.class} · ${TYPES[e.type]}</option>`).join('') : '';
      if ([...edClass.options].some(o => o.value === prev)) edClass.value = prev;
      syncEdTeacher();
    };
    const refreshEdStudents = () => {
      refreshScheduleStudentList(edStudent, $('#edStudentQ'), edClass.value, t.studentId, $('#edStudentNote'), 'template');
      syncEdTeacher();
    };
    bindScheduleStudentSearch($('#edStudentQ'), edStudent, () => { rebuildEdClass(); refreshEdStudents(); });
    // Isi awal: kelas template ini, dan murid template ini tetap tampil/terpilih.
    const st0 = S.students.find(s => s.id === t.studentId);
    edClass.innerHTML = st0 ? openEnrollments(st0).map(e => `<option value="${e.class}" ${e.class === t.class ? 'selected' : ''}>${e.class} · ${TYPES[e.type]}</option>`).join('') : '';
    refreshScheduleStudentList(edStudent, $('#edStudentQ'), t.class, t.studentId, $('#edStudentNote'), 'template');
    edStudent.value = t.studentId;
    edStudent._lastValid = t.studentId;
    syncEdTeacher();
    edClass.onchange = () => { syncEdTeacher(); refreshEdStudents(); };
    const syncEnd = () => { const el = $('#edEnd'); if (el) el.value = fmtTime(endTimeOf($('#edTime').value, $('#edSessions').value)); };
    $('#edTime').onchange = syncEnd;
    $('#edSessions').onchange = syncEnd;
    syncEnd();
    $('#edCancel').onclick = () => closeModal();
    $('#edSave').onclick = async () => {
      const enr = enrollmentOf(edStudent.value, edClass.value);
      const payload = { day: Number($('#edDay').value), studentId: edStudent.value, class: edClass.value, teacherId: enr ? enr.teacherId : null, time: $('#edTime').value, sessions: Number($('#edSessions').value), room: $('#edRoom').value };
      const j = await api(`/api/templates/${t.id}`, 'PUT', payload);
      if (!j.ok) { const el = $('#edErr'); if (el) errBox(el, j.error); return; }
      closeModal();
      reloadTpl();
    };
  };
  // ---- Tambah Template (popup, satu kelas / semua kelas) ----
  const openTplCreateForm = async () => {
    await ensureSchedMap();
    openModal(`<h3>Tambah Template</h3>
      <p class="muted">Pilih kelas dulu — daftar murid hanya menampilkan murid yang template mingguannya belum penuh untuk kelas itu (murid seminggu 2 kali tetap tampil sampai punya 2 template, mis. Senin + Rabu). Guru terisi otomatis dari pendaftaran murid itu.</p>
      <div style="margin-top:12px"><label class="muted" style="margin:0"><input type="checkbox" id="tplMultiCheck" style="width:auto"> Buat template untuk semua kelas sekaligus</label></div>
      <div id="tplSingle">
        <div class="row">
          <div data-tpl-single-only><label>Hari</label><select id="tplDay">${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></div>
          <div data-tpl-single-only><label>Kelas</label><select id="tplClass">${CLASSES.map(c => `<option ${c === 'Piano' ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div><label>Murid</label><input id="tplStudentQ" placeholder="Cari nama / NIM murid…"><select id="tplStudent" style="margin-top:6px"></select><div id="tplStudentNote" class="muted" style="margin-top:4px"></div></div>
          <div data-tpl-single-only><label>Guru</label><select id="tplTeacher" disabled></select></div>
          <div data-tpl-single-only><label>Jam</label>${timeInput('id="tplTime"', '15:00')}</div>
          <div data-tpl-single-only><label>Sesi (45 menit)</label><select id="tplSessions"><option value="1">1 sesi</option><option value="2">2 sesi</option><option value="3">3 sesi</option><option value="4">4 sesi</option></select></div>
          <div data-tpl-single-only><label>Jam selesai</label><input id="tplEnd" readonly value=""></div>
          <div data-tpl-single-only><label>Ruangan</label><select id="tplRoom">${roomOptions()}</select></div>
        </div>
      </div>
      <div id="tplMulti" style="display:none">
        <p class="muted" style="margin-top:10px">Satu baris per jadwal yang belum terisi — murid seminggu 2 kali mendapat 2 baris untuk kelas itu, dan yang sudah punya sebagian template hanya ditawari sisanya. Semuanya tersimpan sekaligus; bila satu baris bentrok, tidak ada yang tersimpan.</p>
        <div id="tplMultiRows"></div>
      </div>
      <div style="margin-top:12px" class="row"><button class="btn" id="tplSave">Simpan Template</button><button class="btn ghost" id="tplCancel">Batal</button></div>
      <div id="tplErr"></div>`, { wide: true });
    const tplStudent = $('#tplStudent'), tplClass = $('#tplClass'), tplTeacher = $('#tplTeacher');
    const refreshTplStudents = () => {
      refreshScheduleStudentList(tplStudent, $('#tplStudentQ'), $('#tplMultiCheck').checked ? null : tplClass.value, null, $('#tplStudentNote'), 'template');
      syncTeacherFor(tplStudent, tplClass, tplTeacher);
    };
    bindScheduleStudentSearch($('#tplStudentQ'), tplStudent,
      () => { syncTeacherFor(tplStudent, tplClass, tplTeacher); if ($('#tplMultiCheck').checked) renderTplMulti(); },
      q => {
        if ($('#tplMultiCheck').checked) return false;
        const hit = searchMissStudent(q, tplClass.value, 'template');
        if (!hit) return false;
        tplClass.value = hit.class;
        refreshTplStudents();
        tplStudent.value = hit.student.id;
        tplStudent._lastValid = hit.student.id;
        syncTeacherFor(tplStudent, tplClass, tplTeacher);
        return true;
      });
    tplClass.onchange = refreshTplStudents;
    const renderTplMulti = () => {
      const st = S.students.find(s => s.id === tplStudent.value);
      const box = $('#tplMultiRows');
      if (!st) { box.innerHTML = ''; return; }
      // Satu baris per jadwal yang belum terisi, bukan satu baris per kelas:
      // kelas frekuensi 2 tanpa template menghasilkan 2 baris, sedangkan
      // yang sudah punya 1 dari 2 template hanya ditawari sisa 1 baris.
      const rowSpecs = unscheduledEnrollments(st.id, 'template').flatMap(e => {
        const { count, freq } = schedCountOf(st.id, e.class, 'template');
        return Array.from({ length: Math.max(0, freq - count) }, (_, i) => ({
          enrollment: e, count, freq, ordinal: count + i + 1,
        }));
      });
      if (!rowSpecs.length) { box.innerHTML = '<p class="muted">Murid ini template mingguannya sudah penuh untuk semua kelasnya.</p>'; return; }
      box.innerHTML = rowSpecs.map(({ enrollment: e, count, freq, ordinal }, rowIdx) => {
        const t = S.teachers.find(x => x.id === e.teacherId);
        const title = freq > 1 ? `${e.class} — jadwal ke-${ordinal} dari ${freq}` : e.class;
        const existingNote = count > 0 ? ` · sudah ${count} dari ${freq} template, ini sisanya` : '';
        return `<div class="card" data-tpl-row="${rowIdx}" data-tpl-class="${e.class}" style="background:#f8fafc;margin-top:8px;padding:12px">
          <b>${title}</b> <span class="muted">· ${TYPES[e.type]} · Guru: ${esc(t ? t.name : '(tidak ada)')} (${t ? t.nig : ''})${existingNote}</span>
          <div class="row">
            <div><label>Hari</label><select data-tday>${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></div>
            <div><label>Jam</label>${timeInput('data-ttime', '15:00')}</div>
            <div><label>Sesi (45 menit)</label><select data-tsessions><option value="1">1 sesi</option><option value="2">2 sesi</option><option value="3">3 sesi</option><option value="4">4 sesi</option></select></div>
            <div><label>Jam selesai</label><input data-tend readonly value="${fmtTime(endTimeOf('15:00', 1))}"></div>
            <div><label>Ruangan</label><select data-troom>${roomOptions()}</select></div>
          </div>
        </div>`;
      }).join('');
      initTimePickers(box);
      box.querySelectorAll('[data-tpl-row]').forEach(card => {
        const inp = card.querySelector('[data-ttime]');
        const ses = card.querySelector('[data-tsessions]');
        const end = card.querySelector('[data-tend]');
        const sync = () => { if (inp && ses && end) end.value = fmtTime(endTimeOf(inp.value, ses.value)); };
        if (inp) inp.onchange = sync;
        if (ses) ses.onchange = sync;
      });
    };
    refreshTplStudents();
    const syncTplEnd = () => { $('#tplEnd').value = fmtTime(endTimeOf($('#tplTime').value, $('#tplSessions').value)); };
    $('#tplTime').onchange = syncTplEnd;
    $('#tplSessions').onchange = syncTplEnd;
    syncTplEnd();
    $('#tplMultiCheck').onchange = e => {
      const on = e.target.checked;
      // Pemilih Murid tetap tampil di mode sekaligus supaya murid bisa
      // dicari/diganti tanpa melepas centang; field satu-jadwal disembunyikan.
      document.querySelectorAll('#tplSingle [data-tpl-single-only]').forEach(el => { el.style.display = on ? 'none' : ''; });
      $('#tplMulti').style.display = on ? '' : 'none';
      refreshTplStudents();
      if (on) renderTplMulti();
    };
    $('#tplCancel').onclick = () => closeModal();
    $('#tplSave').onclick = async () => {
      if ($('#tplMultiCheck').checked) {
        const st = S.students.find(s => s.id === tplStudent.value);
        if (!st) { const el = $('#tplErr'); if (el) errBox(el, 'Pilih murid dulu.'); return; }
        const rows = [...document.querySelectorAll('#tplMultiRows [data-tpl-row]')].map(card => ({
          day: Number(card.querySelector('[data-tday]').value),
          class: card.dataset.tplClass,
          time: card.querySelector('[data-ttime]').value,
          sessions: Number(card.querySelector('[data-tsessions]').value),
          room: card.querySelector('[data-troom]').value,
        }));
        if (!rows.length) { const el = $('#tplErr'); if (el) errBox(el, 'Murid ini sudah punya jadwal untuk semua kelasnya.'); return; }
        const j = await api('/api/templates/batch', 'POST', { studentId: st.id, rows });
        if (!j.ok) { const el = $('#tplErr'); if (el) errBox(el, j.error); return; }
        closeModal();
        reloadTpl();
        return;
      }
      if (!tplStudent.value) { const el = $('#tplErr'); if (el) errBox(el, 'Tidak ada murid yang belum punya jadwal untuk kelas ini.'); return; }
      const enr = enrollmentOf(tplStudent.value, tplClass.value);
      const j = await api('/api/templates', 'POST', { day: Number($('#tplDay').value), studentId: tplStudent.value, class: tplClass.value, teacherId: enr ? enr.teacherId : null, time: $('#tplTime').value, sessions: Number($('#tplSessions').value), room: $('#tplRoom').value });
      if (!j.ok) { const el = $('#tplErr'); if (el) errBox(el, j.error); return; }
      closeModal();
      reloadTpl();
    };
  };
  // ---- Terapkan Template ke Tanggal (popup) ----
  const openApplyForm = () => {
    openModal(`<h3>Terapkan Template ke Tanggal</h3>
      <p class="muted">Membentuk jadwal harian dari template mingguan untuk satu tanggal tertentu — berguna untuk tanggal yang jauh, atau membentuk ulang jadwal yang pernah dihapus di tanggal itu. Template yang bentrok dengan jadwal yang sudah ada tetap dilewati.</p>
      <div class="row">
        <div><label>Tanggal</label><input type="date" id="applyDate" value="${S.date}"></div>
        <div style="flex:0"><label>&nbsp;</label><button class="btn" id="applyBtn">Terapkan Template</button></div>
      </div>
      <div id="applyMsg"></div>
      <div style="margin-top:12px"><button class="btn ghost" id="applyClose">Tutup</button></div>`);
    $('#applyClose').onclick = () => closeModal();
    $('#applyBtn').onclick = async () => {
      const date = $('#applyDate').value;
      const j = await api('/api/templates/apply', 'POST', { date });
      const msgEl = $('#applyMsg');
      if (!msgEl) return;
      if (!j.ok) return errBox(msgEl, j.error);
      let msg = `Template diterapkan ke ${date}: ${j.applied} jadwal terbentuk.`;
      if (j.skipped.length) msg += ` ${j.skipped.length} dilewati karena bentrok: ` + j.skipped.map(s => `${s.studentName} · ${s.class} ${fmtTime(s.time)}`).join('; ') + '.';
      okBox(msgEl, msg);
      reloadTpl();
    };
  };
  $('#addTplBtn').onclick = () => openTplCreateForm();
  $('#applyTplBtn').onclick = () => openApplyForm();
  await reloadTpl();
}

// ---------- Tanggal Merah ----------
async function renderJadwalTanggal() {
  const body = $('#jadwalBody');
  body.innerHTML = `
    <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Tanggal Merah &amp; Libur SMC</h3><button class="btn" id="holAddBtn">+ Tambah Libur SMC / Tanggal Merah</button></div>
      <p class="muted">Tidak semua tanggal merah otomatis libur SMC — admin yang menentukan status tiap tanggal. <b>Libur SMC (aktif)</b>: SMC libur, jadwal hari itu tetap tampil berketerangan Libur SMC dan kepakai/hangus kuota pertemuan bulan itu, tanpa pertemuan pengganti. <b>Bukan libur SMC</b>: tanggal merah saja, SMC tetap masuk seperti hari biasa. Contoh: 24 Des 2026 cuti bersama bukan libur SMC, 25 Des 2026 libur SMC. Tanggal baru dari sinkronisasi masuk sebagai bukan libur SMC — aktifkan yang SMC memang libur; status pilihan admin tidak akan diubah oleh sinkronisasi berikutnya.</p>
      <div class="row" style="margin-top:8px">
        <div><label>Tahun sinkronisasi</label><input type="number" id="holYear" value="${new Date().getFullYear()}" min="2020" max="2035"></div>
        <div><label>Bulan</label><select id="holMonth"><option value="all">Semua bulan</option>${['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'].map((nm, i) => `<option value="${String(i + 1).padStart(2, '0')}" ${i + 1 === new Date().getMonth() + 1 ? 'selected' : ''}>${nm}</option>`).join('')}</select></div>
        <div style="flex:0"><label>&nbsp;</label><button class="btn ghost" id="holSync">Sinkronkan Libur Nasional</button></div>
      </div>
      <div id="holMsg"></div>
      <div id="holList" style="margin-top:10px"><div class="skel">Memuat tanggal merah…</div></div>
    </div>`;
  const loadHol = async () => {
    const j = await api('/api/holidays');
    if (!j.ok) return;
    // Tampilan tetap per bulan: saring daftar menurut tahun + bulan yang dipilih.
    const y = String($('#holYear').value || '');
    const mo = $('#holMonth').value;
    const list = j.holidays.filter(h => (!y || h.date.startsWith(y + '-')) && (mo === 'all' || h.date.slice(5, 7) === mo));
    $('#holList').innerHTML = list.length ? `<table class="rtable"><tr><th>Tanggal</th><th>Nama</th><th>Sumber</th><th>Status</th><th></th></tr>
      ${list.map(h => `<tr><td data-label="Tanggal">${h.date}</td><td data-label="Nama">${esc(h.name)}</td><td data-label="Sumber">${h.source === 'auto' ? '<span class="badge">diambil otomatis dari internet</span>' : '<span class="badge grey">manual</span>'}</td><td data-label="Status">${isSmcLibur(h) ? '<span class="badge red">Libur SMC (aktif)</span>' : '<span class="badge grey">Bukan libur SMC</span>'}</td><td data-label="" style="white-space:nowrap"><button class="btn ghost small" data-holtoggle="${h.id}" data-next="${isSmcLibur(h) ? '0' : '1'}">${isSmcLibur(h) ? 'Nonaktifkan' : 'Jadikan Libur SMC'}</button> <button class="btn danger small" data-hol="${h.id}" data-holname="${esc(h.name)}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="muted">Belum ada tanggal merah pada periode ini.</p>';
    document.querySelectorAll('[data-holtoggle]').forEach(b => b.onclick = async () => {
      const r = await api(`/api/holidays/${b.dataset.holtoggle}`, 'PUT', { smcLibur: b.dataset.next === '1' });
      if (!r.ok) { errBox($('#holMsg'), r.error); return; }
      okBox($('#holMsg'), r.holiday.smcLibur ? `${r.holiday.date} — ${r.holiday.name} sekarang Libur SMC (aktif).` : `${r.holiday.date} — ${r.holiday.name} sekarang bukan libur SMC: SMC tetap masuk seperti hari biasa. Sinkronisasi berikutnya tidak akan menghidupkannya lagi.`);
      loadHol();
    });
    document.querySelectorAll('[data-hol]').forEach(b => b.onclick = async () => {
      if (!confirm(`Hapus ${b.dataset.holname} dari daftar? Bila tanggal ini hasil sinkronisasi, sinkronisasi berikutnya bisa menambahkannya lagi sebagai bukan libur SMC. Untuk tanggal merah yang SMC tetap masuk, lebih aman pakai Nonaktifkan.`)) return;
      await api(`/api/holidays/${b.dataset.hol}`, 'DELETE'); loadHol();
    });
  };
  $('#holYear').onchange = loadHol;
  $('#holMonth').onchange = loadHol;
  // ---- Tambah Tanggal Merah (popup) ----
  const openHolidayForm = () => {
    openModal(`<h3>Tambah Libur SMC / Tanggal Merah</h3>
      <label>Tanggal</label><input type="date" id="holDate">
      <label>Nama libur</label><input id="holName" placeholder="mis. Hari Raya Natal">
      <label style="display:flex;gap:8px;align-items:flex-start;margin-top:10px"><input type="checkbox" id="holSmcLibur" checked style="width:auto;margin-top:3px"><span>Jadikan <b>libur SMC</b> (aktif) — jadwal hari itu hangus kepakai kuota. Hilangkan centang bila hanya mencatat tanggal merah dan SMC tetap masuk.</span></label>
      <div style="margin-top:14px" class="row"><button class="btn" id="holSave">Simpan</button><button class="btn ghost" id="holCancel">Batal</button></div>
      <div id="holFormErr"></div>`);
    $('#holCancel').onclick = () => closeModal();
    $('#holSave').onclick = async () => {
      const j = await api('/api/holidays', 'POST', { date: $('#holDate').value, name: $('#holName').value, smcLibur: $('#holSmcLibur').checked });
      if (!j.ok) { const el = $('#holFormErr'); if (el) errBox(el, j.error); return; }
      closeModal();
      const msgEl = $('#holMsg');
      if (msgEl) okBox(msgEl, j.holiday.smcLibur ? `${j.holiday.date} — ${j.holiday.name} ditambahkan sebagai Libur SMC (aktif).` : `${j.holiday.date} — ${j.holiday.name} ditambahkan sebagai tanggal merah saja (bukan libur SMC).`);
      loadHol();
    };
  };
  $('#holAddBtn').onclick = () => openHolidayForm();
  $('#holSync').onclick = async () => {
    errBox($('#holMsg'), '');
    $('#holMsg').innerHTML = '<p class="muted">Mengambil libur nasional dari internet…</p>';
    const j = await api('/api/holidays/sync', 'POST', { year: Number($('#holYear').value) });
    if (!j.ok) return errBox($('#holMsg'), j.error);
    okBox($('#holMsg'), `Sinkronisasi selesai dari ${j.source}: ${j.added} tanggal baru ditambahkan sebagai bukan libur SMC (dari ${j.total} libur tahun ${j.year}). ${j.kept || 0} tanggal yang sudah tercatat tidak diubah — status pilihan admin, termasuk yang dinonaktifkan, tidak dihidupkan lagi. Periksa daftarnya dan aktifkan tanggal yang SMC memang libur.`);
    loadHol();
  };
  await loadHol();
}

// ---------- Ketersediaan Ruangan ----------
async function renderJadwalRuangan() {
  const body = $('#jadwalBody');
  body.innerHTML = `
    <div class="card"><h3>Ketersediaan Ruangan</h3>
      <p class="muted">Jam operasional ${fmtTime('08:00')}–${fmtTime('21:00')}. Jam terisi dan jam kosong per ruangan.</p>
      <div class="row"><div><label style="margin-top:0">Tanggal</label><input type="date" id="roomDate" value="${S.date}"></div></div>
      <div id="roomList" style="margin-top:10px"><div class="skel">Memuat ketersediaan…</div></div>
    </div>`;
  const load = async () => {
    const date = $('#roomDate').value;
    if (!date) return;
    const j = await api(`/api/rooms/availability?date=${date}`);
    if (!j.ok) { $('#roomList').innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    $('#roomList').innerHTML = `<h4 style="margin-bottom:8px">${date} (${DAYS[new Date(date + 'T00:00:00').getDay()]})</h4>` + j.rooms.map(r => `<div class="kv" style="display:block">
      <b>${esc(r.room)}</b><br>
      <span class="muted">Terisi: ${r.occupied.length ? r.occupied.map(o => `${fmtTime(o.start)}–${fmtTime(o.end)} · ${esc(o.studentName)} (${o.class})`).join('; ') : '—'}</span><br>
      <span>Jam kosong: ${r.free.length ? r.free.map(f => `${fmtTime(f.start)}–${fmtTime(f.end)}`).join(', ') : '—'}</span>
    </div>`).join('');
  };
  $('#roomDate').onchange = e => { S.date = e.target.value; load(); };
  await load();
}

// ---------- Absensi ----------
async function renderAbsensi() {
  const m = $('#main');
  m.innerHTML = `<h2>Absensi</h2>
    <div class="tabs" id="absensiTabs">
      <button data-tab="absensi" class="${S.absensiTab === 'absensi' ? 'active' : ''}">Absensi</button>
      <button data-tab="kuota" class="${S.absensiTab === 'kuota' ? 'active' : ''}">Kuota Pertemuan &amp; Pengganti</button>
      <button data-tab="rekap" class="${S.absensiTab === 'rekap' ? 'active' : ''}">Rekap Bulanan</button>
    </div>
    <div id="absensiBody"></div>`;
  document.querySelectorAll('#absensiTabs button').forEach(b => b.onclick = () => { S.absensiTab = b.dataset.tab; renderAbsensi(); });
  if (S.absensiTab === 'kuota') await renderAbsensiKuota();
  else if (S.absensiTab === 'rekap') await renderAbsensiRekap();
  else await renderAbsensiMain();
}

// ---------- Absensi: tab utama (penandaan status + absensi manual) ----------
async function renderAbsensiMain() {
  const body = $('#absensiBody');
  body.innerHTML = `
    <div class="card"><div class="row"><div><label style="margin-top:0">Tanggal</label><input type="date" id="attDate" value="${S.date}"></div></div><div id="attList"></div></div>
    <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Absensi Manual</h3><button class="btn" id="manAddBtn">+ Absensi Manual</button></div>
      <p class="muted" style="margin-top:8px">Untuk murid yang hadir di luar jadwal — dihitung 1 pertemuan dan masuk ke kuota. Tidak bisa dipakai bila murid itu sudah punya absensi jadwal di tanggal yang sama.</p>
    </div>`;
  const load = async () => {
    const j = await api(`/api/schedule?date=${S.date}`);
    if (!j.ok) return;
    let html = holBanner(j.holiday);
    const statuses = isSmcLibur(j.holiday) ? ['Hadir', 'Izin', 'Sakit', 'Alpa', 'Libur'] : ['Hadir', 'Izin', 'Sakit', 'Alpa'];
    if (!j.slots.length) html += '<p class="muted" style="margin-top:10px">Tidak ada jadwal pada tanggal ini.</p>';
    else html += `<table class="rtable" style="margin-top:10px">
      <tr><th>Jam</th><th>Murid</th><th>Kelas</th><th>Status</th><th></th></tr>
      ${j.slots.map(s => {
        const a = j.attendance.find(x => x.slotKey === s.key);
        const rowStatuses = a && a.status === 'Libur' && !statuses.includes('Libur') ? [...statuses, 'Libur'] : statuses;
        return `<tr><td data-label="Jam">${fmtTime(s.time)}</td><td data-label="Murid">${esc(s.studentName)}${s.liburSmc ? '<br><span class="badge red">Libur SMC</span>' : ''}</td><td data-label="Kelas">${s.class}</td><td data-label="Status">
          ${rowStatuses.map(st => `<button class="statbtn ${a && a.status === st ? 'on' : ''}" ${st === 'Libur' && !isSmcLibur(j.holiday) ? 'disabled title="Tanggal ini bukan libur SMC"' : `data-key="${s.key}" data-student="${s.studentId}" data-status="${st}"`}>${st}</button>`).join('')}
        </td><td data-label="" style="white-space:nowrap">${a ? `<button class="btn danger small" data-attdel="${s.key}" data-student="${esc(s.studentName)}">Hapus</button>` : ''}</td></tr>`;
      }).join('')}</table>`;
    // Absensi manual tanggal ini (tanpa jadwal).
    const manual = j.attendance.filter(a => !a.slotKey);
    if (manual.length) {
      html += `<h4 style="margin-top:14px">Absensi Manual</h4><table class="rtable">
        <tr><th>Murid</th><th>Kelas</th><th>Status</th><th></th></tr>
        ${manual.map(a => {
          const st = S.students.find(s => s.id === a.studentId) || {};
          const manStatuses = a.status === 'Libur' && !statuses.includes('Libur') ? [...statuses, 'Libur'] : statuses;
          return `<tr><td data-label="Murid">${esc(st.name || '(murid dihapus)')}<br><span class="muted">${st.nim || ''}</span></td><td data-label="Kelas">${a.class || '-'}</td><td data-label="Status">
            ${manStatuses.map(st2 => `<button class="statbtn ${a.status === st2 ? 'on' : ''}" ${st2 === 'Libur' && !isSmcLibur(j.holiday) ? 'disabled title="Tanggal ini bukan libur SMC"' : `data-man="1" data-student="${a.studentId}" data-class="${a.class || ''}" data-mstatus="${st2}"`}>${st2}</button>`).join('')}
          </td><td data-label=""><button class="btn danger small" data-mandel="${a.id}">Hapus</button></td></tr>`;
        }).join('')}</table>`;
    }
    $('#attList').innerHTML = html;
    document.querySelectorAll('[data-status]').forEach(b => b.onclick = async () => {
      const r = await api('/api/attendance', 'POST', { date: S.date, slotKey: b.dataset.key, studentId: b.dataset.student, status: b.dataset.status });
      if (!r.ok) alert(r.error);
      load();
    });
    document.querySelectorAll('[data-man]').forEach(b => b.onclick = async () => {
      const r = await api('/api/attendance', 'POST', { date: S.date, slotKey: null, studentId: b.dataset.student, class: b.dataset.class, status: b.dataset.mstatus });
      if (!r.ok) alert(r.error);
      load();
    });
    // Hapus status absensi jadwal: slot kembali belum ditandai, kuota
    // pertemuan tidak berkurang (kuota dihitung ulang dari data absensi).
    document.querySelectorAll('[data-attdel]').forEach(b => b.onclick = async () => {
      if (!confirm(`Hapus status absensi ${b.dataset.student} pada ${S.date}? Status kembali belum ditandai dan kuota pertemuan tidak berkurang.`)) return;
      const r = await api(`/api/attendance?date=${S.date}&slotKey=${encodeURIComponent(b.dataset.attdel)}`, 'DELETE');
      if (!r.ok) { alert(r.error); return; }
      load();
    });
    document.querySelectorAll('[data-mandel]').forEach(b => b.onclick = async () => {
      if (!confirm('Hapus absensi manual ini?')) return;
      await api(`/api/attendance/${b.dataset.mandel}`, 'DELETE');
      load();
    });
  };
  $('#attDate').onchange = e => { S.date = e.target.value; load(); };
  await load();
  // ---- Absensi manual (popup) ----
  const openManualAttForm = async () => {
    const holJ = await api('/api/holidays').catch(() => ({ ok: false, holidays: [] }));
    const holList = holJ.ok ? holJ.holidays : [];
    openModal(`<h3>Absensi Manual</h3>
      <p class="muted">Untuk murid yang hadir di luar jadwal — dihitung 1 pertemuan dan masuk ke kuota. Tidak bisa dipakai bila murid itu sudah punya absensi jadwal di tanggal yang sama.</p>
      <div class="row">
        <div><label>Tanggal</label><input type="date" id="manDate" value="${S.date}"></div>
        <div><label>Murid</label><input id="manStudentQ" placeholder="Cari nama / NIM murid…"><select id="manStudent" style="margin-top:6px">${S.students.filter(s => s.active).map(s => `<option value="${s.id}">${esc(studentOptLabel(s))}</option>`).join('')}</select></div>
        <div><label>Kelas</label><select id="manClass"></select></div>
        <div><label>Status</label><select id="manStatus"><option>Hadir</option><option>Izin</option><option>Sakit</option><option>Alpa</option></select><p class="muted" id="manLiburNote" style="margin-top:4px"></p></div>
      </div>
      <div style="margin-top:12px" class="row"><button class="btn" id="manSave">Simpan Absensi Manual</button><button class="btn ghost" id="manCancel">Batal</button></div>
      <div id="manErr"></div>`, { wide: true });
    const manStudentSel = $('#manStudent'), manClassSel = $('#manClass');
    bindStudentSearch($('#manStudentQ'), manStudentSel);
    const syncManClass = () => {
      const st = S.students.find(s => s.id === manStudentSel.value);
      manClassSel.innerHTML = st ? openEnrollments(st).map(e => `<option value="${e.class}">${e.class} · ${TYPES[e.type]}</option>`).join('') : '';
    };
    manStudentSel.onchange = syncManClass;
    syncManClass();
    // Pilihan Libur hanya muncul bila tanggal yang dipilih libur SMC aktif.
    const syncManStatus = () => {
      const date = $('#manDate').value;
      const h = holList.find(x => x.date === date);
      const sel = $('#manStatus');
      const cur = sel.value;
      sel.innerHTML = ['Hadir', 'Izin', 'Sakit', 'Alpa', ...(isSmcLibur(h) ? ['Libur'] : [])].map(x => `<option ${x === cur ? 'selected' : ''}>${x}</option>`).join('');
      $('#manLiburNote').textContent = isSmcLibur(h)
        ? `${date} libur SMC (${h.name}): status Libur mengurangi kuota pertemuan bulan itu.`
        : h ? `${date} tanggal merah (${h.name}) tapi bukan libur SMC: hari biasa, status Libur tidak tersedia.` : '';
    };
    $('#manDate').onchange = syncManStatus;
    syncManStatus();
    $('#manCancel').onclick = () => closeModal();
    $('#manSave').onclick = async () => {
      const date = $('#manDate').value;
      const j = await api('/api/attendance', 'POST', { date, slotKey: null, studentId: manStudentSel.value, class: manClassSel.value, status: $('#manStatus').value });
      if (!j.ok) { const el = $('#manErr'); if (el) errBox(el, j.error); return; }
      closeModal();
      S.date = date;
      const attDate = $('#attDate');
      if (attDate) attDate.value = date;
      load();
    };
  };
  $('#manAddBtn').onclick = () => openManualAttForm();
}

// ---------- Absensi: tab Kuota Pertemuan & Pengganti ----------
async function renderAbsensiKuota() {
  const body = $('#absensiBody');
  body.innerHTML = `
    <div class="card"><h3>Kuota Pertemuan &amp; Pengganti</h3>
      ${monthPicker()}
      <div id="quotaBox"><div class="skel">Memuat kuota pertemuan…</div></div>
    </div>`;
  const loadQuota = async () => {
    const j = await api(`/api/meetings?month=${S.month}`);
    if (!j.ok) { $('#quotaBox').innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    $('#quotaBox').innerHTML = j.rows.length ? `<table class="rtable nums" style="margin-top:10px">
      <tr><th>Murid</th><th>Kelas</th><th>Kuota</th><th>Terpakai</th><th>Libur Kepakai</th><th>Sisa</th><th>Pengganti Wajib</th><th>Sudah</th><th>Sisa Pengganti</th></tr>
      ${j.rows.map(r => `<tr><td data-label="Murid"><b>${esc(r.studentName)}</b><br><span class="muted">${r.nim}</span></td><td data-label="Kelas">${r.class}<br><span class="muted">${TYPES[r.type] || r.type}${freqSuffix(r)}</span></td><td data-label="Kuota">${r.quota}</td><td data-label="Terpakai">${r.used}</td><td data-label="Libur Kepakai">${r.libur || 0}</td><td data-label="Sisa"><b>${r.remaining}</b></td><td data-label="Pengganti Wajib">${r.replacementDue}</td><td data-label="Sudah">${r.replacementDone}</td><td data-label="Sisa Pengganti"><b>${r.replacementRemaining}</b></td></tr>`).join('')}
    </table><p class="muted" style="margin-top:6px">Kuota = 4 pertemuan/bulan (8 untuk seminggu 2 kali) sejak murid terdaftar; sisa yang belum terpakai terbawa ke bulan berikutnya. Terpakai dari Hadir/Alpa/<b>Libur SMC</b> (berbobot jumlah sesi) — jadwal yang jatuh libur SMC hangus kepakai kuota bulan itu, tidak terbawa dan tanpa pertemuan pengganti. Pengganti wajib hanya dari Izin/Sakit. Jadwal yang dipindah dari hari libur ke bulan berikutnya ikut kuota bulan pindahannya.</p>` : '<p class="muted" style="margin-top:10px">Belum ada data kuota pertemuan pada bulan ini.</p>';
  };
  bindMonth(loadQuota);
  await loadQuota();
}

// ---------- Absensi: tab Rekap Bulanan ----------
async function renderAbsensiRekap() {
  const body = $('#absensiBody');
  body.innerHTML = `
    <div class="card"><h3>Rekap Bulanan</h3>
      <label style="margin-top:0">Bulan</label><input type="month" id="recapMonth" value="${S.month}">
      <div id="recapBox"><div class="skel">Memuat rekap bulanan…</div></div>
    </div>`;
  const loadRecap = async () => {
    const j = await api(`/api/attendance/recap?month=${$('#recapMonth').value}`);
    if (!j.ok) { $('#recapBox').innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    $('#recapBox').innerHTML = j.rows.length ? `<table class="rtable nums" style="margin-top:10px">
      <tr><th>Murid</th><th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpa</th><th>Libur</th><th>Total</th></tr>
      ${j.rows.map(r => `<tr><td data-label="Murid"><b>${esc(r.studentName)}</b><br><span class="muted">${r.nim}</span></td><td data-label="Hadir">${r.hadir}</td><td data-label="Izin">${r.izin}</td><td data-label="Sakit">${r.sakit}</td><td data-label="Alpa">${r.alpa}</td><td data-label="Libur">${r.libur}</td><td data-label="Total"><b>${r.total}</b></td></tr>`).join('')}
    </table><p class="muted" style="margin-top:6px">Dihitung dalam pertemuan: absensi dari jadwal berbobot jumlah sesinya, absensi manual berbobot 1.</p>` : '<p class="muted" style="margin-top:10px">Belum ada absensi pada bulan ini.</p>';
  };
  $('#recapMonth').onchange = loadRecap;
  await loadRecap();
}

// ---------- Bayar ----------
// Urutan pencarian tarif (sama seperti server): (1) baris Kelas+Jenis+Guru,
// (2) baris Kelas+Jenis tanpa guru, (3) tarif bawaan lama.
function lookupTariffClient(cls, type, teacherId) {
  const list = S.tariffList || [];
  if (teacherId) {
    const specific = list.find(x => x.class === cls && x.type === type && x.teacherId === teacherId);
    if (specific) return Number(specific.amount) || 0;
  }
  const general = list.find(x => x.class === cls && x.type === type && !x.teacherId);
  if (general) return Number(general.amount) || 0;
  const t = (S.settings && S.settings.tariffs) || {};
  if (cls === 'Biola' && type === 'reguler') return Number(t.biola) || 350000;
  if (type === 'home_privat_dalam_kota') return Number(t.hp_dalam) || 350000;
  if (type === 'home_privat_luar_kota') return Number(t.hp_luar) || 500000;
  return Number(t.regular) || 275000;
}
function tariffOfStudent(studentId, cls, month) {
  const st = S.students.find(s => s.id === studentId);
  const enr = st && enrForMonth(st, cls, month || monthNow());
  if (!enr || !S.settings) return 0;
  // Seminggu 2 kali: nominal terisi otomatis tarif kategori x2.
  return lookupTariffClient(enr.class, enr.type, enr.teacherId) * freqOf(enr);
}
// Tarif setelah diskon (kategori tarif "Diskon" di form pembayaran).
function discountedTariffOf(studentId, cls, month) {
  const t = tariffOfStudent(studentId, cls, month);
  const disc = Number(S.settings && S.settings.discountPercent) || 0;
  return Math.round(t * (1 - disc / 100));
}
// Teks tunggakan, mis. "Menunggak 2 bulan sejak 2026-10".
function arrearsText(r) {
  if (!r || !r.arrearsMonths) return '';
  return `Menunggak ${r.arrearsMonths} bulan sejak ${r.firstArrearsMonth || ''}`.trim();
}
// Jam selesai = jam mulai + sesi × 45 menit.
function endTimeOf(time, sessions) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const total = (h || 0) * 60 + (m || 0) + (Number(sessions) || 1) * 45;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
function viaControls(prefix) {
  return `<label><input type="checkbox" id="${prefix}ViaCheck" style="width:auto"> Bayar lewat guru?</label>
    <div id="${prefix}ViaBox" style="display:none">
      <div class="row">
        <div><label>Guru yang menerima uang</label><select id="${prefix}ViaTeacher">${S.teachers.map(t => `<option value="${t.id}">${esc(t.name)} (${t.nig})</option>`).join('')}</select></div>
        <div><label>Uang masuk ke</label><select id="${prefix}ViaDest"><option value="admin">Admin (masuk kas)</option><option value="guru">Guru (dipegang guru, tidak masuk kas)</option></select></div>
      </div>
      <p class="muted">Bila uang masuk ke guru: bagian guru sesuai aturan kelas itu otomatis tercatat sudah diterima, bagian SMC menjadi potongan gaji guru itu di Penggajian. Murid tetap tercatat lunas. Bukti pembayaran tidak menampilkan info ini.</p>
    </div>`;
}
function bindVia(prefix) {
  $(`#${prefix}ViaCheck`).onchange = e => { $(`#${prefix}ViaBox`).style.display = e.target.checked ? 'block' : 'none'; };
}
function proofControls(prefix) {
  return `<label>Lampiran bukti transfer/QRIS (khusus Transfer/QRIS)</label>
    <div class="row">
      <button type="button" class="btn ghost small" id="${prefix}ProofCam">📷 Buka Kamera — Foto Bukti</button>
      <button type="button" class="btn ghost small" id="${prefix}ProofGal">🖼️ Pilih Gambar dari Galeri</button>
      <input type="file" id="${prefix}ProofCamIn" accept="image/*" capture="environment" style="display:none">
      <input type="file" id="${prefix}ProofGalIn" accept="image/*" style="display:none">
    </div>
    <div id="${prefix}ProofPrev"></div>`;
}
function bindProof(prefix, get, set) {
  const pick = async file => {
    if (!file) return;
    try { const p = await fileToProof(file); set(p); renderPrev(); }
    catch { alert('Gambar tidak bisa dibaca.'); }
  };
  const renderPrev = () => {
    const host = $(`#${prefix}ProofPrev`);
    if (!host) return; // Popup sudah ditutup (mis. saat foto selesai dibaca) — jangan sentuh DOM yang hilang.
    const cur = get();
    host.innerHTML = cur ? `<img class="proofthumb" src="${cur}" alt="Bukti transfer"><br><button type="button" class="btn ghost small" id="${prefix}ProofDel">Hapus lampiran</button>` : '<p class="muted">Belum ada lampiran.</p>';
    const del = $(`#${prefix}ProofDel`);
    if (del) del.onclick = () => { set(null); renderPrev(); };
  };
  $(`#${prefix}ProofCam`).onclick = () => $(`#${prefix}ProofCamIn`).click();
  $(`#${prefix}ProofGal`).onclick = () => $(`#${prefix}ProofGalIn`).click();
  $(`#${prefix}ProofCamIn`).onchange = e => pick(e.target.files[0]);
  $(`#${prefix}ProofGalIn`).onchange = e => pick(e.target.files[0]);
  renderPrev();
}
async function renderBayar() {
  const m = $('#main');
  m.innerHTML = `<h2>Bayar</h2>
    <div class="tabs">
      <button data-tab="bayar" class="${S.payTab === 'bayar' ? 'active' : ''}">Bayar</button>
      <button data-tab="riwayat" class="${S.payTab === 'riwayat' ? 'active' : ''}">Riwayat</button>
    </div>
    <div id="bayarTab"></div>`;
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.payTab = b.dataset.tab; renderBayar(); });
  const box = $('#bayarTab');
  if (S.payTab === 'riwayat') {
    if (!S.histSort) S.histSort = 'terbaru';
    box.innerHTML = `<div class="card">${monthPicker()}
      <div class="row"><div><label style="margin-top:0">Cari nama / NIM / kelas</label><input id="histQ" placeholder="mis. Alya, SMC-0001, Piano"></div>
      <div id="histSortWrap" style="position:relative"><label style="margin-top:0">Urutkan</label><button class="btn ghost" id="histSortBtn" type="button" style="width:100%;text-align:left">⇅ Urutkan: ${(HIST_SORTS.find(([v]) => v === S.histSort) || HIST_SORTS[0])[1]}</button>
        <div id="histSortPop" class="sortpop" hidden>
          <div class="sortpop-title">Urutkan</div>
          <div class="muted" style="font-size:12px;margin-bottom:6px">Urutan Riwayat</div>
          ${HIST_SORTS.map(([v, l]) => `<button type="button" data-sort="${v}" class="${S.histSort === v ? 'on' : ''}"><span>${l}</span><span class="sortcheck">${S.histSort === v ? '✓' : ''}</span></button>`).join('')}
        </div>
      </div></div>
      <div id="histList"></div></div>`;
    const load = async () => {
      const j = await api(`/api/payments?month=${S.month}`);
      if (!j.ok) return;
      const q = $('#histQ').value.trim().toLowerCase();
      const srt = S.histSort || 'terbaru';
      const list = j.payments.filter(p => p.kind !== 'pendaftaran').filter(p => !q || matchPerson(q, p.studentName, p.studentNim, p.studentPhone, p.studentNickname) || p.class.toLowerCase().includes(q))
        .sort((a, b) => srt === 'smc' ? (a.receipt || '').localeCompare(b.receipt || '') : srt === 'terlama' ? ((a.date || '') + (a.receipt || '')).localeCompare((b.date || '') + (b.receipt || '')) : ((b.date || '') + (b.receipt || '')).localeCompare((a.date || '') + (a.receipt || '')));
      $('#histList').innerHTML = list.length ? `<table class="rtable" style="margin-top:10px">
        <tr><th>Kwitansi</th><th>Murid</th><th>Kelas</th><th>Nominal</th><th>Metode</th><th>Tanggal</th><th></th></tr>
        ${list.map(p => `<tr><td data-label="Kwitansi">${p.receipt}${p.groupCode ? `<br><span class="muted">${p.groupCode}</span>` : ''}</td><td data-label="Murid">${esc(p.studentName)}<br><span class="muted">${p.studentNim}</span></td><td data-label="Kelas">${p.class}${freqSuffix(p)}</td><td data-label="Nominal">${rp(p.amount)}</td><td data-label="Metode">${p.method}</td><td data-label="Tanggal">${p.date}</td><td data-label="">
          ${p.hasProof ? '<span class="badge">Ada bukti terlampir</span><br>' : ''}
          ${p.viaTeacherId ? '<span class="badge amber">Lewat guru</span><br>' : ''}
          <button class="btn ghost small" data-receipt="${p.receipt}">Kwitansi</button>
          <button class="btn ghost small" data-detail="${p.receipt}">Detail</button>
          <button class="btn ghost small" data-editpay="${p.id}">Ubah</button>
          <button class="btn danger small" data-delpay="${p.id}" data-receipt-label="${p.receipt}">Hapus</button></td></tr>`).join('')}
      </table>` : '<p class="muted" style="margin-top:10px">Tidak ada pembayaran yang cocok.</p>';
      document.querySelectorAll('[data-receipt]').forEach(b => b.onclick = () => showReceipt(b.dataset.receipt));
      document.querySelectorAll('[data-detail]').forEach(b => b.onclick = () => showPaymentDetail(b.dataset.detail));
      document.querySelectorAll('[data-editpay]').forEach(b => b.onclick = () => showPaymentEdit(b.dataset.editpay));
      document.querySelectorAll('[data-delpay]').forEach(b => b.onclick = async () => {
        if (!confirm(`Hapus pembayaran ${b.dataset.receiptLabel}? Kwitansi ini akan hilang dari riwayat.`)) return;
        await api(`/api/payments/${b.dataset.delpay}`, 'DELETE');
        load();
      });
    };
    bindMonth(load);
    $('#histQ').oninput = load;
    // Kartu popup "Urutkan" riwayat (pola sama seperti Urutan Tagihan).
    const hSortPop = $('#histSortPop'), hSortBtn = $('#histSortBtn');
    const hOutside = e => { if (!$('#histSortWrap').contains(e.target)) hCloseSort(); };
    const hCloseSort = () => { hSortPop.hidden = true; document.removeEventListener('click', hOutside, true); };
    hSortBtn.onclick = e => {
      e.stopPropagation();
      const willOpen = hSortPop.hidden;
      hSortPop.hidden = !willOpen;
      if (willOpen) document.addEventListener('click', hOutside, true);
      else document.removeEventListener('click', hOutside, true);
    };
    hSortPop.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => {
      S.histSort = b.dataset.sort;
      hSortBtn.textContent = `⇅ Urutkan: ${(HIST_SORTS.find(([v]) => v === S.histSort) || HIST_SORTS[0])[1]}`;
      hSortPop.querySelectorAll('[data-sort]').forEach(x => {
        x.classList.toggle('on', x === b);
        x.querySelector('.sortcheck').textContent = x === b ? '✓' : '';
      });
      hCloseSort();
      load();
    });
    await load();
    return;
  }
  // ---- Tab Bayar ----
  // Murid dari tab tindak lanjut (bisa nonaktif) tetap bisa dipilih di sini.
  const payPreset = S.payPresetStudentId ? S.students.find(s => s.id === S.payPresetStudentId) : null;
  S.payPresetStudentId = null;
  box.innerHTML = `
    <div class="card"><h3>Pembayaran</h3>
      <p class="muted">Catat pembayaran satu murid, atau pembayaran gabungan untuk beberapa baris — satu murid 2 kelas, atau kakak/adik sekaligus. Tiap baris mendapat kwitansi sendiri, dihubungkan satu kode gabungan.</p>
      <div class="row"><button class="btn" id="payOpenBtn">+ Catat Pembayaran</button></div>
    </div>
    <div class="card"><h3>Status Tagihan — <span id="billMonthLabel"></span></h3>
      ${monthPicker()}
      <div class="row">
        <div><label style="margin-top:0">Cari nama / NIM / kelas</label><input id="billQ" placeholder="mis. Alya, SMC-0001, Piano"></div>
        <div id="billSortWrap" style="position:relative"><label style="margin-top:0">Urutan Tagihan</label><button class="btn ghost" id="billSortBtn" type="button" style="width:100%;text-align:left">⇅ Urutkan: ${(BILL_SORTS.find(([v]) => v === S.billSort) || BILL_SORTS[0])[1]}</button>
          <div id="billSortPop" class="sortpop" hidden>
            <div class="sortpop-title">Urutkan</div>
            <div class="muted" style="font-size:12px;margin-bottom:6px">Urutan Tagihan</div>
            ${BILL_SORTS.map(([v, l]) => `<button type="button" data-sort="${v}" class="${S.billSort === v ? 'on' : ''}"><span>${l}</span><span class="sortcheck">${S.billSort === v ? '✓' : ''}</span></button>`).join('')}
          </div>
        </div>
      </div>
      <div class="fchips" style="margin-top:10px">
        <button data-f="semua" class="${S.billFilter === 'semua' ? 'on' : ''}">Semua</button>
        <button data-f="lunas" class="${S.billFilter === 'lunas' ? 'on' : ''}">Sudah Bayar</button>
        <button data-f="belum" class="${S.billFilter === 'belum' ? 'on' : ''}">Belum Bayar</button>
        <button data-f="tunggakan" class="${S.billFilter === 'tunggakan' ? 'on' : ''}">Tunggakan</button>
      </div>
      <div id="billList" style="margin-top:10px"><div class="skel">Memuat tagihan…</div></div>
    </div>`;
  // Form Catat Pembayaran (popup, seperti aplikasi asli).
  function openPaymentForm(presetStudentId, presetClass) {
    S.payProof = null;
    const preset = presetStudentId ? S.students.find(s => s.id === presetStudentId) : null;
    const payStudentOpts = S.students.filter(s => s.active || (preset && s.id === preset.id))
      .map(s => `<option value="${s.id}" ${preset && s.id === preset.id ? 'selected' : ''}>${esc(studentOptLabel(s))}${s.active ? '' : ' — Nonaktif'}</option>`).join('');
    openModal(`<h3>Catat Pembayaran</h3>
      <div class="row">
        <div><label>Murid</label><input id="payStudentQ" placeholder="Cari nama / NIM murid…"><select id="payStudent" style="margin-top:6px">${payStudentOpts}</select></div>
        <div><label>Kelas</label><select id="payClass"></select></div>
        <div><label>Kategori tarif</label><select id="payCat"><option value="normal">Normal</option><option value="diskon">Diskon</option></select></div>
        <div><label>Nominal (Rp)</label><input id="payAmount" type="number" min="0"></div>
        <div><label>Metode</label><select id="payMethod"><option value="tunai">Tunai</option><option value="transfer">Transfer</option><option value="qris">QRIS</option></select></div>
        <div><label>Tanggal</label><input id="payDate" type="date" value="${todayStr()}"></div>
      </div>
      <div id="payClassWarn" style="margin-top:8px"></div>
      <label style="margin-top:10px"><input type="checkbox" id="payGroupCheck" style="width:auto"> Tambah pembayaran gabungan — satu murid 2 kelas, atau kakak/adik sekaligus (tiap baris kwitansi sendiri, satu kode gabungan)</label>
      <div id="payGrpRows" style="display:none"></div>
      <div style="margin-top:8px;display:none" id="payGrpAddWrap"><button class="btn ghost small" id="payGrpAddRow" type="button">+ Tambah Baris</button></div>
      <label>Catatan (opsional)</label><input id="payNote" placeholder="mis. Bayar bulan Desember">
      <label><input type="checkbox" id="payDouble" style="width:auto"> Bayar dobel (2 bulan)? — lunasi bulan ini + bulan depan sekaligus</label>
      ${viaControls('pay')}
      <div id="payProofBox">${proofControls('pay')}</div>
      <div style="margin-top:14px" class="row"><button class="btn" id="paySave">Simpan Pembayaran</button><button class="btn ghost" id="payCancel">Batal</button></div>
      <div id="payErr"></div>`, { wide: true });
    const studentSel = $('#payStudent'), classSel = $('#payClass');
    bindStudentSearch($('#payStudentQ'), studentSel);
    // Bulan tagihan = bulan tanggal bayar (periode pembayaran).
    const payMonth = () => ($('#payDate').value || todayStr()).slice(0, 7);
    let classSyncToken = 0, lastBillRows = [], lastBillMonth = '';
    const updateClassWarn = () => {
      const warnEl = $('#payClassWarn');
      if (!warnEl) return;
      const row = billRowFor(lastBillRows, studentSel.value, classSel.value);
      const msg = lastBillMonth ? paidClassWarning(row, lastBillMonth) : '';
      warnEl.innerHTML = msg ? `<div class="err">${msg}</div>` : '';
    };
    // Dropdown kelas berlabel status tagihan bulan itu ("Piano — Lunas" /
    // "Gitar — Sisa Rp275.000") dan otomatis memilih kelas pertama yang
    // masih ada sisa tagihan — bukan kelas pertama begitu saja.
    const syncClass = async (preferred) => {
      const st = S.students.find(s => s.id === studentSel.value);
      if (!st) return;
      const token = ++classSyncToken;
      const month = payMonth();
      const rows = await billingRowsFor(month);
      if (token !== classSyncToken || studentSel.value !== st.id || !classSel.isConnected) return;
      lastBillRows = rows; lastBillMonth = month;
      // Pilihan kelas mengikuti bulan pembayaran: kelas yang tertagih
      // bulan itu + tunggakan kelas lama (baris tagihan server), bukan
      // semua kelas yang pernah diambil.
      const payClasses = payClassOptions(st, rows, month);
      classSel.innerHTML = payClasses.map(e => `<option value="${e.class}">${classOptionLabel(e, billRowFor(rows, st.id, e.class))}</option>`).join('');
      const pick = (preferred && payClasses.some(e => e.class === preferred))
        ? preferred
        : (firstUnpaidClass(st, rows) || (payClasses[0] || {}).class);
      if (pick) classSel.value = pick;
      syncAmount();
      updateClassWarn();
    };
    const syncAmount = () => {
      const disc = $('#payCat').value === 'diskon';
      $('#payAmount').value = (disc ? discountedTariffOf(studentSel.value, classSel.value, payMonth()) : tariffOfStudent(studentSel.value, classSel.value, payMonth())) || '';
    };
    studentSel.onchange = () => syncClass();
    classSel.onchange = () => { syncAmount(); updateClassWarn(); };
    $('#payCat').onchange = syncAmount;
    $('#payDate').onchange = () => { syncClass(); document.querySelectorAll('#payGrpRows .grp-row').forEach(r => syncGrpRow(r)); };
    syncClass(presetClass || undefined);
    bindVia('pay');
    bindProof('pay', () => S.payProof, v => { S.payProof = v; });
    // Baris tambahan pembayaran gabungan (tiap baris: Murid + Kelas +
    // Kategori tarif + Nominal, nominal auto-isi dari tarif murid+kelas itu).
    const grpRowHtml = () => `<div class="row grp-row" style="margin-top:8px">
    <div><label>Murid</label><input class="grp-student-q" placeholder="Cari nama / NIM murid…"><select class="grp-student" style="margin-top:6px">${S.students.filter(s => s.active).map(s => `<option value="${s.id}">${esc(studentOptLabel(s))}</option>`).join('')}</select></div>
    <div><label>Kelas</label><select class="grp-class"></select></div>
    <div><label>Kategori tarif</label><select class="grp-cat"><option value="normal">Normal</option><option value="diskon">Diskon</option></select></div>
    <div><label>Nominal (Rp)</label><input class="grp-amount" type="number" min="0"></div>
    <div style="flex:0"><label>&nbsp;</label><button class="btn danger small grp-del" type="button">Hapus</button></div>
    <div class="grp-warn" style="flex:1 1 100%;min-width:100%"></div>
  </div>`;
    const grpAmountFor = row => {
      const sid = row.querySelector('.grp-student').value;
      const cls = row.querySelector('.grp-class').value;
      const disc = row.querySelector('.grp-cat').value === 'diskon';
      return (disc ? discountedTariffOf(sid, cls, payMonth()) : tariffOfStudent(sid, cls, payMonth())) || '';
    };
    const updateGrpWarn = row => {
      const warnEl = row.querySelector('.grp-warn');
      if (!warnEl) return;
      const rowBill = billRowFor(row._bills || [], row.querySelector('.grp-student').value, row.querySelector('.grp-class').value);
      const msg = row._billMonth ? paidClassWarning(rowBill, row._billMonth) : '';
      warnEl.innerHTML = msg ? `<div class="err">${msg}</div>` : '';
    };
    const syncGrpRow = async (row, preferred) => {
      const st = S.students.find(s => s.id === row.querySelector('.grp-student').value);
      if (!st) return;
      const token = (row._tok = (row._tok || 0) + 1);
      const month = payMonth();
      const rows = await billingRowsFor(month);
      if (row._tok !== token || !row.isConnected) return;
      row._bills = rows; row._billMonth = month;
      const payClasses = payClassOptions(st, rows, month);
      row.querySelector('.grp-class').innerHTML = payClasses.map(e => `<option value="${e.class}">${classOptionLabel(e, billRowFor(rows, st.id, e.class))}</option>`).join('');
      const pick = (preferred && payClasses.some(e => e.class === preferred))
        ? preferred
        : (firstUnpaidClass(st, rows) || (payClasses[0] || {}).class);
      if (pick) row.querySelector('.grp-class').value = pick;
      row.querySelector('.grp-amount').value = grpAmountFor(row);
      updateGrpWarn(row);
    };
    const addGrpRow = () => {
      const d = document.createElement('div');
      d.innerHTML = grpRowHtml();
      const row = d.firstElementChild;
      $('#payGrpRows').appendChild(row);
      bindStudentSearch(row.querySelector('.grp-student-q'), row.querySelector('.grp-student'));
      row.querySelector('.grp-student').onchange = () => syncGrpRow(row);
      row.querySelector('.grp-class').onchange = () => { row.querySelector('.grp-amount').value = grpAmountFor(row); updateGrpWarn(row); };
      row.querySelector('.grp-cat').onchange = () => { row.querySelector('.grp-amount').value = grpAmountFor(row); };
      row.querySelector('.grp-del').onclick = () => row.remove();
      syncGrpRow(row);
    };
    $('#payGrpAddRow').onclick = addGrpRow;
    $('#payGroupCheck').onchange = e => {
      const on = e.target.checked;
      $('#payGrpRows').style.display = on ? 'block' : 'none';
      $('#payGrpAddWrap').style.display = on ? 'block' : 'none';
      if (on && !$('#payGrpRows').querySelector('.grp-row')) addGrpRow();
    };
    const viaPayload = prefix => {
      if (!$(`#${prefix}ViaCheck`).checked) return {};
      return { viaTeacherId: $(`#${prefix}ViaTeacher`).value, viaDestination: $(`#${prefix}ViaDest`).value };
    };
    $('#payCancel').onclick = () => closeModal();
    $('#paySave').onclick = async () => {
      const extraRows = [...document.querySelectorAll('#payGrpRows .grp-row')];
      const isGroup = $('#payGroupCheck').checked && extraRows.length > 0;
      if (isGroup) {
        // Baris utama menjadi baris pertama gabungan; semua baris
        // divalidasi server sebelum ada yang disimpan.
        const lines = [{ studentId: studentSel.value, class: classSel.value, amount: Number($('#payAmount').value) },
          ...extraRows.map(r => ({ studentId: r.querySelector('.grp-student').value, class: r.querySelector('.grp-class').value, amount: Number(r.querySelector('.grp-amount').value) }))];
        const j = await api('/api/payments/group', 'POST', { lines, method: $('#payMethod').value, date: $('#payDate').value, note: $('#payNote').value, double: $('#payDouble').checked, proof: S.payProof, ...viaPayload('pay') });
        if (!j.ok) return errBox($('#payErr'), j.error);
        S.payProof = null;
        clearBillCache();
        loadBilling();
        if (j.receipts && j.receipts.length) showReceipt(j.receipts[0]);
        else closeModal();
        return;
      }
      const j = await api('/api/payments', 'POST', { studentId: studentSel.value, class: classSel.value, amount: Number($('#payAmount').value), method: $('#payMethod').value, date: $('#payDate').value, note: $('#payNote').value, double: $('#payDouble').checked, proof: S.payProof, ...viaPayload('pay') });
      if (!j.ok) return errBox($('#payErr'), j.error);
      S.payProof = null;
      clearBillCache();
      loadBilling();
      showReceipt(j.payment.receipt);
    };
  }
  $('#payOpenBtn').onclick = () => openPaymentForm(payPreset ? payPreset.id : null, null);
  // ---- status tagihan ----
  let billRows = [];
  const loadBilling = async () => {
    $('#billMonthLabel').textContent = S.month;
    const j = await api(`/api/billing?month=${S.month}`);
    if (!j.ok) return;
    billRows = j.rows;
    drawBilling();
  };
  const drawBilling = () => {
    const q = $('#billQ').value.trim().toLowerCase();
    let rows = billRows.filter(r => {
      if (S.billFilter === 'lunas' && r.status !== 'lunas') return false;
      if (S.billFilter === 'belum' && r.status !== 'belum') return false;
      if (S.billFilter === 'tunggakan' && r.status !== 'tunggakan') return false;
      if (q && !matchPerson(q, r.studentName, r.nim, r.phone) && !r.class.toLowerCase().includes(q)) return false;
      return true;
    });
    const sort = S.billSort;
    if (sort === 'sisa') rows.sort((a, b) => (b.totalDue ?? b.remaining) - (a.totalDue ?? a.remaining));
    else if (sort === 'abjad') rows.sort((a, b) => a.studentName.localeCompare(b.studentName));
    else if (sort === 'nim') rows.sort((a, b) => a.nim.localeCompare(b.nim));
    else if (sort === 'terbaru') rows.sort((a, b) => (b.lastPayDate || '').localeCompare(a.lastPayDate || ''));
    $('#billList').innerHTML = rows.length ? `<table class="rtable nums">
      <tr><th>Murid</th><th>Kelas</th><th>Tagihan</th><th>Sudah Bayar</th><th>Sisa</th><th>Tunggakan</th><th>Status</th><th></th></tr>
      ${rows.map(r => `<tr><td data-label="Murid"><b>${esc(r.studentName)}</b><br><span class="muted">${r.nim}</span></td><td data-label="Kelas">${r.class}<br><span class="muted">${TYPES[r.type]}${freqSuffix(r)}</span></td><td data-label="Tagihan">${rp(r.tariff)}</td><td data-label="Sudah Bayar">${rp(r.paid)}${r.creditApplied ? `<br><span class="muted">Kelebihan bayar dipakai ${rp(r.creditApplied)}</span>` : ''}</td><td data-label="Sisa"><b>${rp(r.arrearsOnly ? r.totalDue : r.remaining)}</b>${r.arrearsOnly ? '<br><span class="muted">tunggakan kelas lama</span>' : ''}</td><td data-label="Tunggakan">${rp(r.arrears || 0)}${r.arrearsMonths ? `<br><span class="badge red">${esc(arrearsText(r))}</span>` : ''}</td><td data-label="Status">${r.status === 'lunas' ? '<span class="badge">Lunas</span>' : r.status === 'tunggakan' ? '<span class="badge red">Tunggakan</span>' : '<span class="badge amber">Belum Bayar</span>'}</td><td data-label="">
        ${(r.arrearsOnly ? r.totalDue : r.remaining) > 0 ? `<button class="btn ghost small" data-billpay="${r.studentId}|${r.class}">Bayar</button> ` : ''}
        ${(r.arrearsOnly ? r.totalDue : r.remaining) > 0 ? `<a class="btn ghost small" target="_blank" href="${waLink(r.phone, `Halo ${r.studentName}, tagihan les ${r.class} bulan ${S.month} sebesar ${rp(r.arrearsOnly ? r.totalDue : r.remaining)} belum dibayar. Mohon segera dibayarkan. Terima kasih — Synonym Music Course.`)}">Tagih via WhatsApp</a>` : ''}
      </td></tr>`).join('')}
    </table><p class="muted" style="margin-top:6px">${rows.length} tagihan ditampilkan.</p>` : '<p class="muted">Tidak ada tagihan yang cocok.</p>';
    document.querySelectorAll('[data-billpay]').forEach(b => b.onclick = () => {
      const [sid, cls] = b.dataset.billpay.split('|');
      openPaymentForm(sid, cls);
    });
  };
  $('#billQ').oninput = drawBilling;
  // Kartu popup "Urutkan" (seperti aplikasi asli): pilih langsung menerapkan
  // urutan dan menutup kartu; klik di luar kartu juga menutupnya.
  const sortPop = $('#billSortPop'), sortBtn = $('#billSortBtn');
  const outsideSort = e => { if (!$('#billSortWrap').contains(e.target)) closeSortPop(); };
  const closeSortPop = () => { sortPop.hidden = true; document.removeEventListener('click', outsideSort, true); };
  sortBtn.onclick = e => {
    e.stopPropagation();
    const willOpen = sortPop.hidden;
    sortPop.hidden = !willOpen;
    if (willOpen) document.addEventListener('click', outsideSort, true);
    else document.removeEventListener('click', outsideSort, true);
  };
  sortPop.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => {
    S.billSort = b.dataset.sort;
    sortBtn.textContent = `⇅ Urutkan: ${(BILL_SORTS.find(([v]) => v === S.billSort) || BILL_SORTS[0])[1]}`;
    sortPop.querySelectorAll('[data-sort]').forEach(x => {
      x.classList.toggle('on', x === b);
      x.querySelector('.sortcheck').textContent = x === b ? '✓' : '';
    });
    closeSortPop();
    drawBilling();
  });
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
    S.billFilter = b.dataset.f;
    document.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b));
    drawBilling();
  });
  bindMonth(loadBilling);
  await loadBilling();
  // Murid dari tab tindak lanjut (menu Murid) langsung membuka form pembayaran.
  if (payPreset) openPaymentForm(payPreset.id, null);
}
// ---------- Status tagihan per murid+kelas (dipakai form pembayaran) ----------
// Cache per bulan supaya dropdown kelas tidak memanggil /api/billing berulang
// kali; dibersihkan setiap kali ada pembayaran yang berhasil disimpan.
let billCache = { month: null, rows: [], pending: null };
function clearBillCache() { billCache = { month: null, rows: [], pending: null }; }
async function billingRowsFor(month) {
  if (billCache.month === month && billCache.rows.length) return billCache.rows;
  if (billCache.month === month && billCache.pending) return billCache.pending;
  billCache = { month, rows: [], pending: null };
  billCache.pending = (async () => {
    const j = await api(`/api/billing?month=${month}`);
    billCache.rows = j.ok ? (j.rows || []) : [];
    billCache.pending = null;
    return billCache.rows;
  })();
  return billCache.pending;
}
function billRowFor(rows, studentId, cls) { return (rows || []).find(r => r.studentId === studentId && r.class === cls) || null; }
function billStatusLabel(row) {
  if (!row) return '';
  if (row.arrearsOnly) return `Tunggakan kelas lama ${rp(row.totalDue)}`;
  if (row.remaining <= 0) return 'Lunas';
  return `Sisa ${rp(row.remaining)}`;
}
// Label pilihan kelas di dropdown pembayaran: nama kelas + guru + jenis les +
// status tagihan bulan itu, supaya kelas yang sudah lunas terlihat jelas.
function classOptionLabel(e, row) {
  const teacher = esc((S.teachers.find(t => t.id === e.teacherId) || {}).name || '');
  const label = billStatusLabel(row);
  return `${e.class} · ${teacher} · ${TYPES[e.type]}${freqSuffix(e)}${label ? ' — ' + label : ''}`;
}
// Kelas pertama yang masih ada sisa tagihan (bukan kelas pertama saja) —
// dipakai sebagai pilihan otomatis supaya tidak terjebak di kelas yang
// sudah lunas (mis. murid 2 kelas yang kelas pertamanya sudah dibayar).
function firstUnpaidClass(st, rows) {
  const row = (rows || []).find(r => r.studentId === st.id && (r.remaining > 0 || (r.arrearsOnly && r.totalDue > 0)));
  return row ? row.class : null;
}
// Kelas yang bisa dibayar pada bulan tertentu: segmen yang berlaku bulan
// itu, tunggakan kelas lama (baris arrearsOnly), dan kelas terjadwal mulai
// bulan depan (bayar di muka). Kelas lama yang sudah lunas tidak tampil.
function payClassOptions(st, rows, month) {
  const out = [];
  const seen = new Set();
  const add = e => { if (e && !seen.has(e.class)) { seen.add(e.class); out.push(e); } };
  (rows || []).filter(r => r.studentId === st.id).forEach(r => add(enrForMonth(st, r.class, month)));
  currentEnrollments(st, month).forEach(add);
  openEnrollments(st).filter(e => e.since && e.since > month).forEach(add);
  return out;
}
// Pesan peringatan bila kelas yang dipilih sudah lunas untuk bulan itu:
// pembayaran akan menjadi kelebihan bayar (kredit bulan depan), bukan
// menutup kelas lain di bulan yang sama.
function paidClassWarning(row, month) {
  if (!row || row.remaining > 0) return '';
  return `Kelas ${esc(row.class)} sudah lunas untuk bulan ${month}. Pembayaran ini akan menjadi kelebihan bayar dan mengimbangi tagihan bulan depan, bukan kelas lain di bulan yang sama.`;
}
// Bukti Pembayaran (popup, seperti aplikasi asli): tampil setelah simpan
// berhasil; Cetak tetap memanggil window.print(), strukturnya di #modalBody.
async function showReceipt(receipt) {
  const body = openModal(`<div class="skel">Memuat kwitansi…</div>`);
  const j = await api(`/api/payments/${receipt}`);
  if (!j.ok) { body.innerHTML = `<div class="err">${esc(j.error || 'Pembayaran tidak ditemukan.')}</div>`; return; }
  const { payment: p, student: s, teacher: t, school, pair, group } = j;
  const groupTotal = group && group.length > 1 ? group.reduce((a, g) => a + g.amount, 0) : 0;
  const isGroup = !!(group && group.length > 1);
  // Header bukti gabungan menampilkan SEMUA nama murid (+ NIM) dan kelas
  // masing-masing murid; pembayaran tunggal tidak berubah.
  const headerNames = isGroup
    ? group.map(g => `${esc(g.studentName)} (${esc(g.studentNim)})`).join(' + ')
    : `${esc(s.name || '')} (${s.nim || ''})`;
  const headerClasses = isGroup
    ? group.map(g => `${esc(g.class)} · ${esc(g.studentName)}`).join(' | ')
    : `${p.class} · ${esc(t.name || '')}`;
  // Pesan "Bagikan ke WA": ringkasan bukti saja (tanpa data internal
  // gaji/pembagian) ke nomor HP murid pertama dalam gabungan.
  const waFirst = isGroup ? group[0] : null;
  const waStudent = waFirst
    ? (S.students.find(x => x.id === waFirst.studentId) || {})
    : s;
  const waPhone = waStudent.phone || waFirst?.studentPhone || s.phone || '';
  const waLines = (isGroup ? group : [{ studentName: s.name, studentNim: s.nim, class: p.class, amount: p.amount, receipt: p.receipt }])
    .map(g => `- ${g.studentName} (${g.studentNim}) · ${g.class} · ${rp(g.amount)} (${g.receipt})`).join('\n');
  const waMsg = `Halo, berikut bukti pembayaran Synonym Music Course:\n${waLines}\nPeriode: ${p.period}${p.groupCode ? `\nKode gabungan: ${p.groupCode}` : ''}\nTotal: ${rp(isGroup ? groupTotal : p.amount)}\nTerima kasih.`;
  body.innerHTML = `<div class="receipt doc">
    ${docHeaderHTML(school.logoDokumen, school.schoolName, docContact(school.address, school.whatsapp, school.email), 'Bukti Pembayaran' + (isGroup ? ' Gabungan' : ''), `${p.receipt} · ${p.date} · DEMO`)}
    <div class="kv"><span>No. Kwitansi</span><b>${p.receipt}</b></div>
    <div class="kv"><span>Murid</span><b>${headerNames}</b></div>
    <div class="kv"><span>Kelas</span><b>${headerClasses}</b></div>
    ${!isGroup && freqOf(p) === 2 ? `<div class="kv"><span>Frekuensi</span><b>Seminggu 2 kali</b></div>` : ''}
    <div class="kv"><span>Periode</span><b>${p.period}</b></div>
    <div class="kv"><span>Tanggal bayar</span><b>${p.date}</b></div>
    <div class="kv"><span>Metode</span><b>${p.method}</b></div>
    ${p.groupCode ? `<div class="kv"><span>Kode gabungan</span><b>${p.groupCode}</b></div>` : ''}
    ${pair ? `<div class="kv"><span>Pembayaran dobel</span><b>Bulan depan: ${pair.receipt} (${pair.period}) — ${rp(pair.amount)}</b></div>` : ''}
    <div class="doc-total"><span>Jumlah</span><b>${rp(p.amount)}</b></div>
    ${group && group.length > 1 ? `<div class="doc-sec">Semua baris gabungan (${p.groupCode})</div>
    ${group.map(g => `<div class="grp-row"><div class="grp-name">${esc(g.studentName)} (${g.studentNim}) · ${g.class}${freqSuffix(g)}</div><div class="grp-sub"><span class="muted">${esc(g.teacherName)}</span><b>${rp(g.amount)}</b></div><div class="muted" style="font-size:12px">Kwitansi ${g.receipt} · ${g.date}${g.receipt === p.receipt ? ' · (kwitansi ini)' : ''}</div></div>`).join('')}
    <div class="doc-total"><span>Total gabungan</span><b>${rp(groupTotal)}</b></div>` : ''}
    <div class="doc-foot">Terima kasih atas pembayarannya.</div>
    <div style="text-align:center;margin-top:14px" class="noprint"><button class="btn" id="receiptPrint">Cetak / Simpan PDF</button> <button class="btn ghost" id="receiptPng">Unduh PNG</button>${waPhone ? ` <a class="btn ghost" id="receiptWa" target="_blank" href="${waLink(waPhone, waMsg)}">Bagikan ke WA</a>` : ''}${pair ? ` <button class="btn ghost" id="receiptPair">Kwitansi Bulan Depan (${pair.period})</button>` : ''}${group && group.length > 1 ? group.filter(g => g.receipt !== p.receipt).map(g => ` <button class="btn ghost" data-grpreceipt="${g.receipt}">Kwitansi ${esc(g.studentName)}</button>`).join('') : ''} <button class="btn ghost" id="receiptClose">Tutup</button></div>
  </div>`;
  body.querySelector('#receiptPrint').onclick = () => window.print();
  body.querySelector('#receiptPng').onclick = () => drawReceiptPNG(p, s, t, school, group);
  if (pair) body.querySelector('#receiptPair').onclick = () => showReceipt(pair.receipt);
  body.querySelectorAll('[data-grpreceipt]').forEach(b => b.onclick = () => showReceipt(b.dataset.grpreceipt));
  body.querySelector('#receiptClose').onclick = () => closeModal();
}
// Gambar kwitansi ke PNG berbentuk nota rapi (kepala di tengah, garis
// pembatas, label kiri nilai kanan, total menonjol) — sama seperti popup.
function drawReceiptPNG(p, s, t, school, group) {
  const isGroup = !!(group && group.length > 1);
  const rows = [
    { label: 'No. Kwitansi', value: p.receipt },
    { label: 'Murid', value: isGroup ? group.map(g => `${g.studentName} (${g.studentNim})`).join(' + ') : `${s.name || ''} (${s.nim || ''})` },
    { label: 'Kelas', value: isGroup ? group.map(g => `${g.class} · ${g.studentName}`).join(' | ') : `${p.class} · ${t.name || ''}` },
    ...(!isGroup && freqOf(p) === 2 ? [{ label: 'Frekuensi', value: 'Seminggu 2 kali' }] : []),
    { label: 'Periode', value: p.period },
    { label: 'Tanggal bayar', value: p.date },
    { label: 'Metode', value: p.method },
  ];
  if (p.groupCode) rows.push({ label: 'Kode gabungan', value: p.groupCode });
  rows.push({ total: true, label: 'Jumlah', value: rp(p.amount) });
  if (isGroup) {
    rows.push({ section: `Semua baris gabungan (${p.groupCode})` });
    group.forEach(g => {
      rows.push({ label: `${g.studentName} (${g.studentNim}) · ${g.class}${freqSuffix(g)}`, value: rp(g.amount) });
      rows.push({ note: `${g.teacherName} · Kwitansi ${g.receipt} · ${g.date}` });
    });
    rows.push({ total: true, label: 'Total gabungan', value: rp(group.reduce((a, g) => a + g.amount, 0)) });
  }
  drawDocPNG({
    logo: school.logoDokumen || 'logo-dokumen.svg?v=26',
    schoolName: school.schoolName,
    contact: docContact(school.address, school.whatsapp, school.email),
    title: isGroup ? 'Bukti Pembayaran Gabungan' : 'Bukti Pembayaran',
    subtitle: `${p.receipt} · ${p.date} · DEMO`,
    rows, footer: 'Terima kasih atas pembayarannya.',
  }, `kwitansi-${p.receipt}.png`);
}
// Pembuat PNG dokumen nota bersama (Bukti Pembayaran & Slip Gaji).
// doc.rows: {label,value} | {section} | {note} | {total,label,value}.
function drawDocPNG(doc, filename) {
  const W = 720, pad = 44, innerW = W - pad * 2;
  const meas = document.createElement('canvas').getContext('2d');
  const wrap = (text, font, maxW) => {
    meas.font = font;
    const words = String(text == null ? '' : text).split(/\s+/).filter(Boolean);
    if (!words.length) return [''];
    const lines = []; let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      if (meas.measureText(cur + ' ' + words[i]).width <= maxW) cur += ' ' + words[i];
      else { lines.push(cur); cur = words[i]; }
    }
    lines.push(cur);
    return lines;
  };
  const F = {
    school: '800 24px system-ui, sans-serif',
    contact: '400 14px system-ui, sans-serif',
    title: '800 19px system-ui, sans-serif',
    sub: '400 14px system-ui, sans-serif',
    label: '400 16px system-ui, sans-serif',
    value: '700 16px system-ui, sans-serif',
    section: '800 13px system-ui, sans-serif',
    note: '400 13px system-ui, sans-serif',
    total: '800 20px system-ui, sans-serif',
    footer: '400 14px system-ui, sans-serif',
  };
  const render = (logoImg) => {
    // ---- hitung tinggi ----
    let y = pad;
    const logoH = logoImg ? 64 : 0;
    y += logoH + (logoImg ? 10 : 0);
    const schoolLines = wrap(doc.schoolName, F.school, innerW);
    y += schoolLines.length * 30;
    const contactLines = doc.contact ? wrap(doc.contact, F.contact, innerW) : [];
    y += contactLines.length * 20;
    y += 16; // garis ganda
    y += 28; // judul
    y += 24; // subjudul
    const laid = doc.rows.map(r => {
      if (r.section) return { r, h: 34 };
      if (r.note) { const ls = wrap(r.note, F.note, innerW); return { r, ls, h: ls.length * 19 + 8 }; }
      if (r.total) return { r, h: 46 };
      const ll = wrap(r.label, F.label, innerW * 0.52);
      const vl = wrap(r.value, F.value, innerW * 0.44);
      return { r, ll, vl, h: Math.max(ll.length, vl.length) * 22 + 14 };
    });
    y += laid.reduce((a, x) => a + x.h, 0);
    y += 18 + 22 + pad; // garis kaki + footer + pad bawah
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = Math.ceil(y);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, canvas.height);
    ctx.textBaseline = 'top';
    const ink = '#141a38', mut = '#6b7194', line = '#d9d6ee', accent = '#6d5df6';
    let cy = pad;
    if (logoImg) {
      const h = 64, w = Math.min(300, Math.max(1, Math.round(logoImg.width * h / logoImg.height)));
      const hh = Math.round(h * w / Math.max(1, Math.round(logoImg.width * h / logoImg.height)));
      ctx.drawImage(logoImg, (W - w) / 2, cy + (64 - hh) / 2, w, hh);
      cy += logoH + 10;
    }
    ctx.textAlign = 'center'; ctx.fillStyle = ink; ctx.font = F.school;
    schoolLines.forEach(l => { ctx.fillText(l, W / 2, cy); cy += 30; });
    ctx.fillStyle = mut; ctx.font = F.contact;
    contactLines.forEach(l => { ctx.fillText(l, W / 2, cy); cy += 20; });
    cy += 8;
    ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(pad, cy); ctx.lineTo(W - pad, cy); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, cy + 5); ctx.lineTo(W - pad, cy + 5); ctx.stroke();
    cy += 16;
    ctx.fillStyle = ink; ctx.font = F.title;
    try { ctx.letterSpacing = '3px'; } catch { /* abaikan */ }
    ctx.fillText(doc.title.toUpperCase(), W / 2, cy);
    try { ctx.letterSpacing = '0px'; } catch { /* abaikan */ }
    cy += 28;
    ctx.fillStyle = mut; ctx.font = F.sub;
    ctx.fillText(doc.subtitle, W / 2, cy);
    cy += 24;
    const dashed = (yy) => {
      ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(pad, yy); ctx.lineTo(W - pad, yy); ctx.stroke();
      ctx.setLineDash([]);
    };
    laid.forEach(({ r, ll, vl, ls, h }) => {
      if (r.section) {
        ctx.textAlign = 'left'; ctx.fillStyle = '#5a48e0'; ctx.font = F.section;
        ctx.fillText(r.section.toUpperCase(), pad, cy + 12);
        ctx.strokeStyle = line; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(pad, cy + 32); ctx.lineTo(W - pad, cy + 32); ctx.stroke();
      } else if (r.note) {
        ctx.textAlign = 'left'; ctx.fillStyle = mut; ctx.font = F.note;
        ls.forEach((l, i) => ctx.fillText(l, pad, cy + 2 + i * 19));
        dashed(cy + h - 4);
      } else if (r.total) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pad, cy + 6); ctx.lineTo(W - pad, cy + 6); ctx.stroke();
        ctx.font = F.total; ctx.fillStyle = ink;
        ctx.textAlign = 'left'; ctx.fillText(r.label, pad, cy + 16);
        ctx.textAlign = 'right'; ctx.fillText(r.value, W - pad, cy + 16);
      } else {
        ctx.font = F.label; ctx.fillStyle = mut; ctx.textAlign = 'left';
        ll.forEach((l, i) => ctx.fillText(l, pad, cy + 7 + i * 22));
        ctx.font = F.value; ctx.fillStyle = ink; ctx.textAlign = 'right';
        vl.forEach((l, i) => ctx.fillText(l, W - pad, cy + 7 + i * 22));
        dashed(cy + h - 4);
      }
      cy += h;
    });
    cy += 10;
    dashed(cy);
    ctx.textAlign = 'center'; ctx.fillStyle = mut; ctx.font = F.footer;
    ctx.fillText(doc.footer || '', W / 2, cy + 12);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = filename;
    a.click();
  };
  if (doc.logo) {
    const img = new Image();
    img.onload = () => render(img);
    img.onerror = () => render(null);
    img.src = doc.logo;
  } else render(null);
}
// Form ubah pembayaran (popup, seperti aplikasi asli; di tab Riwayat):
// kelas divalidasi server terhadap pendaftaran murid; nomor kwitansi tidak berubah.
async function showPaymentEdit(id) {
  const j = await api(`/api/payments/${id}`);
  if (!j.ok) return alert(j.error);
  const { payment: p, student: s } = j;
  const enrs = (s.enrollments || []);
  // Label status tagihan pada pilihan kelas + peringatan bila kelas yang
  // dipilih sudah lunas untuk periode pembayaran ini (sama seperti form Catat).
  const epRows = await billingRowsFor(p.period);
  const epWarn = () => {
    const el = body.querySelector('#epClassWarn');
    if (!el) return;
    const msg = paidClassWarning(billRowFor(epRows, s.id, body.querySelector('#epClass').value), p.period);
    el.innerHTML = msg ? `<div class="err">${msg}</div>` : '';
  };
  const body = openModal(`<h3>Ubah Pembayaran ${p.receipt}</h3>
    <p class="muted">Nomor kwitansi tidak berubah. Kelas hanya bisa diganti ke kelas yang diikuti ${esc(s.name || '')}.</p>
    <div class="row">
      <div><label>Kelas</label><select id="epClass">${enrs.map(e => `<option value="${e.class}" ${e.class === p.class ? 'selected' : ''}>${classOptionLabel(e, billRowFor(epRows, s.id, e.class))}</option>`).join('')}</select></div>
      <div><label>Nominal (Rp)</label><input id="epAmount" type="number" min="0" value="${p.amount}"></div>
      <div><label>Metode</label><select id="epMethod"><option value="tunai" ${p.method === 'tunai' ? 'selected' : ''}>Tunai</option><option value="transfer" ${p.method === 'transfer' ? 'selected' : ''}>Transfer</option><option value="qris" ${p.method === 'qris' ? 'selected' : ''}>QRIS</option></select></div>
      <div><label>Tanggal</label><input id="epDate" type="date" value="${p.date}"></div>
    </div>
    <div id="epClassWarn" style="margin-top:8px"></div>
    <label>Catatan</label><input id="epNote" value="${esc(p.note || '')}">
    <div style="margin-top:14px" class="row"><button class="btn" id="epSave">Simpan Perubahan</button><button class="btn ghost" id="epCancel">Batal</button></div>
    <div id="epErr"></div>`, { wide: true });
  body.querySelector('#epClass').onchange = epWarn;
  epWarn();
  body.querySelector('#epCancel').onclick = () => closeModal();
  body.querySelector('#epSave').onclick = async () => {
    const r = await api(`/api/payments/${p.id}`, 'PUT', { class: body.querySelector('#epClass').value, amount: Number(body.querySelector('#epAmount').value), method: body.querySelector('#epMethod').value, date: body.querySelector('#epDate').value, note: body.querySelector('#epNote').value });
    if (!r.ok) return errBox(body.querySelector('#epErr'), r.error);
    clearBillCache();
    closeModal();
    if (S.payTab === 'riwayat') renderBayar();
  };
}
// Detail Pembayaran (popup lebar, seperti aplikasi asli).
async function showPaymentDetail(receipt) {
  const body = openModal(`<div class="skel">Memuat detail pembayaran…</div>`, { wide: true });
  const j = await api(`/api/payments/${receipt}`);
  if (!j.ok) { body.innerHTML = `<div class="err">${esc(j.error || 'Pembayaran tidak ditemukan.')}</div>`; return; }
  const { payment: p, student: s, teacher: t, viaTeacher: vt, group } = j;
  const wallet = (p.viaTeacherId && p.viaDestination === 'guru') ? 'Dipegang guru (tidak masuk kas)' : (p.method === 'tunai' ? 'Kas Tunai' : 'Rekening');
  body.innerHTML = `<h3>Detail Pembayaran ${p.receipt}</h3>
    <div class="kv"><span>Murid</span><b>${esc(s.name || '')} (${s.nim || ''})</b></div>
    <div class="kv"><span>Kelas</span><b>${p.class} · ${esc(t.name || '')}</b></div>
    ${freqOf(p) === 2 ? `<div class="kv"><span>Frekuensi</span><b>Seminggu 2 kali</b></div>` : ''}
    <div class="kv"><span>Nominal</span><b>${rp(p.amount)}</b></div>
    <div class="kv"><span>Metode</span><b>${p.method}</b></div>
    <div class="kv"><span>Masuk ke</span><b>${wallet}</b></div>
    <div class="kv"><span>Tanggal</span><b>${p.date}</b></div>
    <div class="kv"><span>Periode</span><b>${p.period}</b></div>
    ${p.groupCode ? `<div class="kv"><span>Kode gabungan</span><b>${p.groupCode}</b></div>` : ''}
    ${group && group.length > 1 ? `<h4 style="margin-top:14px">Semua baris gabungan (${p.groupCode})</h4>
    ${group.map(g => `<div class="grp-row"><div class="grp-name">${esc(g.studentName)} (${g.studentNim}) · ${g.class}${freqSuffix(g)}</div><div class="grp-sub"><span class="muted">${esc(g.teacherName)}</span><b>${rp(g.amount)}</b></div><div class="muted" style="font-size:12px">Kwitansi ${g.receipt} · ${g.date}${g.receipt === p.receipt ? ' · (pembayaran ini)' : ''}</div></div>`).join('')}
    <div class="kv"><span>Total gabungan</span><b>${rp(group.reduce((a, g) => a + g.amount, 0))}</b></div>` : ''}
    ${p.viaTeacherId ? `<div class="kv"><span>Dibayar lewat guru</span><b>${esc(vt ? vt.name : '')}</b></div>
    <div class="kv"><span>Uang masuk ke</span><b>${p.viaDestination === 'guru' ? 'Guru (tidak masuk kas)' : 'Admin (masuk kas)'}</b></div>
    ${p.viaDestination === 'guru' ? `<div class="kv"><span>Bagian guru (sudah diterima)</span><b>${rp(p.viaTeacherShare || 0)}</b></div><div class="kv"><span>Bagian SMC (potongan gaji)</span><b>${rp(p.viaSchoolShare || 0)}</b></div>` : ''}` : ''}
    <h4 style="margin-top:14px">Lampiran bukti transfer/QRIS (khusus admin)</h4>
    <div id="detProof"></div>
    <div style="margin-top:14px" class="row"><button class="btn" id="detEdit">Ubah</button><button class="btn ghost" id="detClose">Tutup</button></div>`;
  const drawProof = () => {
    const host = body.querySelector('#detProof');
    if (!host) return; // Popup sudah ditutup — jangan sentuh DOM yang hilang.
    host.innerHTML = p.proof
      ? `<a href="${p.proof}" target="_blank"><img class="proofthumb" src="${p.proof}" alt="Bukti transfer"></a><br><a class="btn ghost small" href="${p.proof}" download="bukti-${p.receipt}.jpg">Unduh Bukti</a> <button class="btn ghost small" id="detProofDel">Hapus lampiran</button>`
      : `<p class="muted">Tidak ada lampiran. ${p.method === 'tunai' ? '(Lampiran hanya untuk Transfer/QRIS.)' : ''}</p>
      <div class="row"><button type="button" class="btn ghost small" id="detProofAdd">Tambah Lampiran</button><input type="file" id="detProofIn" accept="image/*" style="display:none"></div>`;
    const del = body.querySelector('#detProofDel');
    if (del) del.onclick = async () => {
      if (!confirm('Hapus lampiran ini?')) return;
      const r = await api(`/api/payments/${p.receipt}`, 'PUT', { proof: null });
      if (r.ok) { p.proof = null; drawProof(); }
    };
    const add = body.querySelector('#detProofAdd');
    if (add) {
      add.onclick = () => body.querySelector('#detProofIn').click();
      body.querySelector('#detProofIn').onchange = async e => {
        const f = e.target.files[0];
        if (!f) return;
        const proof = await fileToProof(f);
        const r = await api(`/api/payments/${p.receipt}`, 'PUT', { proof });
        if (!r.ok) return alert(r.error);
        p.proof = proof;
        drawProof();
      };
    }
  };
  drawProof();
  body.querySelector('#detClose').onclick = () => closeModal();
  body.querySelector('#detEdit').onclick = () => showPaymentEdit(p.id);
}

// ---------- Slip Gaji (detail, cetak, PNG, WA) ----------
// Slip tampil sebagai popup lebar (seperti aplikasi asli). Dokumen slip
// (#slipDoc) tetap di dalam #modalBody; tombol Cetak tetap memanggil
// window.print() dengan class body print-slip (hanya #slipDoc tercetak —
// aturan @media print untuk modal sudah ada di style.css). closeModal()
// melepas class print-slip di semua jalur tutup.
// Kelompokkan rincian slip per kelas+jenis+tarif+bagian (satu baris per kelompok).
function groupSlipStudents(students) {
  const map = new Map();
  (students || []).forEach(s => {
    const k = [s.class, s.type, freqOf(s)].join('|');
    if (!map.has(k)) map.set(k, { class: s.class, type: s.type, freq: freqOf(s), tariff: 0, teacherAmount: 0, schoolAmount: 0, items: [] });
    const g = map.get(k);
    g.tariff += Number(s.tariff) || 0;
    g.teacherAmount += Number(s.teacherAmount) || 0;
    g.schoolAmount += Number(s.schoolAmount) || 0;
    g.items.push(s);
  });
  return [...map.values()];
}
async function showSlipDetail(id) {
  const body = openModal(`<div class="skel">Memuat slip gaji…</div>`, { wide: true });
  const j = await api(`/api/slips/${id}`);
  if (!j.ok) { body.innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
  const { slip, detail: d } = j;
  const groups = groupSlipStudents(d.students);
  // Keterangan sisa hutang: snapshot saat slip dibuat (debtRemainingAfter
  // dari server; null = slip lama yang tidak bisa dihitung pasti, tidak
  // ditampilkan). Tampil selalu bila masih ada sisa, termasuk potongan 0.
  const debtRem = typeof d.debtRemainingAfter === 'number' ? d.debtRemainingAfter : null;
  const debtRemItems = d.debtRemainingItems || [];
  const debtAllocatedIds = new Set((d.debtItems || []).map(x => x.debtId));
  const debtRestItems = debtRemItems.filter(x => !debtAllocatedIds.has(x.debtId));
  const debtRemTxt = debtRem === null ? '' : debtRem > 0 ? `sisa hutang belum lunas ${rp(debtRem)}` : 'sisa hutang Rp0 (lunas)';
  const debtTxt = (d.debtDeduction || 0) > 0
    ? ` Potongan hutang ${rp(d.debtDeduction)} (${(d.debtItems || []).map(x => x.note).join('; ')}), ${debtRemTxt || `sisa hutang ${rp((d.debtItems || [])[(d.debtItems || []).length - 1]?.remainingAfter || 0)}`}.`
    : debtRem > 0 ? ` Sisa hutang belum lunas ${rp(debtRem)} (${debtRemItems.map(x => `${x.note}, hutang ${x.date}`).join('; ')}) — bulan ini tidak dipotong.` : '';
  const debtDetailTxt = (d.debtDeduction || 0) > 0
    ? `Potongan hutang ${rp(d.debtDeduction)} (${(d.debtItems || []).map(x => `${x.note}, sisa hutang ${rp(x.remainingAfter)}`).join('; ')})\n${debtRemTxt ? `${debtRemTxt[0].toUpperCase() + debtRemTxt.slice(1)}${debtRestItems.length ? ` (termasuk ${debtRestItems.map(x => `${x.note}, hutang ${x.date}, sisa ${rp(x.remaining)}`).join('; ')})` : ''}\n` : ''}`
    : debtRem > 0 ? `Sisa hutang belum lunas ${rp(debtRem)} (${debtRemItems.map(x => `${x.note}, hutang ${x.date}, sisa ${rp(x.remaining)}`).join('; ')}) — bulan ini tidak dipotong\n` : '';
  const waMsg = `Slip Gaji ${slip.slipNo} periode ${d.period}: ${d.teacherName} menerima ${rp(d.slipAmount)}.${debtTxt} Sisa gaji ${rp(d.remaining)}. — ${d.schoolName}`;
  const waDetailMsg = `Slip Gaji ${slip.slipNo} periode ${d.period}: ${d.teacherName}${d.nig ? ` (${d.nig})` : ''}\nGaji dari pembayaran murid yang masuk bulan ini.\nRincian per kelas:\n${groups.map(g => `• ${g.class} · ${TYPES[g.type] || g.type}${freqSuffix(g)} — ${g.items.length} pembayaran masuk ${rp(g.tariff)}, bagian guru ${rp(g.teacherAmount)}`).join('\n')}\nDasar pembayaran masuk ${rp(d.basis)} · Gaji guru ${rp(d.salary)} · Bagian sekolah ${rp(d.schoolShare)}\n${debtDetailTxt}Total diterima (slip ini) ${rp(d.slipAmount)} · Sisa gaji ${rp(d.remaining)} — ${d.schoolName}`;
  body.innerHTML = `<div class="receipt doc" id="slipDoc" style="max-width:560px">
    ${docHeaderHTML(d.logo, d.schoolName, docContact(d.schoolAddress, d.schoolWhatsapp, d.schoolEmail), 'Slip Gaji', `${slip.slipNo} · Periode ${d.period}`)}
    <div class="kv"><span>No. Slip</span><b>${slip.slipNo}</b></div>
    <div class="kv"><span>Periode</span><b>${d.period}</b></div>
    <div class="kv"><span>Penerima</span><b>${esc(d.teacherName)}${d.nig ? ` (${d.nig})` : ''}</b></div>
    <div class="kv"><span>Metode</span><b>${slip.method}</b></div>
    <div class="kv"><span>Tanggal bayar</span><b>${slip.payDate}</b></div>
    ${(slip.transferFee || 0) > 0 ? `<div class="kv noprint"><span>Biaya Transfer (Rekening, biaya sekolah)</span><b>${rp(slip.transferFee)}</b></div>` : ''}
    <div class="doc-sec">Rincian per kelas</div>
    ${groups.length ? groups.map((g, gi) => `<div class="kv"><span>${esc(g.class)} · ${TYPES[g.type] || g.type}${freqSuffix(g)} — ${g.items.length} pembayaran</span><b>${rp(g.teacherAmount)}</b></div><div class="doc-note">Pembayaran masuk ${rp(g.tariff)} · bagian guru ${rp(g.teacherAmount)} · bagian SMC ${rp(g.schoolAmount)}</div><div style="margin:4px 0 8px"><button class="btn ghost small noprint" data-slipgrp="${gi}" data-count="${g.items.length}">Lihat rincian (${g.items.length} pembayaran)</button></div><div id="slipGrp${gi}" style="display:none">${g.items.map(s => `<div class="kv"><span>${esc(s.studentName)} · ${s.class} · ${TYPES[s.type] || s.type}${freqSuffix(s)}${s.billMonth ? ` · tagihan ${esc(s.billMonth)}` : ''}</span><b>${rp(s.teacherAmount)}</b></div><div class="doc-note">Pembayaran masuk ${rp(s.tariff)} · bagian guru ${rp(s.teacherAmount)} · bagian SMC ${rp(s.schoolAmount)}${s.shareNote ? ` · ${esc(s.shareNote)}` : ''}</div>`).join('')}</div>`).join('') : '<p class="muted">Tidak ada rincian pembayaran masuk (gaji admin, atau belum ada murid yang membayar bulan ini).</p>'}
    <div class="kv" style="margin-top:8px"><span>Dasar pembayaran masuk</span><b>${rp(d.basis)}</b></div>
    <div class="kv"><span>Gaji guru</span><b>${rp(d.salary)}</b></div>
    <div class="kv"><span>Bagian sekolah</span><b>${rp(d.schoolShare)}</b></div>
    <div class="doc-sec">Potongan</div>
    <div class="kv"><span>Sudah diterima lewat murid</span><b>− ${rp(d.viaReceived)}</b></div>
    <div class="kv"><span>Potongan bagian SMC</span><b>− ${rp(d.smcDeduction)}</b></div>
    ${(d.debtItems || []).map(x => `<div class="kv"><span>Potongan hutang — ${esc(x.note)}</span><b>− ${rp(x.amount)}</b></div><div class="doc-note">Hutang tanggal ${esc(x.date || '-')} · sisa hutang setelah potongan ${rp(x.remainingAfter)} · ${x.sourceWallet ? `hutang diambil dari ${x.sourceWallet === 'tunai' ? 'Kas Tunai' : 'Rekening'} SMC, potongan kembali ke dompet itu` : 'potongan tidak masuk kas SMC'}</div>`).join('')}
    ${debtRem !== null && debtRem > 0 ? `<div class="kv"><span>Sisa hutang belum lunas</span><b>${rp(debtRem)}</b></div>${((d.debtDeduction || 0) > 0 ? debtRestItems : debtRemItems).map(x => `<div class="doc-note">${esc(x.note)} · hutang tanggal ${esc(x.date || '-')} · sisa ${rp(x.remaining)} · ${x.sourceWallet ? `uang masih di owner (diambil dari ${x.sourceWallet === 'tunai' ? 'Kas Tunai' : 'Rekening'} SMC)` : 'tidak masuk kas SMC'}</div>`).join('')}${(d.debtDeduction || 0) > 0 ? '' : '<div class="doc-note">Bulan ini tidak dipotong.</div>'}` : ''}
    ${debtRem === 0 && (d.debtDeduction || 0) > 0 ? '<div class="kv"><span>Sisa hutang</span><b>Rp0 · Lunas</b></div>' : ''}
    <div class="kv"><span>Slip lain bulan yang sama</span><b>− ${rp(d.otherSlipsTotal)}</b></div>
    <div class="doc-total"><span>Total diterima bersih (slip ini)</span><b>${rp(d.slipAmount)}</b></div>
    <div class="kv"><span>Total diterima (semua slip)</span><b>${rp(d.totalReceived)}</b></div>
    <div class="doc-total"><span>Sisa gaji</span><b>${rp(d.remaining)}</b></div>
    <div class="doc-foot">Terima kasih atas kerja samanya.</div>
    <div style="text-align:center;margin-top:14px" class="noprint">
      <button class="btn" id="slipPrint">Cetak / Simpan PDF</button>
      <button class="btn ghost" id="slipPng">Unduh PNG</button>
      <button class="btn ghost" id="slipXlsx">Unduh Rincian (Excel)</button>
      ${d.teacherPhone ? `<a class="btn ghost" target="_blank" href="${waLink(d.teacherPhone, waMsg)}">Kirim WA</a>` : ''}
      ${groups.length && d.teacherPhone ? `<a class="btn ghost" target="_blank" href="${waLink(d.teacherPhone, waDetailMsg)}">Kirim Rincian via WA</a>` : ''}
      <button class="btn ghost" id="slipClose">Tutup</button>
    </div>
  </div>`;
  document.body.classList.add('print-slip');
  body.querySelector('#slipPrint').onclick = () => window.print();
  body.querySelector('#slipPng').onclick = () => drawSlipPNG(d, slip);
  body.querySelectorAll('[data-slipgrp]').forEach(b => b.onclick = () => {
    const el = body.querySelector('#slipGrp' + b.dataset.slipgrp);
    const open = el.style.display !== 'none';
    el.style.display = open ? 'none' : 'block';
    b.textContent = open ? `Lihat rincian (${b.dataset.count} murid)` : 'Tutup rincian';
  });
  const xlsxBtn = body.querySelector('#slipXlsx');
  if (xlsxBtn) xlsxBtn.onclick = () => downloadFile(`/api/slips/${slip.id}/detail.xlsx`, `rincian-${slip.slipNo}.xlsx`);
  body.querySelector('#slipClose').onclick = () => closeModal();
}
// Gambar slip gaji ke PNG berbentuk nota rapi (sama seperti popup).
// Biaya admin/bunga TIDAK ikut (aturan noprint yang sudah ada).
function drawSlipPNG(d, slip) {
  const rows = [
    { label: 'No. Slip', value: slip.slipNo },
    { label: 'Periode', value: d.period },
    { label: 'Penerima', value: d.teacherName + (d.nig ? ` (${d.nig})` : '') },
    { label: 'Metode', value: slip.method },
    { label: 'Tanggal bayar', value: slip.payDate },
    { section: 'Rincian per kelas' },
  ];
  const pgroups = groupSlipStudents(d.students);
  if (pgroups.length) {
    pgroups.forEach(g => {
      rows.push({ label: `${g.class} · ${TYPES[g.type] || g.type}${freqSuffix(g)} — ${g.items.length} pembayaran`, value: rp(g.teacherAmount) });
      rows.push({ note: `Pembayaran masuk ${rp(g.tariff)} · bagian guru ${rp(g.teacherAmount)} · bagian SMC ${rp(g.schoolAmount)}` });
    });
  } else rows.push({ note: 'Tidak ada rincian pembayaran masuk (gaji admin).' });
  rows.push(
    { label: 'Dasar pembayaran masuk', value: rp(d.basis) },
    { label: 'Gaji guru', value: rp(d.salary) },
    { label: 'Bagian sekolah', value: rp(d.schoolShare) },
    { section: 'Potongan' },
    { label: 'Sudah diterima lewat murid', value: '− ' + rp(d.viaReceived) },
    { label: 'Potongan bagian SMC', value: '− ' + rp(d.smcDeduction) },
    ...(d.debtItems || []).flatMap(x => [{ label: `Potongan hutang — ${x.note}`, value: '− ' + rp(x.amount) }, { note: `Hutang tanggal ${x.date || '-'} · sisa hutang ${rp(x.remainingAfter)} · ${x.sourceWallet ? `diambil dari ${x.sourceWallet === 'tunai' ? 'Kas Tunai' : 'Rekening'} SMC, potongan kembali ke dompet itu` : 'tidak masuk kas SMC'}` }]),
    ...(typeof d.debtRemainingAfter === 'number' && d.debtRemainingAfter > 0 ? [
      { label: 'Sisa hutang belum lunas', value: rp(d.debtRemainingAfter) },
      ...((d.debtRemainingItems || []).filter(x => !(d.debtItems || []).some(i => i.debtId === x.debtId) || !(d.debtDeduction > 0))
        .map(x => ({ note: `${x.note} · hutang tanggal ${x.date || '-'} · sisa ${rp(x.remaining)} · ${x.sourceWallet ? `uang masih di owner (diambil dari ${x.sourceWallet === 'tunai' ? 'Kas Tunai' : 'Rekening'} SMC)` : 'tidak masuk kas SMC'}` }))),
      ...((d.debtDeduction || 0) > 0 ? [] : [{ note: 'Bulan ini tidak dipotong.' }]),
    ] : []),
    ...(d.debtRemainingAfter === 0 && (d.debtDeduction || 0) > 0 ? [{ label: 'Sisa hutang', value: 'Rp0 · Lunas' }] : []),
    { label: 'Slip lain bulan yang sama', value: '− ' + rp(d.otherSlipsTotal) },
    { total: true, label: 'Total diterima bersih (slip ini)', value: rp(d.slipAmount) },
    { label: 'Total diterima (semua slip)', value: rp(d.totalReceived) },
    { total: true, label: 'Sisa gaji', value: rp(d.remaining) },
  );
  drawDocPNG({
    logo: d.logo || 'logo-dokumen.svg?v=26',
    schoolName: d.schoolName,
    contact: docContact(d.schoolAddress, d.schoolWhatsapp, d.schoolEmail),
    title: 'Slip Gaji',
    subtitle: `${slip.slipNo} · Periode ${d.period}`,
    rows, footer: 'Terima kasih atas kerja samanya.',
  }, `slip-${slip.slipNo}.png`);
}

// ---------- Broadcast ----------
const BC_TEMPLATES = [
  { title: 'Pengumuman Libur', message: 'Halo, Synonym Music Course libur pada [tanggal] karena [alasan]. Jadwal les yang jatuh pada hari itu dihitung kepakai dari jatah pertemuan bulan ini. Terima kasih.' },
  { title: 'Perubahan Jadwal Les', message: 'Halo, ada perubahan jadwal les [kelas] pada [tanggal] menjadi pukul [jam]. Mohon konfirmasinya. Terima kasih.' },
  { title: 'Pengingat Pembayaran', message: 'Halo, ini pengingat pembayaran les bulan [bulan] sebesar [nominal]. Mohon segera dibayarkan. Terima kasih — Synonym Music Course.' },
];
async function renderBroadcast() {
  const m = $('#main');
  m.innerHTML = `<h2>Broadcast</h2>
    <div class="card"><div class="row" style="justify-content:space-between;align-items:center">
      <div><h3 style="margin:0">Broadcast</h3><p class="muted" style="margin:4px 0 0">Pengumuman dikirim lewat WhatsApp per murid (tombol wa.me di detail), bukan kirim massal otomatis dari server.</p></div>
      <div style="flex:0"><button class="btn" id="bcOpenBtn">+ Buat Broadcast</button></div>
    </div></div>
    <div id="bcList"></div>`;
  $('#bcOpenBtn').onclick = () => openBroadcastForm();
  // Form Buat Broadcast (popup, seperti aplikasi asli).
  function openBroadcastForm() {
    openModal(`<h3>Buat Broadcast</h3>
      <p class="muted">Pengumuman dikirim lewat WhatsApp per murid (tombol wa.me di detail), bukan kirim massal otomatis dari server.</p>
      <label>Contoh siap pakai</label>
      <div class="row">${BC_TEMPLATES.map((t, i) => `<button class="btn ghost small" data-tpl="${i}">${t.title}</button>`).join('')}</div>
      <label>Judul</label><input id="bcTitle">
      <label>Isi pengumuman</label><textarea id="bcMsg" rows="4"></textarea>
      <div class="card" style="background:#f8fafc;margin-top:10px"><b>Pratinjau pesan</b><div id="bcPreview" style="margin-top:6px;white-space:pre-wrap;overflow-wrap:anywhere"></div></div>
      <label>Penerima</label>
      <label><input type="radio" name="bcScope" value="all" checked style="width:auto"> Semua murid aktif</label>
      <label><input type="radio" name="bcScope" value="class" style="width:auto"> Satu kelas</label>
      <label><input type="radio" name="bcScope" value="teacher" style="width:auto"> Satu guru (semua murid yang diajar guru itu)</label>
      <label><input type="radio" name="bcScope" value="manual" style="width:auto"> Pilih manual</label>
      <div id="bcClassBox" style="display:none"><label>Kelas</label><select id="bcClass">${CLASSES.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div id="bcTeacherBox" style="display:none"><label>Guru</label><select id="bcTeacher">${S.teachers.map(t => `<option value="${t.id}">${esc(t.name)} (${t.nig}) — ${esc((t.classes || []).join(', '))}</option>`).join('')}</select>
        <p class="muted" style="margin-top:6px">Penerima adalah seluruh murid yang diajar guru ini (semua kelas yang diajarnya, masing-masing satu kali). Pesan tidak dikirim ke guru itu sendiri.</p>
        <div id="bcTeacherPreview" style="margin-top:8px"></div>
      </div>
      <div id="bcManualBox" style="display:none">
        <label>Cari nama / NIM</label><input id="bcQ" placeholder="mis. Alya">
        <div id="bcManualList" style="max-height:220px;overflow:auto;margin-top:8px"></div>
      </div>
      <div style="margin-top:14px" class="row"><button class="btn" id="bcCreate">Buat Broadcast</button><button class="btn ghost" id="bcCancel">Batal</button></div>
      <div id="bcErr"></div>`);
    const syncPreview = () => {
      const t = $('#bcTitle').value.trim();
      const msg = $('#bcMsg').value;
      $('#bcPreview').innerHTML = (t || msg) ? `${t ? `<b>${esc(t)}</b><br>` : ''}${msg ? esc(msg) : '<span class="muted">(isi pengumuman masih kosong)</span>'}` : '<span class="muted">(isi pengumuman masih kosong)</span>';
    };
    $('#bcTitle').oninput = syncPreview;
    $('#bcMsg').oninput = syncPreview;
    syncPreview();
    document.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => {
      $('#bcTitle').value = BC_TEMPLATES[b.dataset.tpl].title;
      $('#bcMsg').value = BC_TEMPLATES[b.dataset.tpl].message;
      syncPreview();
    });
    const syncScope = () => {
      const v = document.querySelector('input[name="bcScope"]:checked').value;
      $('#bcClassBox').style.display = v === 'class' ? 'block' : 'none';
      $('#bcTeacherBox').style.display = v === 'teacher' ? 'block' : 'none';
      $('#bcManualBox').style.display = v === 'manual' ? 'block' : 'none';
      if (v === 'manual') drawManual();
      if (v === 'teacher') drawTeacherPreview();
    };
    document.querySelectorAll('input[name="bcScope"]').forEach(r => r.onchange = syncScope);
    // Pratinjau penerima "Satu Guru": seluruh murid aktif yang diajar guru
    // itu (dedup — murid multi-kelas yang diajar guru itu muncul sekali).
    const teacherRecipients = () => {
      const tid = $('#bcTeacher').value;
      return S.students.filter(s => s.active && currentEnrollments(s).some(e => e.teacherId === tid));
    };
    const drawTeacherPreview = () => {
      const list = teacherRecipients();
      const tid = $('#bcTeacher').value;
      $('#bcTeacherPreview').innerHTML = list.length
        ? `<p class="muted" style="margin:0 0 6px">${list.length} murid akan menerima broadcast ini:</p>` + list.map(s => {
          const classes = s.enrollments.filter(e => e.teacherId === tid).map(e => e.class).join(', ');
          return `<span class="chip">${esc(s.name)} (${s.nim}) · ${classes}</span>`;
        }).join('')
        : '<p class="muted">Guru ini belum mengajar murid aktif.</p>';
    };
    $('#bcTeacher').onchange = drawTeacherPreview;
    const drawManual = () => {
      const q = ($('#bcQ').value || '').trim().toLowerCase();
      const list = S.students.filter(s => s.active && matchPerson(q, s.name, s.nim, s.phone, s.nickname));
      $('#bcManualList').innerHTML = list.map(s => `<label style="display:block;font-size:14px;color:var(--ink)"><input type="checkbox" class="bc-pick" value="${s.id}" style="width:auto"> ${esc(s.name)} (${s.nim})</label>`).join('') || '<p class="muted">Tidak ada murid yang cocok.</p>';
    };
    $('#bcQ').oninput = drawManual;
    $('#bcCancel').onclick = () => closeModal();
    $('#bcCreate').onclick = async () => {
      const scope = document.querySelector('input[name="bcScope"]:checked').value;
      const payload = { title: $('#bcTitle').value, message: $('#bcMsg').value, scope };
      if (scope === 'class') payload.className = $('#bcClass').value;
      if (scope === 'teacher') payload.teacherId = $('#bcTeacher').value;
      if (scope === 'manual') payload.studentIds = [...document.querySelectorAll('.bc-pick:checked')].map(x => x.value);
      const j = await api('/api/broadcasts', 'POST', payload);
      if (!j.ok) return errBox($('#bcErr'), j.error);
      closeModal();
      loadList();
    };
  }
  // Detail/riwayat broadcast (popup lebar, seperti aplikasi asli).
  async function showBroadcastDetail(id) {
    const body = openModal(`<div class="skel">Memuat detail broadcast…</div>`, { wide: true });
    const j = await api('/api/broadcasts');
    if (!j.ok) { body.innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    const b = j.broadcasts.find(x => String(x.id) === String(id));
    if (!b) { body.innerHTML = `<div class="err">Broadcast tidak ditemukan.</div>`; return; }
    const sent = b.recipients.filter(r => r.sent).length;
    body.innerHTML = `<h3>${esc(b.title)} <span class="badge">${b.code}</span></h3>
      <p class="muted">${b.createdAt} · Terkirim ${sent}/${b.recipients.length}</p>
      <p>${expandableText(b.message)}</p>
      <table><tr><th>Penerima</th><th>No HP</th><th></th></tr>
      ${b.recipients.map(r => {
        const valid = waNumber(r.phone).length >= 10;
        return `<tr><td>${esc(r.studentName)}<br><span class="muted">${r.nim}</span></td><td>${valid ? esc(r.phone) : '<span class="badge red">Tidak bisa dikirimi</span>'}</td><td>
          ${valid ? `<a class="btn ghost small" target="_blank" href="${waLink(r.phone, b.message)}">WhatsApp</a> ` : ''}
          ${r.sent ? '<span class="badge">Terkirim</span>' : `<button class="btn ghost small" data-sent="${b.id}|${r.studentId}">Tandai terkirim</button>`}
        </td></tr>`;
      }).join('')}</table>
      <div style="margin-top:14px"><button class="btn ghost" id="bcDetClose">Tutup</button></div>`;
    refreshExpandableText(body);
    body.querySelector('#bcDetClose').onclick = () => closeModal();
    body.querySelectorAll('[data-sent]').forEach(x => x.onclick = async () => {
      const [bid, sid] = x.dataset.sent.split('|');
      await api(`/api/broadcasts/${bid}/sent`, 'POST', { studentId: sid });
      loadList();
      showBroadcastDetail(bid);
    });
  }
  const loadList = async () => {
    const j = await api('/api/broadcasts');
    if (!j.ok) return;
    $('#bcList').innerHTML = j.broadcasts.length ? j.broadcasts.map(b => {
      const sent = b.recipients.filter(r => r.sent).length;
      return `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(b.title)}</b><span class="badge">${b.code}</span></div>
        <p class="muted">${b.createdAt} · Terkirim ${sent}/${b.recipients.length} · ${b.recipients.length} penerima</p>
        <p>${expandableText(b.message)}</p>
        <div style="margin-top:8px"><button class="btn ghost small" data-bcdetail="${b.id}">Detail</button> <button class="btn danger small" data-bcdel="${b.id}">Hapus Riwayat</button></div>
      </div>`;
    }).join('') : '<div class="card">Belum ada broadcast.</div>';
    refreshExpandableText();
    document.querySelectorAll('[data-bcdetail]').forEach(x => x.onclick = () => showBroadcastDetail(x.dataset.bcdetail));
    document.querySelectorAll('[data-bcdel]').forEach(x => x.onclick = async () => {
      if (!confirm('Hapus riwayat broadcast ini? Data murid tidak ikut terhapus.')) return;
      await api(`/api/broadcasts/${x.dataset.bcdel}`, 'DELETE');
      loadList();
    });
  };
  await loadList();
}

// ---------- Panel Aturan Gaji ----------
// Panel yang sama dulu tinggal di menu Penggajian; sejak Butir 6 pengaturan
// pembagian gaji pindah ke Pengaturan > Pembagian Gaji (perhitungan dan
// pembayaran gaji tetap di menu Penggajian). onChanged dipanggil setelah
// tambah/ubah/hapus aturan berhasil, supaya pemanggil memuat ulang.
async function loadRulesPanel(panel, onChanged) {
  if (!panel) return;
  const rj = await api('/api/rules');
  if (!rj.ok) { panel.innerHTML = `<div class="err">${esc(rj.error)}</div>`; return; }
  // Pratinjau memakai tarif dari daftar tarif baru (urutan pencarian
  // yang sama, memakai guru aturan itu bila ada).
  const ruleTariff = (kind, cls, loc, teacherId) => {
    if (!S.settings) return 0;
    const type = kind === 'hp' ? (loc === 'luar' ? 'home_privat_luar_kota' : 'home_privat_dalam_kota') : 'reguler';
    return lookupTariffClient(cls, type, teacherId || null);
  };
  const fmtPct = n => `${Math.round(n * 100) / 100}%`;
  const previewText = (kind, cls, loc, mode, value, teacherId) => {
    const tariff = ruleTariff(kind, cls, loc, teacherId);
    if (!tariff || !value) return 'Isi nilai untuk melihat pratinjau.';
    let amt, pct;
    if (mode === 'percent' || mode === 'persen') { pct = Number(value); amt = Math.round(tariff * pct / 100); }
    else { amt = Number(value); pct = amt / tariff * 100; }
    return `Tarif ${rp(tariff)} — Guru: ${rp(amt)} (${fmtPct(pct)}) · SMC: ${rp(tariff - amt)} (${fmtPct(100 - pct)})`;
  };
  panel.innerHTML = `<div class="card" style="background:#f8fafc"><h3>Aturan Gaji</h3>
    <h4>Pembagian per Kelas &amp; Guru (Reguler)</h4>
    ${rj.classRules.length ? `<table class="fit rtable"><tr><th>Kelas</th><th>Guru</th><th>Pembagian</th><th></th></tr>
      ${rj.classRules.map(r => `<tr><td data-label="Kelas">${r.class}</td><td data-label="Guru">${esc(r.teacherName)} (${r.teacherNig})</td><td data-label="Pembagian">${(r.mode === 'percent' || r.mode === 'persen') ? fmtPct(r.value) : rp(r.value)}</td><td data-label=""><button class="btn ghost small" data-rule-edit="class|${r.id}">Ubah</button> <button class="btn danger small" data-rule-del="class|${r.id}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="muted">Belum ada aturan khusus reguler — memakai persen guru umum.</p>'}
    <h4 style="margin-top:14px">Home Privat — Tarif &amp; Pembagian per Guru</h4>
    ${rj.hpRules.length ? `<table class="fit rtable"><tr><th>Kelas</th><th>Guru</th><th>Lokasi</th><th>Tarif</th><th>Bagian Guru</th><th></th></tr>
      ${rj.hpRules.map(r => `<tr><td data-label="Kelas">${r.class}</td><td data-label="Guru">${esc(r.teacherName)} (${r.teacherNig})</td><td data-label="Lokasi">${r.location === 'luar' ? 'Luar kota' : 'Dalam kota'}</td><td data-label="Tarif">${rp(r.tariff)}</td><td data-label="Bagian Guru">${rp(r.teacherAmount)}</td><td data-label=""><button class="btn ghost small" data-rule-edit="hp|${r.id}">Ubah</button> <button class="btn danger small" data-rule-del="hp|${r.id}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="muted">Belum ada aturan Home Privat.</p>'}
    <div style="margin-top:14px"><button class="btn small" id="ruleAddBtn">+ Tambah Aturan</button></div>
  </div>`;
  // ---- Tambah Aturan (popup) ----
  const openRuleAddModal = () => {
    openModal(`<h3>Tambah Aturan Gaji</h3>
      <div class="row">
        <div><label>Jenis aturan</label><select id="ruleKind"><option value="class">Reguler</option><option value="hp">Home Privat</option></select></div>
        <div><label>Kelas</label><select id="ruleClass">${CLASSES.map(c => `<option>${c}</option>`).join('')}</select></div>
        <div id="ruleLocBox" style="display:none"><label>Lokasi</label><select id="ruleLoc"><option value="dalam">Dalam kota</option><option value="luar">Luar kota</option></select></div>
        <div><label>Cara mengisi pembagian guru</label><select id="ruleMode"><option value="rupiah">Rupiah</option><option value="percent">Persen</option></select></div>
        <div><label>Nilai</label><input type="number" id="ruleValue" min="0" step="any"></div>
      </div>
      <label>Guru (boleh lebih dari satu)</label>
      <div id="ruleTeachers" class="row"></div>
      <p class="muted" style="margin-top:6px">Pratinjau: <b id="rulePrev"></b></p>
      <div style="margin-top:14px" class="row"><button class="btn" id="ruleAdd">Tambah Aturan</button><button class="btn ghost" id="ruleCancel">Batal</button></div>
      <div id="ruleMsg"></div>`);
    const syncTeachers = () => {
      const cls = $('#ruleClass').value;
      const list = S.teachers.filter(x => x.classes.includes(cls));
      $('#ruleTeachers').innerHTML = list.length ? list.map(x => `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;flex:0 0 auto;min-width:0"><input type="checkbox" class="rule-teacher" value="${x.id}" style="width:auto"> ${esc(x.name)} (${x.nig})</label>`).join('') : '<p class="muted">Tidak ada guru untuk kelas ini.</p>';
      document.querySelectorAll('.rule-teacher').forEach(cb => cb.onchange = syncPrev);
    };
    const firstTeacher = () => { const cb = document.querySelector('.rule-teacher:checked'); return cb ? cb.value : null; };
    const syncPrev = () => { $('#rulePrev').textContent = previewText($('#ruleKind').value, $('#ruleClass').value, $('#ruleLoc').value, $('#ruleMode').value, Number($('#ruleValue').value), firstTeacher()); };
    $('#ruleKind').onchange = () => { $('#ruleLocBox').style.display = $('#ruleKind').value === 'hp' ? 'block' : 'none'; syncPrev(); };
    $('#ruleClass').onchange = () => { syncTeachers(); syncPrev(); };
    $('#ruleLoc').onchange = syncPrev;
    $('#ruleMode').onchange = syncPrev;
    $('#ruleValue').oninput = syncPrev;
    syncTeachers(); syncPrev();
    $('#ruleCancel').onclick = () => closeModal();
    $('#ruleAdd').onclick = async () => {
      const teacherIds = [...document.querySelectorAll('.rule-teacher:checked')].map(x => x.value);
      if (!teacherIds.length) return errBox($('#ruleMsg'), 'Pilih minimal satu guru.');
      const kind = $('#ruleKind').value;
      const cls = $('#ruleClass').value;
      const mode = $('#ruleMode').value;
      const value = Number($('#ruleValue').value);
      let j2;
      if (kind === 'hp') {
        const tariff = ruleTariff('hp', cls, $('#ruleLoc').value, firstTeacher());
        const teacherAmount = (mode === 'percent' || mode === 'persen') ? Math.round(tariff * value / 100) : value;
        j2 = await api('/api/rules/hp', 'POST', { class: cls, teacherIds, location: $('#ruleLoc').value, teacherAmount });
      } else {
        j2 = await api('/api/rules/class', 'POST', { class: cls, teacherIds, mode, value });
      }
      if (!j2.ok) return errBox($('#ruleMsg'), j2.error);
      closeModal();
      onChanged();
    };
  };
  $('#ruleAddBtn').onclick = () => openRuleAddModal();
  // ---- Ubah Aturan (popup) ----
  const openRuleEdit = (kind, id) => {
    if (kind === 'class') {
      const r = rj.classRules.find(x => String(x.id) === String(id));
      if (!r) return;
      openModal(`<h3>Ubah Aturan — ${r.class} · ${esc(r.teacherName)}</h3>
        <div class="row">
          <div><label>Cara mengisi</label><select id="reMode"><option value="rupiah" ${r.mode === 'rupiah' ? 'selected' : ''}>Rupiah</option><option value="percent" ${(r.mode === 'percent' || r.mode === 'persen') ? 'selected' : ''}>Persen</option></select></div>
          <div><label>Nilai</label><input type="number" id="reValue" min="0" step="any" value="${r.value}"></div>
        </div>
        <p class="muted" style="margin-top:6px">Pratinjau: <b id="rePrev"></b></p>
        <div style="margin-top:14px" class="row"><button class="btn" id="reSave">Simpan Perubahan</button><button class="btn ghost" id="reCancel">Batal</button></div>
        <div id="reMsg"></div>`);
      const syncRe = () => { $('#rePrev').textContent = previewText('class', r.class, null, $('#reMode').value, Number($('#reValue').value), r.teacherId); };
      $('#reMode').onchange = syncRe; $('#reValue').oninput = syncRe; syncRe();
      $('#reCancel').onclick = () => closeModal();
      $('#reSave').onclick = async () => {
        const j2 = await api(`/api/rules/class/${r.id}`, 'PUT', { mode: $('#reMode').value, value: Number($('#reValue').value) });
        if (!j2.ok) return errBox($('#reMsg'), j2.error);
        closeModal();
        onChanged();
      };
    } else {
      const r = rj.hpRules.find(x => String(x.id) === String(id));
      if (!r) return;
      openModal(`<h3>Ubah Aturan — ${r.class} · ${esc(r.teacherName)} · ${r.location === 'luar' ? 'Luar kota' : 'Dalam kota'}</h3>
        <div class="row"><div><label>Bagian guru (Rp)</label><input type="number" id="reValue" min="0" value="${r.teacherAmount}"></div></div>
        <p class="muted" style="margin-top:6px">Pratinjau: <b id="rePrev"></b></p>
        <div style="margin-top:14px" class="row"><button class="btn" id="reSave">Simpan Perubahan</button><button class="btn ghost" id="reCancel">Batal</button></div>
        <div id="reMsg"></div>`);
      const syncRe = () => { const amt = Number($('#reValue').value) || 0; const tariff = ruleTariff('hp', r.class, r.location, r.teacherId); $('#rePrev').textContent = `Tarif ${rp(tariff)} — Guru: ${rp(amt)} (${fmtPct(tariff ? amt / tariff * 100 : 0)}) · SMC: ${rp(tariff - amt)} (${fmtPct(tariff ? (tariff - amt) / tariff * 100 : 0)})`; };
      $('#reValue').oninput = syncRe; syncRe();
      $('#reCancel').onclick = () => closeModal();
      $('#reSave').onclick = async () => {
        const j2 = await api(`/api/rules/hp/${r.id}`, 'PUT', { teacherAmount: Number($('#reValue').value) });
        if (!j2.ok) return errBox($('#reMsg'), j2.error);
        closeModal();
        onChanged();
      };
    }
  };
  panel.querySelectorAll('[data-rule-edit]').forEach(b => b.onclick = () => { const [kind, id] = b.dataset.ruleEdit.split('|'); openRuleEdit(kind, id); });
  panel.querySelectorAll('[data-rule-del]').forEach(b => b.onclick = async () => {
    if (!confirm('Hapus aturan ini?')) return;
    const [kind, id] = b.dataset.ruleDel.split('|');
    const j2 = await api(kind === 'hp' ? `/api/rules/hp/${id}` : `/api/rules/class/${id}`, 'DELETE');
    if (!j2.ok) return alert(j2.error);
    onChanged();
  });
}

// ---------- Penggajian ----------
function payCard(line, part) {
  // part: 'reg' atau 'hp' — sesuai nama field dari server (reg/hp).
  const d = line[part];
  if (!d || !d.studentCount) return '';
  const viaReg = (line.viaPayments || []).filter(p => part === 'hp' ? !!p.hp : !p.hp);
  const viaReceived = viaReg.reduce((a, p) => a + p.teacherShare, 0);
  const smcDed = viaReg.reduce((a, p) => a + p.schoolShare, 0);
  return `<div class="card" data-teacher="${esc(line.teacherName)}|${line.nig}">
    <div class="row" style="justify-content:space-between"><b>${esc(line.teacherName)}</b><span>${line.remaining <= 0 ? '<span class="badge">Lunas</span>' : (line.paid > 0 || line.debtPaid > 0) ? '<span class="badge amber">Dibayar sebagian</span>' : '<span class="badge red">Belum dibayar</span>'} <span class="badge grey">${line.nig}</span></span></div>
    <div class="kv"><span>Pembayaran masuk${part === 'hp' ? ' Home Privat' : ''} (${d.studentCount} murid)</span><b>${rp(d.basis)}</b></div>
    <div class="kv"><span>Gaji guru</span><b>${rp(d.salary)}</b></div>
    <div class="kv"><span>Bagian sekolah</span><b>${rp(d.schoolShare)}</b></div>
    ${viaReceived ? `<div class="kv"><span>Sudah diterima lewat murid</span><b>${rp(viaReceived)}</b></div>` : ''}
    ${smcDed ? `<div class="kv"><span>Potongan bagian SMC</span><b>− ${rp(smcDed)}</b></div>` : ''}
    <div class="kv"><span>Sudah dibayar bersih (slip)</span><b>${rp(line.paid)}</b></div>
    ${line.debtPaid ? `<div class="kv"><span>Potongan hutang bulan ini</span><b>− ${rp(line.debtPaid)}</b></div>` : ''}
    ${line.debtRemaining ? `<div class="kv"><span>Sisa hutang pribadi</span><b>${rp(line.debtRemaining)}</b></div>` : ''}
    <div class="kv total"><span>Sisa yang harus dibayar</span><b>${rp(line.remaining)}</b></div>
    <div style="margin:6px 0">${d.students.map(s => {
      const vp = (line.viaPayments || []).find(p => p.receipt && p.receipt === s.receipt && p.billMonth === s.billMonth);
      return `<span class="chip">${esc(s.studentName)} · ${s.class} · ${TYPES[s.type]}${freqSuffix(s)} · masuk ${rp(s.tariff)} · gaji ${rp(s.teacherAmount)} <span class="muted">(${s.shareNote})</span>${vp ? ` · <b>Sudah diterima ${rp(vp.teacherShare)}</b>` : ''}</span>`;
    }).join('')}</div>
    ${line.remaining > 0 ? `<p class="muted">Rincian slip: Reguler ${rp(line.reg.salary)} · Home Privat ${rp(line.hp.salary)} · Sudah diterima lewat murid ${rp(line.viaReceived)} · Potongan SMC ${rp(line.smcDeduction)}</p>
    <div style="margin-top:8px"><button class="btn small" data-pay="${line.teacherId}">Bayar Gaji</button></div>` : '<span class="badge">Lunas</span>'}
    ${(line.paid > 0 || line.debtPaid > 0) ? `<div style="margin-top:8px"><button class="btn ghost small" data-slip-teacher="${line.teacherId}">Lihat Slip Gaji</button></div>` : ''}
  </div>`;
}
async function renderPenggajian() {
  const m = $('#main');
  m.innerHTML = `<h2>Penggajian</h2>
    <div class="tabs">
      <button data-tab="reguler" class="${S.paygTab === 'reguler' ? 'active' : ''}">Reguler</button>
      <button data-tab="hp" class="${S.paygTab === 'hp' ? 'active' : ''}">Home Privat</button>
      <button data-tab="hutang" class="${S.paygTab === 'hutang' ? 'active' : ''}">Hutang Guru/Owner</button>
      <button data-tab="riwayat" class="${S.paygTab === 'riwayat' ? 'active' : ''}">Riwayat</button>
    </div>
    <div class="card">${monthPicker()}<div id="payrollBox"><div class="skel">Memuat data penggajian…</div></div></div>`;
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.paygTab = b.dataset.tab; renderPenggajian(); });
  const load = async () => {
    const box = $('#payrollBox');
    if (S.paygTab === 'hutang') {
      const [jd, jp] = await Promise.all([api('/api/debts'), api(`/api/payroll?month=${S.month}`)]);
      if (!jd.ok) { box.innerHTML = `<div class="err">${esc(jd.error)}</div>`; return; }
      const people = [...(jp.lines || []).map(l => ({ kind: 'guru', id: l.teacherId, name: `${l.teacherName} (${l.nig})`, isOwner: !!((S.teachers.find(t => t.id === l.teacherId) || {}).isOwner) })), { kind: 'admin', id: 'admin', name: 'Admin', isOwner: false }];
      const totalLeft = jd.debts.reduce((a, d) => a + d.remaining, 0);
      box.innerHTML = `<div style="margin-top:12px">
        <p class="muted">Hutang pribadi guru/owner/admin dicatat di sini dengan keterangan kebutuhannya, lalu dipotongkan dari gaji saat Bayar Gaji dan tampil di slip gaji. Hutang biasa <b>tidak mengambil uang kas SMC</b>. Khusus <b>owner</b>, hutang bisa dipilih diambil dari Kas Tunai/Rekening SMC — dompet sumber berkurang, bukan pengeluaran (SHU tidak berkurang), tampil sebagai "uang masih di owner" di Laporan SHU, dan kembali ke dompet sumber saat dipotong di slip.</p>
        <div class="row" style="justify-content:space-between;align-items:center"><b>Total sisa hutang: ${rp(totalLeft)}</b><button class="btn small" id="debtAdd">+ Catat Hutang</button></div>
        ${jd.debts.length ? `<table class="rtable" style="margin-top:10px"><tr><th>Tanggal</th><th>Nama</th><th>Keterangan kebutuhan</th><th>Sumber</th><th>Hutang</th><th>Sudah dipotong</th><th>Sisa</th><th></th></tr>
        ${jd.debts.map(d => `<tr><td data-label="Tanggal">${esc(d.date)}</td><td data-label="Nama">${esc(d.recipientName)}${d.nig ? ` (${d.nig})` : ''}</td><td data-label="Keterangan">${esc(d.note)}</td><td data-label="Sumber">${d.sourceWallet ? `<span class="badge amber">Ambil dari ${d.sourceWallet === 'tunai' ? 'Kas Tunai' : 'Rekening'}</span>` : '<span class="muted">Tidak ambil kas</span>'}</td><td data-label="Hutang">${rp(d.amount)}</td><td data-label="Sudah dipotong">${rp(d.deducted)}</td><td data-label="Sisa">${d.settled ? '<span class="badge">Lunas</span>' : rp(d.remaining)}</td><td data-label=""><button class="btn ghost small" data-debt-edit="${d.id}">Ubah</button> <button class="btn danger small" data-debt-del="${d.id}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="muted" style="margin-top:10px">Belum ada catatan hutang.</p>'}
      </div>`;
      const openDebtForm = d => {
        openModal(`<h3>${d ? 'Ubah Catatan Hutang' : 'Catat Hutang Guru/Owner'}</h3>
          ${d ? `<div class="kv"><span>Nama</span><b>${esc(d.recipientName)}${d.nig ? ` (${d.nig})` : ''}</b></div>` : `<label>Nama guru/owner/admin</label><select id="debtWho">${people.map(x => `<option value="${x.kind}|${x.id}">${esc(x.name)}</option>`).join('')}</select>`}
          <label>Tanggal hutang</label><input type="date" id="debtDate" value="${d ? esc(d.date) : new Date().toISOString().slice(0, 10)}">
          <label>Jumlah hutang (Rp)</label><input type="number" id="debtAmt" min="0" value="${d ? d.amount : ''}">
          <label>Keterangan untuk kebutuhan apa</label><input id="debtNote" placeholder="mis. kebutuhan keluarga, servis motor" value="${d ? esc(d.note) : ''}">
          <div id="debtSrcWrap"><label>Sumber hutang (khusus owner)</label><select id="debtSource">
            <option value="" ${d && !d.sourceWallet ? 'selected' : ''}>Tidak ambil kas SMC (catat saja)</option>
            <option value="tunai" ${d && d.sourceWallet === 'tunai' ? 'selected' : ''}>Ambil dari Kas Tunai SMC</option>
            <option value="rekening" ${d && d.sourceWallet === 'rekening' ? 'selected' : ''}>Ambil dari Rekening SMC</option>
          </select>
          <p class="muted">Bila diambil dari kas: dompet sumber berkurang sebesar hutang, bukan pengeluaran (SHU bersih tidak berkurang), dan uangnya kembali ke dompet sumber saat dipotong di slip gaji.</p></div>
          <p class="muted" id="debtSrcNote">Hutang ini tidak mengambil uang kas SMC; nanti dipotong dari gaji dan tampil di slip gaji.</p>
          <div style="margin-top:14px" class="row"><button class="btn" id="debtSave">Simpan</button><button class="btn ghost" id="debtCancel">Batal</button></div>
          <div id="debtErr"></div>`);
        const updDebtSrc = () => {
          const isOwn = d ? !!d.isOwner : !!((people.find(x => `${x.kind}|${x.id}` === ($('#debtWho') ? $('#debtWho').value : '')) || {}).isOwner);
          $('#debtSrcWrap').style.display = isOwn ? '' : 'none';
          $('#debtSrcNote').style.display = isOwn ? 'none' : '';
          if (!isOwn) $('#debtSource').value = '';
        };
        if ($('#debtWho')) $('#debtWho').onchange = updDebtSrc;
        updDebtSrc();
        $('#debtCancel').onclick = () => closeModal();
        $('#debtSave').onclick = async () => {
          const payload = { date: $('#debtDate').value, amount: Number($('#debtAmt').value), note: $('#debtNote').value, sourceWallet: $('#debtSource').value || null };
          let j2;
          if (d) j2 = await api(`/api/debts/${d.id}`, 'PUT', payload);
          else { const [kind, id] = $('#debtWho').value.split('|'); j2 = await api('/api/debts', 'POST', { ...payload, recipientKind: kind, teacherId: kind === 'guru' ? id : null }); }
          if (!j2.ok) return errBox($('#debtErr'), j2.error);
          closeModal(); load();
        };
      };
      $('#debtAdd').onclick = () => openDebtForm(null);
      box.querySelectorAll('[data-debt-edit]').forEach(b => b.onclick = () => openDebtForm(jd.debts.find(d => d.id === b.dataset.debtEdit)));
      box.querySelectorAll('[data-debt-del]').forEach(b => b.onclick = async () => {
        if (!confirm('Hapus catatan hutang ini?')) return;
        const j2 = await api(`/api/debts/${b.dataset.debtDel}`, 'DELETE');
        if (!j2.ok) return alert(j2.error);
        load();
      });
      return;
    }
    if (S.paygTab === 'riwayat') {
      // Tab Slip Gaji dihapus (Oim, 2026-12-10): slip gaji dilihat lewat
      // Riwayat — semua slip dari semua bulan, dikelompokkan per periode.
      const j = await api('/api/slips?all=1');
      if (!j.ok) return;
      box.innerHTML = `<div class="row" style="margin-top:12px"><div><label style="margin-top:0">Cari nama penerima / nomor slip</label><input id="slipQ" placeholder="mis. Danu, SMC-GJI-0003"></div></div><div id="slipList"></div>`;
      const draw = () => {
        const q = $('#slipQ').value.trim().toLowerCase();
        const list = j.slips.filter(s => !q || s.recipientName.toLowerCase().includes(q) || s.slipNo.toLowerCase().includes(q));
        if (!list.length) { $('#slipList').innerHTML = '<p class="muted" style="margin-top:10px">Tidak ada slip yang cocok.</p>'; return; }
        const groups = {};
        list.forEach(s => { (groups[s.period] = groups[s.period] || []).push(s); });
        const total = list.reduce((a, s) => a + s.amount, 0);
        $('#slipList').innerHTML = `<p class="muted" style="margin-top:10px">${list.length} slip · Total ${rp(total)}</p>` + Object.keys(groups).sort().reverse().map(per => `<h4 style="margin-top:12px">${per} — ${rp(groups[per].reduce((a, s) => a + s.amount, 0))}</h4><table class="rtable">
            <tr><th>No Slip</th><th>Penerima</th><th>Jumlah</th><th>Metode</th><th>Tanggal</th><th></th></tr>
            ${groups[per].map(s => `<tr><td data-label="No Slip">${s.slipNo}</td><td data-label="Penerima">${esc(s.recipientName)}</td><td data-label="Jumlah">${rp(s.amount)}${s.debtDeduction ? `<br><span class="muted">potongan hutang − ${rp(s.debtDeduction)}</span>` : ''}${s.debtRemainingAfter > 0 ? `<br><span class="muted">sisa hutang belum lunas ${rp(s.debtRemainingAfter)}${s.debtDeduction ? '' : ' · tidak dipotong'}</span>` : ''}</td><td data-label="Metode">${s.method}</td><td data-label="Tanggal">${s.payDate}</td><td data-label=""><button class="btn ghost small" data-slip="${s.id}">Lihat</button></td></tr>`).join('')}</table>`).join('');
        document.querySelectorAll('[data-slip]').forEach(b => b.onclick = () => showSlipDetail(b.dataset.slip));
      };
      $('#slipQ').oninput = draw;
      draw();
      return;
    }
    const j = await api(`/api/payroll?month=${S.month}`);
    if (!j.ok) { box.innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    const part = S.paygTab === 'hp' ? 'hp' : 'reg';
    if (S.paygQ === undefined) S.paygQ = '';
    const cards = j.lines.map(l => payCard(l, part)).filter(Boolean).join('');
    box.innerHTML = `
      <div class="grid g3" style="margin-top:12px">
        <div class="card"><div class="muted">Total gaji guru</div><div class="big">${rp(j.totalSalary)}</div></div>
        <div class="card"><div class="muted">Sisa gaji guru</div><div class="big">${rp(j.totalRemaining)}</div></div>
        <div class="card"><div class="muted">Gaji admin (tetap)</div><div class="big">${rp(j.admin.salary)}</div><div class="muted">Sisa: ${rp(j.admin.remaining)}</div></div>
      </div>
      <div class="card"><b>Aturan Gaji</b><p class="muted">Pembagian gaji (persen umum, persen owner, dan aturan per kelas &amp; guru / Home Privat) kini diatur di <b>Pengaturan &rarr; Pembagian Gaji</b>.</p><div style="margin-top:8px"><button class="btn small" id="gotoPayRulesBtn">Buka Pengaturan Pembagian Gaji</button></div></div>
      ${part === 'reg' ? `<div class="card"><b>Gaji Admin</b>
        <div class="kv"><span>Gaji per bulan</span><b>${rp(j.admin.salary)}</b></div>
        <div class="kv"><span>Sudah dibayar bersih</span><b>${rp(j.admin.paid)}</b></div>
        ${j.admin.debtPaid ? `<div class="kv"><span>Potongan hutang bulan ini</span><b>− ${rp(j.admin.debtPaid)}</b></div>` : ''}
        ${j.admin.debtRemaining ? `<div class="kv"><span>Sisa hutang pribadi</span><b>${rp(j.admin.debtRemaining)}</b></div>` : ''}
        <div class="kv total"><span>Sisa</span><b>${rp(j.admin.remaining)}</b></div>
        ${j.admin.remaining > 0 ? `<div style="margin-top:8px"><button class="btn small" data-pay="admin">Bayar Gaji Admin</button></div>` : '<span class="badge">Lunas</span>'}
      </div>` : ''}
      <div class="row" style="margin-top:12px"><div><label style="margin-top:0">Cari guru</label><input id="paygQ" placeholder="mis. Danu, SMC-G001" value="${esc(S.paygQ)}"></div></div>
      <div id="paygCards">${cards || `<div class="card">Belum ada gaji guru ${part === 'hp' ? 'Home Privat' : 'Reguler'} pada bulan ${S.month} — belum ada pembayaran murid ${part === 'hp' ? 'Home Privat' : 'Reguler'} yang masuk bulan ini.</div>`}</div>
      <div id="paygNoMatch" class="card" hidden>Tidak ada guru yang cocok dengan pencarian.</div>
      <p class="muted">Gaji dihitung dari pembayaran murid yang benar-benar masuk bulan ini, bukan dari tagihan — murid yang menunggak tidak menghasilkan gaji bulan ini; bila tunggakannya dilunasi bulan depan, bagian gurunya masuk gaji bulan depan berlabel bulan tagihan asalnya. Bayar sebagian menghasilkan gaji sebanding. Pembayaran lewat guru (uang dipegang guru) mengurangi sisa gaji: bagian guru tercatat sudah diterima, bagian SMC menjadi potongan.</p>`;
    $('#gotoPayRulesBtn').onclick = () => { S.pengTab = 'gaji'; go('pengaturan'); };
    // Pencarian guru: saring kartu guru (nama/NIG), status gaji terlihat
    // langsung di tiap kartu (Lunas / Dibayar sebagian / Belum dibayar).
    const applyPaygFilter = () => {
      const q = ($('#paygQ').value || '').trim().toLowerCase();
      S.paygQ = $('#paygQ').value || '';
      let visible = 0;
      document.querySelectorAll('#paygCards .card[data-teacher]').forEach(el => {
        const hit = !q || (el.dataset.teacher || '').toLowerCase().includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) visible++;
      });
      const noMatch = $('#paygNoMatch');
      if (noMatch) noMatch.hidden = !(q && visible === 0);
    };
    $('#paygQ').oninput = applyPaygFilter;
    applyPaygFilter();
    document.querySelectorAll('[data-slip-teacher]').forEach(b => b.onclick = async () => {
      const j2 = await api(`/api/slips?month=${S.month}`);
      if (!j2.ok) return alert(j2.error);
      const slips = j2.slips.filter(s => s.teacherId === b.dataset.slipTeacher);
      if (!slips.length) return alert('Belum ada slip gaji untuk guru ini pada bulan ini.');
      showSlipDetail(slips[slips.length - 1].id);
    });
    // ---- Bayar Gaji (popup): pilih nominal + metode, rincian Reguler vs
    // Home Privat. Setelah slip tersimpan, halaman dimuat ulang lalu slip
    // baru langsung dibuka sebagai popup.
    const openPayModal = id => {
      const isAdmin = id === 'admin';
      const line = isAdmin ? null : j.lines.find(l => l.teacherId === id);
      const remaining = isAdmin ? j.admin.remaining : (line ? line.remaining : 0);
      const debtLeft = isAdmin ? (j.admin.debtRemaining || 0) : (line ? (line.debtRemaining || 0) : 0);
      const debtList = (isAdmin ? j.admin.debts : (line ? line.debts : []) || []).filter(d => d.remaining > 0);
      const debtDefault = Math.min(debtLeft, remaining);
      const title = isAdmin ? 'Bayar Gaji Admin' : `Bayar Gaji — ${esc(line.teacherName)} (${line.nig})`;
      const detail = isAdmin ? `
        <div class="kv"><span>Gaji per bulan</span><b>${rp(j.admin.salary)}</b></div>
        <div class="kv"><span>Sudah dibayar</span><b>${rp(j.admin.paid)}</b></div>` : `
        <div class="kv"><span>Gaji Reguler</span><b>${rp(line.reg.salary)}</b></div>
        <div class="kv"><span>Gaji Home Privat</span><b>${rp(line.hp.salary)}</b></div>
        <div class="kv"><span>Sudah diterima lewat murid</span><b>${rp(line.viaReceived)}</b></div>
        <div class="kv"><span>Potongan bagian SMC</span><b>− ${rp(line.smcDeduction)}</b></div>
        <div class="kv"><span>Sudah dibayar bersih (slip)</span><b>${rp(line.paid)}</b></div>
        ${line.debtPaid ? `<div class="kv"><span>Potongan hutang bulan ini</span><b>− ${rp(line.debtPaid)}</b></div>` : ''}`;
      openModal(`<h3>${title}</h3>
        <p class="muted">Periode ${S.month}</p>
        ${detail}
        <div class="kv total"><span>Sisa yang harus dibayar</span><b>${rp(remaining)}</b></div>
        ${debtLeft > 0 ? `<label>Potong hutang (Rp) — sisa hutang ${rp(debtLeft)}</label><input type="number" id="payDebt" min="0" max="${debtDefault}" value="${debtDefault}">
        <p class="muted">${debtList.map(d => `${esc(d.date)} · ${esc(d.note)} · sisa ${rp(d.remaining)}`).join('<br>')}<br>Potongan hutang tampil di slip gaji; hutang owner yang diambil dari kas SMC kembali ke dompet sumbernya saat dipotong. Isi 0 bila bulan ini tidak mau dipotong.</p>` : '<input type="hidden" id="payDebt" value="0">'}
        <label>Nominal dibayar bersih (Rp)</label><input type="number" id="payAmt" min="0" value="${remaining - debtDefault}">
        <label>Metode</label><select id="payMethod"><option value="tunai">Tunai</option><option value="transfer">Transfer</option></select>
        <div id="payFeeWrap" style="display:none;margin-top:10px"><label>Biaya Transfer (Rp)</label><input type="number" id="payFee" min="0" value=""><p class="muted">Diisi bila transfer kena biaya antarbank, kosongkan bila sesama bank/tidak ada biaya. Otomatis masuk pengeluaran Rekening kategori Biaya Transfer dan kelompok Biaya Admin Bank, tampil di Mutasi Bank. Bukan potongan gaji.</p></div>
        <div id="payTotalLine"></div>
        <div style="margin-top:14px" class="row"><button class="btn" id="paySave">Simpan &amp; Buat Slip</button><button class="btn ghost" id="payCancel">Batal</button></div>
        <div id="payErr"></div>`);
      $('#payCancel').onclick = () => closeModal();
      // Field biaya admin/bunga hanya tampil bila dibayar via transfer.
      const updPayFee = () => {
        const isTf = $('#payMethod').value === 'transfer';
        $('#payFeeWrap').style.display = isTf ? '' : 'none';
        const amt = Number($('#payAmt').value) || 0;
        const fee = isTf ? (Number($('#payFee').value) || 0) : 0;
        $('#payTotalLine').innerHTML = isTf ? `<div class="kv total"><span>Total keluar (Rekening)</span><b>${rp(amt + fee)}</b></div>` : '';
      };
      $('#payMethod').onchange = updPayFee;
      $('#payDebt').oninput = () => { const dd = Math.max(0, Math.min(Number($('#payDebt').value) || 0, debtDefault)); $('#payAmt').value = Math.max(0, remaining - dd); updPayFee(); };
      $('#payAmt').oninput = updPayFee;
      $('#payFee').oninput = updPayFee;
      updPayFee();
      $('#paySave').onclick = async () => {
        const amount = Number($('#payAmt').value);
        const method = $('#payMethod').value;
        const j2 = await api('/api/payroll/pay', 'POST', { recipientKind: isAdmin ? 'admin' : 'guru', teacherId: isAdmin ? null : id, month: S.month, amount, debtDeduction: Number($('#payDebt').value) || 0, method, transferFee: Number($('#payFee').value) || 0 });
        if (!j2.ok) return errBox($('#payErr'), j2.error);
        closeModal();
        await load();
        showSlipDetail(j2.slip.id);
      };
    };
    document.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => openPayModal(b.dataset.pay));
  };
  bindMonth(load);
  await load();
}

// Pengeluaran dua kelompok: lewat Rekening Bank dan lewat Kas (Cash),
// masing-masing rincian per kategori + total sendiri, lalu total gabungan.
const expenseWalletHtml = ew => {
  if (!ew) return '';
  const group = (title, g) => `<h4 style="margin-top:12px">${title}</h4>
    ${g.rows.length ? g.rows.map(r => `<div class="kv"><span>${esc(r.category)} (${r.count} pengeluaran)</span><b>${rp(r.amount)}</b></div>`).join('') : '<p class="muted">Tidak ada pengeluaran.</p>'}
    <div class="kv total"><span>Total ${title}</span><b>${rp(g.total)}</b></div>`;
  const ag = ew.rekening.adminGroup;
  const rekeningRows = ew.rekening.rows.filter(r => !['Biaya Admin Bank', 'Pajak Bunga', 'Biaya Transfer'].includes(r.category));
  const rekeningHtml = `<h4 style="margin-top:12px">Pengeluaran lewat Rekening Bank</h4>
    ${rekeningRows.map(r => `<div class="kv"><span>${esc(r.category)} (${r.count} pengeluaran)</span><b>${rp(r.amount)}</b></div>`).join('')}
    ${(ag && ag.total > 0) ? `<div class="kv"><span><b>Biaya Admin Bank</b> (kelompok admin bank)</span><b>${rp(ag.total)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Biaya admin bulanan</span><b>${rp(ag.monthlyFee)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Pajak bunga</span><b>${rp(ag.interestTax)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Biaya transfer (${ag.transferFeeCount} transaksi)</span><b>${rp(ag.transferFeeTotal)}</b></div>
      ${ag.transferFees.map(t => `<div class="kv"><span>&nbsp;&nbsp;&nbsp;&nbsp;${t.date} · transfer ke ${esc(t.recipient)}</span><b>${rp(t.amount)}</b></div>`).join('')}` : ''}
    ${(!rekeningRows.length && !(ag && ag.total > 0)) ? '<p class="muted">Tidak ada pengeluaran.</p>' : ''}
    <div class="kv total"><span>Total Pengeluaran lewat Rekening Bank</span><b>${rp(ew.rekening.total)}</b></div>`;
  return rekeningHtml
    + group('Pengeluaran lewat Kas (Cash)', ew.kas)
    + `<div class="kv total" style="margin-top:10px"><span>Total Pengeluaran Gabungan</span><b>${rp(ew.total)}</b></div>`;
};

// ---------- Keuangan ----------
async function renderKeuangan() {
  const m = $('#main');
  if (!S.finTab) S.finTab = 'ringkasan';
  m.innerHTML = `<h2>Keuangan</h2>
    <div class="tabs">
      <button data-fintab="ringkasan" class="${S.finTab === 'ringkasan' ? 'active' : ''}">Ringkasan</button>
      <button data-fintab="io" class="${S.finTab === 'io' ? 'active' : ''}">Pemasukan &amp; Pengeluaran</button>
      <button data-fintab="laporan" class="${S.finTab === 'laporan' ? 'active' : ''}">Arus Kas Bulanan</button>
    </div>
    <div class="card">${monthPicker()}<div id="finBox"><div class="skel">Memuat data keuangan…</div></div></div>`;
  document.querySelectorAll('[data-fintab]').forEach(b => b.onclick = () => { S.finTab = b.dataset.fintab; renderKeuangan(); });
  const load = async () => {
    const j = await api(`/api/finance?month=${S.month}`);
    if (!j.ok) { $('#finBox').innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    const fee = j.bankFee || { mode: 'rupiah', value: 0, amount: 0, base: 0, effectiveFrom: null };
    // Filter Pemasukan & Pengeluaran: 'income' | 'expense' | 'all' (bawaan 'all').
    const finKind = S.finKind || 'all';
    const showIncome = finKind === 'income' || finKind === 'all';
    const showExpense = finKind === 'expense' || finKind === 'all';
    // --- Tab Ringkasan: saldo dompet + uang dipegang guru + pindah dana ---
    const ringkasanHtml = `
      <div class="card" style="margin-top:12px"><h3>Saldo per Dompet</h3>
        <div class="row" style="margin:8px 0">
          <button class="btn ghost small" id="obBtn">Saldo Awal</button>
          <button class="btn ghost small" id="bsBtn">Mutasi Bank</button>
          <span class="muted">Saldo dihitung kumulatif sampai akhir bulan ${S.month}.</span>
        </div>
        <div class="grid g3">
          <div class="card"><div class="muted">Kas Tunai</div><div class="big">${rp(j.tunai)}</div>
            <div class="kv"><span>Saldo awal</span><b>${rp(j.openingCash)}</b></div>
            <div class="kv"><span>Masuk bulan ini</span><b>${rp(j.incomeTunai)}</b></div>
            <div class="kv"><span>Keluar bulan ini</span><b>${rp(j.expenseTunai)}</b></div>
            ${(j.ownerDebt && j.ownerDebt.outTunai) ? `<div class="kv"><span>Hutang owner diambil dari Kas Tunai</span><b>− ${rp(j.ownerDebt.outTunai)}</b></div>` : ''}
            ${(j.ownerDebt && j.ownerDebt.inTunai) ? `<div class="kv"><span>Hutang owner kembali ke Kas Tunai (potongan slip)</span><b>+ ${rp(j.ownerDebt.inTunai)}</b></div>` : ''}
          </div>
          <div class="card"><div class="muted">Rekening</div><div class="big">${rp(j.rekening)}</div>
            <div class="kv"><span>Saldo awal</span><b>${rp(j.openingBank)}</b></div>
            <div class="kv"><span>Masuk bulan ini</span><b>${rp(j.incomeRek)}</b></div>
            <div class="kv"><span>Keluar bulan ini</span><b>${rp(j.expenseRek)}</b></div>
            <div class="kv"><span>Biaya admin bank</span><b>${fee.amount ? '− ' + rp(fee.amount) : 'Rp0'}</b></div>
            ${(j.ownerDebt && j.ownerDebt.outRek) ? `<div class="kv"><span>Hutang owner diambil dari Rekening</span><b>− ${rp(j.ownerDebt.outRek)}</b></div>` : ''}
            ${(j.ownerDebt && j.ownerDebt.inRek) ? `<div class="kv"><span>Hutang owner kembali ke Rekening (potongan slip)</span><b>+ ${rp(j.ownerDebt.inRek)}</b></div>` : ''}
          </div>
          <div class="card"><div class="muted">Total saldo</div><div class="big">${rp(j.total)}</div><div class="muted">Masuk ${rp(j.incomeTotal)} · Keluar ${rp(j.expenseTotal)}</div>
            <div class="kv"><span>Saldo awal total</span><b>${rp(j.openingCash + j.openingBank)}</b></div>
          </div>
        </div>
        ${(j.bankStatement && j.bankStatement.hasStatement) ? `<p class="muted">Mutasi Bank ${S.month}: bunga ${j.bankStatement.interest != null ? rp(j.bankStatement.interest) : '—'} · pajak bunga ${j.bankStatement.interestTax != null ? rp(j.bankStatement.interestTax) : '—'} · biaya admin ${j.bankStatement.adminFee != null ? rp(j.bankStatement.adminFee) + ' (dari mutasi, menggantikan potongan otomatis bulan ini)' : 'mengikuti potongan otomatis'}${j.bankStatement.transferFeeCount ? ` · biaya transfer ${j.bankStatement.transferFeeCount} transaksi ${rp(j.bankStatement.transferFeeTotal)}` : ''}.</p>` : ''}
        ${fee.value ? `<p class="muted">Biaya Admin Bank aktif: ${fee.mode === 'persen' ? fee.value + '% dari saldo Rekening akhir bulan' : rp(fee.value) + ' per bulan'} (berlaku sejak ${fee.effectiveFrom}). Potongan bulan ini: ${rp(fee.amount)}.</p>` : '<p class="muted">Biaya Admin Bank belum diisi (nilai 0 = tidak ada potongan).</p>'}
      </div>
      ${j.viaTeacherTotal ? `<div class="card"><b>Uang dipegang guru (tidak masuk kas)</b><p class="muted">${j.viaTeacherCount} pembayaran lewat guru, total ${rp(j.viaTeacherTotal)}. Uang dipegang guru; bagian guru tercatat sudah diterima dan bagian SMC menjadi potongan gaji di Penggajian.</p></div>` : ''}
      <div class="card"><h3>Pindah Dana</h3>
        <div style="margin-bottom:10px"><button class="btn ghost" id="trAddBtn">+ Pindah Dana</button></div>
        <div id="trList" style="margin-top:10px"></div>
      </div>`;
    // --- Tab Pemasukan & Pengeluaran: halaman penuh ---
    const ioHtml = `
      <div class="card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Pemasukan &amp; Pengeluaran (${S.month})</h3><button class="btn" id="exAddBtn">+ Tambah Pengeluaran</button></div>
        <p class="muted">Kategori Biaya Admin Bank, Biaya Transfer, dan Gaji Guru tidak bisa dibuat manual — pos admin bank lewat Mutasi Bank, gaji guru dari menu Penggajian.</p>
        <div class="tabs" id="finKindTabs" style="margin-top:10px">
          <button data-kind="income" class="${finKind === 'income' ? 'active' : ''}">Pemasukan</button>
          <button data-kind="expense" class="${finKind === 'expense' ? 'active' : ''}">Pengeluaran</button>
          <button data-kind="all" class="${finKind === 'all' ? 'active' : ''}">Semua</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
          <button class="btn ghost small" id="finDlXlsx">Unduh Laporan (.xlsx)</button>
          <button class="btn ghost small" id="finDlCsv">Unduh Laporan (.csv)</button>
          <span class="muted">Unduhan mengikuti filter &amp; bulan yang dipilih.</span>
        </div>
        ${showIncome ? `<h4 style="margin-top:4px">Pemasukan (${S.month}) — ${rp(j.incomeTotal)}</h4>
        ${(j.payments.length || (j.bankIncome || []).length) ? `<table class="rtable"><tr><th>Kwitansi</th><th>Murid</th><th>Kelas</th><th>Nominal</th><th>Metode</th><th></th></tr>${j.payments.map(p => `<tr><td data-label="Kwitansi">${p.receipt || (p.kind === 'pendaftaran' ? '—' : '')}</td><td data-label="Murid">${esc((S.students.find(s => s.id === p.studentId) || {}).name || '')}</td><td data-label="Kelas">${p.kind === 'pendaftaran' ? 'Pendaftaran' : esc(p.class || '')}</td><td data-label="Nominal">${rp(p.amount)}</td><td data-label="Metode">${p.method}</td><td data-label="">${p.viaTeacherId && p.viaDestination === 'guru' ? '<span class="badge amber">Dipegang guru</span>' : ''}</td></tr>`).join('')}${(j.bankIncome || []).map(b => `<tr><td data-label="Kwitansi">—</td><td data-label="Murid">${esc(b.description)}</td><td data-label="Kelas">${esc(b.category)}</td><td data-label="Nominal">${rp(b.amount)}</td><td data-label="Metode">rekening</td><td data-label=""><span class="muted">Mutasi Bank</span></td></tr>`).join('')}</table>` : '<p class="muted">Belum ada pemasukan.</p>'}` : ''}
        ${showExpense ? `<h4 style="margin-top:16px">Pengeluaran (${S.month}) — ${rp(j.expenseTotal)}</h4>
        ${j.expenses.length ? `<table class="rtable"><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Nominal</th><th>Dari</th><th></th></tr>${j.expenses.map(e => `<tr><td data-label="Tanggal">${e.date || ''}</td><td data-label="Kategori">${esc(e.category)}</td><td data-label="Keterangan">${expandableText(e.description)}${e.eventId && eventName(e.eventId) ? `<br><span class="badge">${esc(eventName(e.eventId))}</span>` : ''}</td><td data-label="Nominal">${rp(e.amount)}</td><td data-label="Dari">${e.method}</td><td data-label="">${e.auto ? '<span class="muted">Otomatis</span>' : `<button class="btn ghost small" data-expedit="${e.id}">Ubah</button> <button class="btn danger small" data-exp="${e.id}">Hapus</button>`}</td></tr>`).join('')}</table>` : '<p class="muted">Belum ada pengeluaran.</p>'}
        ${j.adminPaid ? `<p class="muted" style="margin-top:8px">Termasuk gaji admin yang sudah dibayar: ${rp(j.adminPaid)}</p>` : ''}` : ''}
      </div>`;
    // --- Tab Arus Kas Bulanan (ringkas; laporan lengkap di menu sidebar) ---
    const laporanHtml = `
      <div class="card" style="margin-top:12px"><h3>Arus Kas Bulanan (${S.month})</h3>
        <div class="grid g3">
          <div class="card"><div class="muted">Pemasukan</div><div class="big">${rp(j.incomeTotal)}</div></div>
          <div class="card"><div class="muted">Pengeluaran</div><div class="big">${rp(j.expenseTotal)}</div></div>
          <div class="card"><div class="muted">${j.surplus >= 0 ? 'Surplus' : 'Defisit'}</div><div class="big">${rp(Math.abs(j.surplus || 0))}</div><div class="muted">${j.surplus >= 0 ? 'Pemasukan lebih besar dari pengeluaran' : 'Pengeluaran lebih besar dari pemasukan'}</div></div>
        </div>
        <div class="kv" style="margin-top:10px"><span>Saldo kas kumulatif sampai akhir ${S.month}</span><b>${rp(j.total)}</b></div>
        <div class="kv"><span>Kas Tunai</span><b>${rp(j.tunai)}</b></div>
        <div class="kv"><span>Rekening</span><b>${rp(j.rekening)}</b></div>
        ${(j.bankStatement && j.bankStatement.hasStatement) ? `<h4 style="margin-top:14px">Mutasi Bank (${S.month})</h4>
        ${j.bankStatement.interest != null ? `<div class="kv"><span>Bunga Bank (masuk Rekening)</span><b>${rp(j.bankStatement.interest)}</b></div>` : ''}
        ${j.bankStatement.interestTax != null ? `<div class="kv"><span>Pajak Bunga (keluar Rekening)</span><b>${rp(j.bankStatement.interestTax)}</b></div>` : ''}
        ${j.bankStatement.adminFee != null ? `<div class="kv"><span>Biaya Admin Bank (keluar Rekening)</span><b>${rp(j.bankStatement.adminFee)}</b></div>` : ''}
        ${j.bankStatement.transferFeeCount ? `<div class="kv"><span>Biaya Transfer — ${j.bankStatement.transferFeeCount} transaksi (keluar Rekening)</span><b>${rp(j.bankStatement.transferFeeTotal)}</b></div>${j.bankStatement.transferFees.map(t => `<div class="kv"><span>&nbsp;&nbsp;${t.date} · transfer ke ${esc(t.recipient)}</span><b>${rp(t.amount)}</b></div>`).join('')}` : ''}` : ''}
        <h4 style="margin-top:14px">Pengeluaran per Dompet</h4>
        ${expenseWalletHtml(j.expenseByWallet)}
        <h4 style="margin-top:14px">Murid menunggak — ${rp(j.arrearsTotal)} (${j.arrearsCount} tagihan)</h4>
        ${j.arrears.length ? j.arrears.map(a => `<div class="kv"><span>${esc(a.studentName)} (${a.nim}) · ${a.class}${a.arrearsMonths ? ` · menunggak ${a.arrearsMonths} bulan sejak ${a.firstArrearsMonth || ''}` : ''}</span><b>${rp(a.arrears)}</b></div>`).join('') : '<p class="muted">Tidak ada murid yang menunggak.</p>'}
        <h4 style="margin-top:14px">Kelebihan bayar / kredit murid — ${rp(j.creditTotal || 0)}</h4>
        ${(j.credits || []).length ? j.credits.map(c => `<div class="kv"><span>${esc(c.studentName)} (${c.nim}) · ${c.class}</span><b>${rp(c.amount)}</b></div>`).join('') : '<p class="muted">Tidak ada kelebihan bayar.</p>'}
      </div>`;
    $('#finBox').innerHTML = S.finTab === 'io' ? ioHtml : S.finTab === 'laporan' ? laporanHtml : ringkasanHtml;
    refreshExpandableText();
    // ---- Pindah Dana (popup tambah/ubah) ----
    const openTransferModal = t => {
      openModal(`<h3>${t ? 'Ubah Pindah Dana' : 'Pindah Dana'}</h3>
        <p class="muted">Setor tunai ke bank atau tarik tunai — menggeser saldo antar dompet tanpa mengubah total.</p>
        <div class="row">
          <div><label>Dari</label><select id="trFrom"><option value="tunai" ${t && t.from === 'tunai' ? 'selected' : ''}>Kas Tunai</option><option value="rekening" ${t && t.from === 'rekening' ? 'selected' : ''}>Rekening</option></select></div>
          <div><label>Ke</label><select id="trTo"><option value="rekening" ${t && t.to === 'rekening' ? 'selected' : ''}>Rekening</option><option value="tunai" ${t && t.to === 'tunai' ? 'selected' : ''}>Kas Tunai</option></select></div>
          <div><label>Nominal (Rp)</label><input id="trAmt" type="number" min="0" value="${t ? t.amount : ''}"></div>
          <div><label>Tanggal</label><input id="trDate" type="date" value="${t ? t.date : todayStr()}"></div>
        </div>
        <div style="margin-top:14px" class="row"><button class="btn" id="trSave">${t ? 'Simpan Perubahan' : 'Pindah Dana'}</button><button class="btn ghost" id="trCancel">Batal</button></div>
        <div id="trErr"></div>`);
      $('#trCancel').onclick = () => closeModal();
      $('#trSave').onclick = async () => {
        const payload = { from: $('#trFrom').value, to: $('#trTo').value, amount: Number($('#trAmt').value), date: $('#trDate').value };
        const r = t ? await api(`/api/transfers/${t.id}`, 'PUT', payload) : await api('/api/transfer', 'POST', payload);
        if (!r.ok) return errBox($('#trErr'), r.error);
        closeModal();
        load();
      };
    };
    if (S.finTab === 'io') {
      // ---- Filter Pemasukan / Pengeluaran / Semua + unduh laporan ----
      document.querySelectorAll('#finKindTabs button').forEach(b => b.onclick = () => { S.finKind = b.dataset.kind; load(); });
      $('#finDlXlsx').onclick = () => downloadFile(`/api/finance/report?month=${S.month}&kind=${finKind}&format=xlsx`, `laporan-keuangan-${S.month}-${finKind}.xlsx`);
      $('#finDlCsv').onclick = () => downloadFile(`/api/finance/report?month=${S.month}&kind=${finKind}&format=csv`, `laporan-keuangan-${S.month}-${finKind}.csv`);
      $('#exAddBtn').onclick = () => openExpenseModal(null, { onSaved: load });
      // ---- Ubah / hapus pengeluaran ----
      document.querySelectorAll('[data-expedit]').forEach(b => b.onclick = () => {
        const e = j.expenses.find(x => x.id === b.dataset.expedit);
        if (!e) return;
        openExpenseModal(e, { onSaved: load });
      });
      document.querySelectorAll('[data-exp]').forEach(b => b.onclick = async () => { if (!confirm('Hapus pengeluaran ini?')) return; await api(`/api/expenses/${b.dataset.exp}`, 'DELETE'); load(); });
    }
    if (S.finTab === 'ringkasan') {
      // ---- Saldo Awal (popup) ----
      $('#obBtn').onclick = () => {
        openModal(`<h3>Saldo Awal</h3>
          <p class="muted">Saldo kas dan rekening yang sudah ada sebelum memakai aplikasi. Saldo awal BUKAN pemasukan/pengeluaran — hanya menambah saldo dompet.</p>
          <div class="row"><div><label>Kas Tunai (Rp)</label><input type="number" id="obCash" min="0" value="${j.openingCash}"></div>
          <div><label>Rekening (Rp)</label><input type="number" id="obBank" min="0" value="${j.openingBank}"></div></div>
          <div style="margin-top:14px" class="row"><button class="btn" id="obSave">Simpan Saldo Awal</button><button class="btn ghost" id="obCancel">Batal</button></div>
          <div id="obMsg"></div>`);
        $('#obCancel').onclick = () => closeModal();
        $('#obSave').onclick = async () => {
          const r = await api('/api/opening-balance', 'POST', { openingCash: Number($('#obCash').value), openingBank: Number($('#obBank').value) });
          if (!r.ok) return errBox($('#obMsg'), r.error);
          closeModal();
          load();
        };
      };
      // ---- Mutasi Bank (popup bunga, pajak bunga, biaya admin) ----
      $('#bsBtn').onclick = () => {
        const cur = j.bankStatement || {};
        openModal(`<h3>Mutasi Bank</h3>
          <p class="muted">Salin tiga angka dari cetakan mutasi bank bulan itu. Bunga tercatat pemasukan Rekening, pajak bunga dan biaya admin pengeluaran Rekening. Nominal boleh bersen, mis. 603,24. Mengubah bulan yang sama mengoreksi catatan, tidak dobel.</p>
          <p class="muted">Biaya admin yang diisi di sini menggantikan potongan otomatis Biaya Admin Bank bulan itu supaya tidak dobel. Kosongkan biaya admin bila potongan otomatis tetap berlaku; isi 0 bila di mutasi memang tidak ada biaya admin.</p>
          <h4 style="margin:14px 0 4px">Upload PDF Mutasi</h4>
          <p class="muted">Upload PDF mutasi bank: sistem membaca hanya pos admin bank (bunga, pajak bunga, biaya admin, biaya transfer) sebagai pratinjau yang bisa dikoreksi sebelum disimpan. PDF asli diarsipkan per bulan. Bulan yang dipakai adalah bulan transaksi di PDF, jadi laporan bulan itu yang terkoreksi.</p>
          <div class="row"><button class="btn ghost small" id="bsPdfBtn" type="button">Upload PDF Mutasi</button><input type="file" id="bsPdfInput" accept="application/pdf,.pdf" style="display:none"></div>
          <div id="bsPdfMsg"></div>
          <div id="bsPdfPreview"></div>
          <h4 style="margin:16px 0 4px">Arsip PDF Mutasi</h4>
          <div id="bsArchives"><p class="muted">Memuat arsip…</p></div>
          <h4 style="margin:16px 0 4px">Isi Manual</h4>
          <div class="row">
            <div><label>Bulan mutasi</label><input type="month" id="bsMonth" value="${S.month}"></div>
            <div><label>Bunga (Rp)</label><input id="bsInterest" inputmode="decimal" placeholder="mis. 603,24" value="${fmtSen(cur.interest)}"></div>
            <div><label>Pajak Bunga (Rp)</label><input id="bsTax" inputmode="decimal" placeholder="mis. 120,65" value="${fmtSen(cur.interestTax)}"></div>
            <div><label>Biaya Admin (Rp)</label><input id="bsFee" inputmode="decimal" placeholder="mis. 14.000" value="${fmtSen(cur.adminFee)}"></div>
          </div>
          <h4 style="margin:16px 0 4px">Biaya Transfer Antarbank (per transaksi)</h4>
          <p class="muted">Satu baris per transfer: tanggal, transfer ke siapa, dan biaya adminnya, persis seperti di mutasi. Tiap baris tercatat pengeluaran Rekening kategori Biaya Transfer.</p>
          <div id="bsTfAuto"></div>
          <div id="bsTfRows"></div>
          <button class="btn ghost small" id="bsTfAdd" type="button">+ Tambah Biaya Transfer</button>
          <div class="kv" style="margin-top:8px"><span>Total biaya transfer</span><b id="bsTfTotal">Rp0</b></div>
          <div style="margin-top:14px" class="row"><button class="btn" id="bsSave">Simpan Mutasi Bank</button><button class="btn ghost" id="bsCancel">Batal</button><button class="btn danger" id="bsDelete" style="display:${cur.hasStatement ? '' : 'none'}">Hapus Isian Bulan Ini</button></div>
          <div id="bsMsg"></div>`);
        const tfRowHtml = t => `<div class="row bs-tf-row" data-id="${t && t.id ? esc(t.id) : ''}" data-source="${t && t.source === 'pdf' ? 'pdf' : 'manual'}" style="align-items:flex-end;margin-bottom:8px">
            <div><label>Tanggal</label><input type="date" class="bs-tf-date" value="${t ? t.date : ''}"></div>
            <div style="flex:2"><label>Transfer ke</label><input class="bs-tf-recipient" placeholder="nama penerima" value="${t ? esc(t.recipient) : ''}">${t && t.source === 'pdf' ? '<span class="badge">dari PDF</span>' : ''}</div>
            <div><label>Biaya (Rp)</label><input class="bs-tf-amount" inputmode="decimal" placeholder="mis. 6.500" value="${t ? fmtSen(t.amount) : ''}"></div>
            <button class="btn danger small bs-tf-del" type="button">Hapus</button>
          </div>`;
        const updTfTotal = () => {
          let total = 0, n = 0;
          document.querySelectorAll('#bsTfAuto .kv b').forEach(b => { total += Number(String(b.textContent).replace(/[^0-9]/g, '')) || 0; n += 1; });
          document.querySelectorAll('.bs-tf-amount').forEach(inp => { const v = parseSen(inp.value); if (v > 0) { total += v; n += 1; } });
          $('#bsTfTotal').textContent = rp(total) + (n ? ` (${n} transaksi)` : '');
        };
        const bindTfRows = () => {
          document.querySelectorAll('.bs-tf-del').forEach(b => b.onclick = () => { b.closest('.bs-tf-row').remove(); updTfTotal(); });
          document.querySelectorAll('.bs-tf-amount').forEach(inp => inp.oninput = updTfTotal);
          updTfTotal();
        };
        const fill = st => {
          $('#bsInterest').value = fmtSen(st ? st.interest : null);
          $('#bsTax').value = fmtSen(st ? st.interestTax : null);
          $('#bsFee').value = fmtSen(st ? st.adminFee : null);
          $('#bsDelete').style.display = st && st.hasManualStatement ? '' : 'none';
          const allTf = st && st.transferFees ? st.transferFees : [];
          $('#bsTfAuto').innerHTML = allTf.filter(t => t.auto).map(t => `<div class="kv"><span>${t.date} · transfer ke ${esc(t.recipient)} <span class="badge">otomatis dari ${esc(t.source)}</span></span><b>${rp(t.amount)}</b></div>`).join('');
          $('#bsTfRows').innerHTML = allTf.filter(t => !t.auto).map(tfRowHtml).join('');
          bindTfRows();
        };
        fill(cur);
        // ---- Upload PDF Mutasi: pratinjau dulu, simpan setelah disetujui ----
        let pdfFile = null; // { filename, dataBase64 }
        let pdfArchives = [];
        const renderArchives = () => {
          const box = $('#bsArchives');
          if (!box) return;
          box.innerHTML = pdfArchives.length ? pdfArchives.map(a => `<div class="kv"><span>${a.month} · ${esc(a.filename)}<br><span class="muted">${a.uploadedAt ? new Date(a.uploadedAt).toLocaleString('id-ID') : ''} · ${Math.max(1, Math.round((a.size || 0) / 1024))} KB</span></span><span><button class="btn ghost small" type="button" data-arch-view="${a.month}">Lihat</button> <button class="btn ghost small" type="button" data-arch-dl="${a.month}" data-arch-name="${esc(a.filename)}">Unduh</button></span></div>`).join('')
            : '<p class="muted">Belum ada arsip PDF mutasi.</p>';
          box.querySelectorAll('[data-arch-view]').forEach(b => b.onclick = () => window.open(`/api/bank-statement/archive?month=${b.dataset.archView}&inline=1`, '_blank'));
          box.querySelectorAll('[data-arch-dl]').forEach(b => b.onclick = () => downloadFile(`/api/bank-statement/archive?month=${b.dataset.archDl}`, b.dataset.archName));
        };
        api('/api/bank-statement/archives').then(r => { if (r.ok) { pdfArchives = r.archives; renderArchives(); } });
        // Cocokkan baris PDF dengan biaya transfer yang sudah tercatat
        // (manual / dari PDF sebelumnya / otomatis) per tanggal + jumlah.
        const matchPdfFees = (rows, existingFees) => {
          const pool = [...(existingFees || [])];
          return rows.map(row => {
            const i = pool.findIndex(e => e.date === row.date && Math.abs(Number(e.amount) - Number(row.amount)) < 0.005);
            if (i < 0) return { ...row, matched: false, matchedLabel: '', include: true };
            const e = pool.splice(i, 1)[0];
            const label = e.auto ? `sudah tercatat (otomatis dari ${e.source})` : e.source === 'pdf' ? 'sudah tercatat (dari PDF sebelumnya)' : 'sudah tercatat (manual)';
            return { ...row, matched: true, matchedLabel: label, include: false };
          });
        };
        const pdfRowHtml = t => `<div class="row pdf-tf-row" style="align-items:flex-end;margin-bottom:8px">
            <div><label>Catat?</label><input type="checkbox" class="pdf-tf-include" ${t.include ? 'checked' : ''} style="width:auto"></div>
            <div><label>Tanggal</label><input type="date" class="pdf-tf-date" value="${t.date || ''}"></div>
            <div style="flex:2"><label>Transfer ke</label><input class="pdf-tf-recipient" value="${esc(t.recipient || '')}">${t.matched ? `<span class="badge amber">${esc(t.matchedLabel)}</span>` : ''}</div>
            <div><label>Biaya (Rp)</label><input class="pdf-tf-amount" inputmode="decimal" value="${fmtSen(t.amount)}"></div>
            <button class="btn danger small pdf-tf-del" type="button">Hapus</button>
          </div>`;
        const readPdfRows = () => [...document.querySelectorAll('.pdf-tf-row')].map(row => ({
          include: row.querySelector('.pdf-tf-include').checked,
          date: row.querySelector('.pdf-tf-date').value,
          recipient: row.querySelector('.pdf-tf-recipient').value.trim(),
          amount: parseSen(row.querySelector('.pdf-tf-amount').value),
        }));
        const renderPdfPreview = (parsed, existing, month) => {
          const rows = matchPdfFees(parsed.transferFees || [], existing ? existing.transferFees : []);
          const pick = (pdfVal, existVal) => pdfVal != null ? pdfVal : (existVal != null ? existVal : null);
          $('#bsPdfPreview').innerHTML = `
            <h4 style="margin:16px 0 4px">Pratinjau PDF Mutasi — ${esc(pdfFile.filename)}</h4>
            ${parsed.readable
              ? '<p class="muted">Pos admin bank terbaca dari PDF. Periksa dan koreksi bila perlu — belum ada yang tercatat sebelum tombol Simpan ditekan. Baris bertanda "sudah tercatat" tidak ditambah lagi, kecuali centangnya diubah.</p>'
              : `<div class="err">${esc(parsed.message || 'PDF tidak terbaca otomatis.')}</div><p class="muted">Arsip PDF tetap bisa disimpan; isi angkanya manual di bawah ini.</p>`}
            <div class="row">
              <div><label>Bulan mutasi</label><input type="month" id="pdfMonth" value="${month}"></div>
              <div><label>Bunga (Rp)</label><input id="pdfInterest" inputmode="decimal" placeholder="mis. 603,24" value="${fmtSen(pick(parsed.interest, existing && existing.interest))}"></div>
              <div><label>Pajak Bunga (Rp)</label><input id="pdfTax" inputmode="decimal" placeholder="mis. 120,65" value="${fmtSen(pick(parsed.interestTax, existing && existing.interestTax))}"></div>
              <div><label>Biaya Admin (Rp)</label><input id="pdfFee" inputmode="decimal" placeholder="mis. 14.000" value="${fmtSen(pick(parsed.adminFee, existing && existing.adminFee))}"></div>
            </div>
            <h4 style="margin:14px 0 4px">Biaya Transfer dari PDF (${rows.length} baris)</h4>
            <div id="pdfTfRows">${rows.map(pdfRowHtml).join('') || '<p class="muted">Tidak ada baris biaya transfer terbaca.</p>'}</div>
            <button class="btn ghost small" id="pdfTfAdd" type="button">+ Tambah Biaya Transfer</button>
            <div style="margin-top:14px" class="row"><button class="btn" id="pdfSave" type="button">Simpan Arsip + Mutasi Bank</button><button class="btn ghost" id="pdfCancel" type="button">Batalkan Pratinjau</button></div>
            <div id="pdfMsg"></div>`;
          const bindRows = () => document.querySelectorAll('.pdf-tf-del').forEach(b => b.onclick = () => b.closest('.pdf-tf-row').remove());
          bindRows();
          $('#pdfTfAdd').onclick = () => {
            $('#pdfTfRows').insertAdjacentHTML('beforeend', pdfRowHtml({ include: true, date: ($('#pdfMonth').value || month) + '-01', recipient: '', amount: null }));
            bindRows();
          };
          $('#pdfCancel').onclick = () => { pdfFile = null; $('#bsPdfPreview').innerHTML = ''; $('#bsPdfInput').value = ''; };
          $('#pdfMonth').onchange = async () => {
            const newMonth = $('#pdfMonth').value;
            if (!newMonth) return;
            const current = {
              interest: parseSen($('#pdfInterest').value), interestTax: parseSen($('#pdfTax').value),
              adminFee: parseSen($('#pdfFee').value), transferFees: readPdfRows().filter(t => t.recipient || t.amount),
            };
            const r = await api(`/api/bank-statement?month=${newMonth}`);
            renderPdfPreview({ ...parsed, ...current }, r.ok ? r.bankStatement : null, newMonth);
          };
          $('#pdfSave').onclick = async () => {
            const saveMonth = $('#pdfMonth').value;
            const transferFees = readPdfRows().filter(t => t.recipient || t.amount);
            if (transferFees.some(t => t.include && (!t.date || !t.recipient || !(t.amount > 0)))) return errBox($('#pdfMsg'), 'Tiap biaya transfer yang dicatat wajib ada tanggal, transfer ke siapa, dan biaya lebih dari 0.');
            if (transferFees.some(t => t.include && t.date.slice(0, 7) !== saveMonth)) return errBox($('#pdfMsg'), 'Tanggal biaya transfer harus di dalam bulan mutasi ' + saveMonth + '.');
            const payload = {
              month: saveMonth, filename: pdfFile.filename, dataBase64: pdfFile.dataBase64,
              interest: parseSen($('#pdfInterest').value), interestTax: parseSen($('#pdfTax').value),
              adminFee: parseSen($('#pdfFee').value), transferFees, replaceArchive: false,
            };
            if ([payload.interest, payload.interestTax, payload.adminFee].some(v => v != null && (isNaN(v) || v < 0))) return errBox($('#pdfMsg'), 'Nominal harus berupa angka 0 atau lebih, mis. 603,24.');
            if (pdfArchives.some(a => a.month === saveMonth && a.exists)) {
              if (!confirm('Arsip PDF bulan ' + saveMonth + ' sudah ada. Ganti dengan berkas baru ini?')) return;
              payload.replaceArchive = true;
            }
            let r = await api('/api/bank-statement/pdf/save', 'POST', payload);
            if (!r.ok && r.code === 'archive-exists') {
              if (!confirm(r.error)) return;
              payload.replaceArchive = true;
              r = await api('/api/bank-statement/pdf/save', 'POST', payload);
            }
            if (!r.ok) return errBox($('#pdfMsg'), r.error);
            closeModal();
            load();
          };
        };
        $('#bsPdfBtn').onclick = () => $('#bsPdfInput').click();
        $('#bsPdfInput').onchange = async () => {
          const file = $('#bsPdfInput').files[0];
          if (!file) return;
          if (file.size > 10 * 1024 * 1024) { errBox($('#bsPdfMsg'), 'Ukuran PDF melebihi batas 10 MB. Kecilkan dulu berkasnya, lalu upload lagi.'); return; }
          errBox($('#bsPdfMsg'), '');
          $('#bsPdfPreview').innerHTML = '<p class="muted">Membaca PDF mutasi…</p>';
          const dataBase64 = await new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = rej; rd.readAsDataURL(file); });
          pdfFile = { filename: file.name, dataBase64 };
          const r = await api('/api/bank-statement/pdf/preview', 'POST', { filename: file.name, dataBase64 });
          if (!r.ok) { $('#bsPdfPreview').innerHTML = ''; pdfFile = null; return errBox($('#bsPdfMsg'), r.error); }
          pdfArchives = r.archives || pdfArchives;
          renderArchives();
          renderPdfPreview(r, r.existing, r.detectedMonth || S.month);
        };
        $('#bsTfAdd').onclick = () => {
          const month = $('#bsMonth').value || S.month;
          $('#bsTfRows').insertAdjacentHTML('beforeend', tfRowHtml({ date: month + '-01', recipient: '', amount: null }));
          bindTfRows();
        };
        $('#bsMonth').onchange = async () => {
          const r = await api(`/api/bank-statement?month=${$('#bsMonth').value}`);
          if (r.ok) fill(r.bankStatement);
        };
        $('#bsCancel').onclick = () => closeModal();
        $('#bsSave').onclick = async () => {
          const transferFees = [...document.querySelectorAll('.bs-tf-row')].map(row => ({
            id: row.dataset.id || undefined,
            source: row.dataset.source || 'manual',
            date: row.querySelector('.bs-tf-date').value,
            recipient: row.querySelector('.bs-tf-recipient').value.trim(),
            amount: parseSen(row.querySelector('.bs-tf-amount').value),
          })).filter(t => t.recipient || t.amount);
          if (transferFees.some(t => !t.date || !t.recipient || !(t.amount > 0))) return errBox($('#bsMsg'), 'Tiap biaya transfer wajib ada tanggal, transfer ke siapa, dan biaya lebih dari 0.');
          const payload = { month: $('#bsMonth').value, interest: parseSen($('#bsInterest').value), interestTax: parseSen($('#bsTax').value), adminFee: parseSen($('#bsFee').value), transferFees };
          if ([payload.interest, payload.interestTax, payload.adminFee].some(v => v != null && (isNaN(v) || v < 0))) return errBox($('#bsMsg'), 'Nominal harus berupa angka 0 atau lebih, mis. 603,24.');
          const r = await api('/api/bank-statement', 'POST', payload);
          if (!r.ok) return errBox($('#bsMsg'), r.error);
          closeModal();
          load();
        };
        $('#bsDelete').onclick = async () => {
          if (!confirm('Hapus isian Mutasi Bank bulan ' + $('#bsMonth').value + '? Saldo Rekening kembali seperti sebelum isian itu.')) return;
          const r = await api(`/api/bank-statement?month=${$('#bsMonth').value}`, 'DELETE');
          if (!r.ok) return errBox($('#bsMsg'), r.error);
          closeModal();
          load();
        };
      };
      $('#trAddBtn').onclick = () => openTransferModal(null);
      // ---- Daftar Pindah Dana bulan ini ----
      const tr = await api(`/api/transfers?month=${S.month}`);
      const trList = (tr.ok ? tr.transfers : []);
      const walletName = w => w === 'tunai' ? 'Kas Tunai' : 'Rekening';
      $('#trList').innerHTML = trList.length ? `<table><tr><th>Tanggal</th><th>Dari → Ke</th><th>Nominal</th><th></th></tr>${trList.map(t => `<tr><td>${t.date}</td><td>${walletName(t.from)} → ${walletName(t.to)}</td><td>${rp(t.amount)}</td><td><button class="btn ghost small" data-tredit="${t.id}">Ubah</button> <button class="btn danger small" data-trdel="${t.id}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="muted">Belum ada pindah dana bulan ini.</p>';
      document.querySelectorAll('[data-tredit]').forEach(b => b.onclick = () => {
        const t = trList.find(x => x.id === b.dataset.tredit);
        if (!t) return;
        openTransferModal(t);
      });
      document.querySelectorAll('[data-trdel]').forEach(b => b.onclick = async () => {
        if (!confirm('Hapus pindah dana ini? Saldo dompet akan kembali seperti sebelum perpindahan.')) return;
        await api(`/api/transfers/${b.dataset.trdel}`, 'DELETE');
        load();
      });
    }
  };
  bindMonth(load);
  await load();
}

// ---------- Unduh PDF Laporan Bulanan ----------
// Tombol Cetak tetap window.print(). Tombol Unduh PDF membuat file PDF
// langsung di browser (tanpa dialog cetak) dengan tampilan sama seperti
// hasil cetak: kepala logo dokumen + nama sekolah di tengah, garis ganda,
// kartu bagian utuh tidak terpotong di tengah halaman (bagian yang lebih
// panjang dari satu halaman terpotong di antara baris, kepala tabel
// berulang di halaman lanjutan). Teks vektor Helvetica supaya tajam dan
// bisa diseleksi; tidak ada library tambahan.
const pdfWinAnsi = { '·': '\xB7', '—': '\x97', '–': '\x96', '‘': '\x91', '’': '\x92', '“': '\x93', '”': '\x94', '•': '\x95', '×': '\xD7', '…': '\x85' };
function pdfText(s) {
  return String(s ?? '')
    .replace(/[·—–‘’“”•×…]/g, c => pdfWinAnsi[c])
    .replace(/[^\x20-\x7E\x80-\xFF]/g, '?')
    .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
const pdfMeasCtx = document.createElement('canvas').getContext('2d');
// Lebar teks Helvetica didekati metrik Arial (kompatibel secara metrik).
function pdfW(str, size, bold) {
  pdfMeasCtx.font = `${bold ? '700 ' : ''}${size}px Arial`;
  return pdfMeasCtx.measureText(String(str ?? '')).width;
}
function pdfWrap(str, size, bold, maxW) {
  const words = String(str ?? '').split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (pdfW(t, size, bold) <= maxW || !cur) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
// Logo dokumen -> JPEG untuk disematkan ke PDF (latar putih, halaman putih).
async function pdfLogoJpeg(src) {
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const nw = img.naturalWidth || 300, nh = img.naturalHeight || 150;
    const scale = Math.min(1, 560 / Math.max(nw, nh));
    const w = Math.max(1, Math.round(nw * scale)), h = Math.max(1, Math.round(nh * scale));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const bin = atob(c.toDataURL('image/jpeg', 0.92).split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, w, h, aspect: w / h };
  } catch (e) { return null; }
}
function buildLaporanPdf(j, month, settings, logo) {
  const PW = 595.28, PH = 841.89, ML = 34, MT = 40, MB = 46;
  const CW = PW - ML * 2, PADX = 12, IW = CW - PADX * 2;
  const INK = '#141a38', MUT = '#6b7194', LINE = '#e7e5f4', PUR = '#6d5df6', SOFT = '#ede9fe';
  const f = n => Math.round(n * 100) / 100;
  const col = hex => { const n = parseInt(hex.slice(1), 16); return `${f(((n >> 16) & 255) / 255)} ${f(((n >> 8) & 255) / 255)} ${f((n & 255) / 255)}`; };
  // Primitif gambar; yTop diukur dari atas halaman.
  const T = (ops, str, x, yTop, size, bold, color, align, spacing) => {
    const w = pdfW(str, size, bold) + (spacing ? spacing * String(str).length : 0);
    let tx = x;
    if (align === 'center') tx = x - w / 2;
    if (align === 'right') tx = x - w;
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${col(color)} rg ${spacing ? f(spacing) : 0} Tc ${f(tx)} ${f(PH - yTop - size * 0.85)} Td (${pdfText(str)}) Tj ET`);
  };
  const LN = (ops, x1, yTop, x2, color, width, dash) => {
    ops.push(`q ${col(color)} RG ${width} w ${dash ? '[2.5 2.5] 0 d ' : ''}${f(x1)} ${f(PH - yTop)} m ${f(x2)} ${f(PH - yTop)} l S Q`);
  };
  const RR = (ops, x, yTop, w, h, r, fillC, strokeC) => {
    const yb = PH - yTop - h, yt = PH - yTop, k = r * 0.5523;
    const d = `${f(x + r)} ${f(yb)} m ${f(x + w - r)} ${f(yb)} l ${f(x + w - r + k)} ${f(yb)} ${f(x + w)} ${f(yb + r - k)} ${f(x + w)} ${f(yb + r)} c ${f(x + w)} ${f(yt - r)} l ${f(x + w)} ${f(yt - r + k)} ${f(x + w - r + k)} ${f(yt)} ${f(x + w - r)} ${f(yt)} c ${f(x + r)} ${f(yt)} l ${f(x + r - k)} ${f(yt)} ${f(x)} ${f(yt - r + k)} ${f(x)} ${f(yt - r)} c ${f(x)} ${f(yb + r)} l ${f(x)} ${f(yb + r - k)} ${f(x + r - k)} ${f(yb)} ${f(x + r)} ${f(yb)} c h`;
    ops.push(`q ${fillC ? col(fillC) + ' rg ' : ''}${strokeC ? col(strokeC) + ' RG 0.8 w ' : ''}${d} ${fillC && strokeC ? 'B' : fillC ? 'f' : 'S'} Q`);
  };
  // Pembangun item isi kartu: {h, keepNext, draw(ops, x, yTop)}.
  const h3 = title => ({ h: 25, keepNext: true, draw: (ops, x, y) => T(ops, title, x, y + 2, 13, true, INK) });
  const h4 = (title, mt) => ({ h: 20 + (mt || 0), keepNext: true, draw: (ops, x, y) => T(ops, title, x, y + (mt || 0) + 2, 11, true, INK) });
  const muted = (str, mt) => {
    const lines = pdfWrap(str, 9.5, false, IW);
    return { h: (mt || 0) + lines.length * 13 + 4, draw: (ops, x, y) => lines.forEach((ln, i) => T(ops, ln, x, y + (mt || 0) + i * 13, 9.5, false, MUT)) };
  };
  const kv = (label, value, opts) => {
    opts = opts || {};
    const vw = pdfW(value, 10.5, true);
    const lines = pdfWrap(label, 10.5, false, IW - vw - 14);
    const h = Math.max(lines.length, 1) * 13.5 + 9;
    return {
      h, draw: (ops, x, y) => {
        lines.forEach((ln, i) => T(ops, ln, x, y + 3 + i * 13.5, 10.5, false, INK));
        T(ops, value, x + IW, y + 3, 10.5, true, INK, 'right');
        if (!opts.last) LN(ops, x, y + h - 1, x + IW, LINE, 0.7, true);
      },
    };
  };
  const table = (headers, rows, colFr, aligns) => {
    const colX = [];
    let acc = 0;
    colFr.forEach(fr => { colX.push(acc * IW); acc += fr; });
    const colW = colFr.map(fr => fr * IW);
    const head = {
      h: 20, keepNext: true, isTableHead: true, draw: (ops, x, y) => {
        headers.forEach((hd, i) => {
          const ax = aligns[i] === 'right' ? x + colX[i] + colW[i] - 4 : x + colX[i] + (i ? 4 : 0);
          T(ops, hd.toUpperCase(), ax, y + 3, 8.5, true, MUT, aligns[i] === 'right' ? 'right' : 'left', 0.4);
        });
        LN(ops, x, y + 19, x + IW, LINE, 0.8);
      },
    };
    const rowItems = rows.map(r => {
      const cellLines = r.map((c, i) => pdfWrap(c, 10.5, false, colW[i] - 10));
      const h = Math.max(...cellLines.map(l => l.length)) * 13.5 + 11;
      return {
        h, isTableRow: true, draw: (ops, x, y) => {
          cellLines.forEach((lines, i) => lines.forEach((ln, li) => {
            const ax = aligns[i] === 'right' ? x + colX[i] + colW[i] - 4 : x + colX[i] + (i ? 4 : 0);
            T(ops, ln, ax, y + 4 + li * 13.5, 10.5, false, INK, aligns[i] === 'right' ? 'right' : 'left');
          }));
          LN(ops, x, y + h - 1, x + IW, LINE, 0.7);
        },
      };
    });
    return [head, ...rowItems];
  };
  const gridRow = cards => {
    const gap = 9, cw = (IW - gap * 2) / 3;
    const prep = cards.map(c => {
      let vs = 17;
      while (vs > 11 && pdfW(c.value, vs, true) > cw - 18) vs -= 0.5;
      const noteLines = c.note ? pdfWrap(c.note, 9, false, cw - 18).slice(0, 2) : [];
      return { ...c, vs, noteLines };
    });
    const h = 62 + (prep.some(c => c.noteLines.length > 1) ? 11 : 0);
    return {
      h: h + 4, draw: (ops, x, y) => {
        prep.forEach((c, i) => {
          const cx = x + i * (cw + gap);
          RR(ops, cx, y, cw, h, 11, '#ffffff', LINE);
          T(ops, c.label, cx + 10, y + 8, 9.5, false, MUT);
          T(ops, c.value, cx + 10, y + 21, c.vs, true, INK);
          c.noteLines.forEach((ln, li) => T(ops, ln, cx + 10, y + 43 + li * 11, 9, false, MUT));
        });
      },
    };
  };
  const barItem = (label, amount, max, sub) => {
    const labelW = 118, valW = 128, trackX = labelW + 8, trackW = IW - trackX - valW - 8;
    const pct = max > 0 ? amount / max : 0;
    return {
      h: 23, draw: (ops, x, y) => {
        pdfWrap(label, 10.5, false, labelW).slice(0, 2)
          .forEach((ln, i) => T(ops, ln, x, y + 3 + i * 12, 10.5, false, INK));
        RR(ops, x + trackX, y + 3, trackW, 13, 6.5, SOFT, LINE);
        if (pct > 0) RR(ops, x + trackX, y + 3, Math.max(13, trackW * Math.min(1, pct)), 13, 6.5, PUR, null);
        const subW = sub ? pdfW(' ' + sub, 9, false) : 0;
        T(ops, rp(amount), x + IW - subW, y + 4, 10.5, true, INK, 'right');
        if (sub) T(ops, ' ' + sub, x + IW, y + 5, 9, false, MUT, 'right');
      },
    };
  };
  // Isi laporan: sama persis dengan tampilan layar / hasil cetak.
  const fin = j.finance, pay = j.payroll, att = j.attendance;
  const shu = j.shu, sag = (shu && shu.adminGroup) || { monthlyFee: 0, interestTax: 0, transferFeeCount: 0, transferFeeTotal: 0, total: 0 };
  const rec = shu ? shu.reconciliation : null;
  const maxInOut = Math.max(fin.incomeTotal, fin.expenseTotal, 0);
  const maxCat = Math.max(0, ...j.expenseByCategory.map(c => c.amount));
  const attList = [['Hadir', att.Hadir], ['Izin', att.Izin], ['Sakit', att.Sakit], ['Alpa', att.Alpa], ['Libur', att.Libur]];
  const moneyTable = (title, headLabel, rows, totalLabel, total) => ({
    items: [
      h3(title),
      ...(rows.length
        ? [...table([headLabel, 'Jumlah', 'Nominal'], rows, [0.34, 0.30, 0.36], ['left', 'left', 'right']),
           kv(totalLabel, rp(total), { last: true })]
        : [muted('Tidak ada data bulan ini.')]),
    ],
  });
  const sections = [
    { items: [
      h3(`Ringkasan Keuangan (${month})`),
      gridRow([
        { label: 'Pemasukan', value: rp(fin.incomeTotal) },
        { label: 'Pengeluaran', value: rp(fin.expenseTotal) },
        { label: fin.surplus >= 0 ? 'Surplus' : 'Defisit', value: rp(Math.abs(fin.surplus || 0)), note: fin.surplus >= 0 ? 'Pemasukan lebih besar dari pengeluaran' : 'Pengeluaran lebih besar dari pemasukan' },
      ]),
      gridRow([
        { label: 'Saldo kas kumulatif', value: rp(fin.total), note: 'Sampai akhir ' + month },
        { label: 'Kas Tunai', value: rp(fin.tunai) },
        { label: 'Rekening', value: rp(fin.rekening) },
      ]),
    ] },
    ...(shu ? [{ items: [
      h3(`Laporan SHU (${month})`),
      kv('Bagian SMC dari pembayaran murid', rp(shu.schoolShare)),
      kv('  Tagihan bulan ini', rp(shu.schoolDetail.current)),
      kv('  Pelunasan tunggakan', rp(shu.schoolDetail.arrears)),
      kv('  Titipan bulan lalu yang jatuh bulan ini', rp(shu.schoolDetail.priorTitipan)),
      kv('Biaya pendaftaran', rp(shu.registration)),
      kv('Bunga bank', rp(shu.interest)),
      kv('SHU kotor', rp(shu.gross)),
      kv('Pengeluaran lewat Rekening Bank', rp(shu.expenseRekening)),
      kv('  Biaya Admin Bank (kelompok admin bank)', rp(sag.total)),
      kv('    Biaya admin bulanan', rp(sag.monthlyFee)),
      kv('    Pajak bunga', rp(sag.interestTax)),
      kv(`    Biaya transfer (${sag.transferFeeCount} transaksi)`, rp(sag.transferFeeTotal)),
      kv('Pengeluaran lewat Kas (Cash)', rp(shu.expenseKas)),
      kv('  Termasuk gaji admin dibayar bersih (sudah di kelompok di atas)', rp(shu.adminPaid)),
      kv('Total pengeluaran', rp(shu.expenses)),
      kv('SHU bersih', rp(shu.net)),
      kv('Saldo akhir SMC bulan kemarin', rp(shu.prevBalance)),
      kv('Saldo akhir SMC', rp(shu.balance)),
      h4(`Titipan murid akhir ${month} — ${rp(shu.titipanTotal)}`, 10),
      ...(shu.titipan.length
        ? table(['Murid', 'Kelas', 'Untuk', 'Nominal', 'Guru', 'SMC'], shu.titipan.map(t => [`${t.studentName} (${t.nim})`, t.class, t.billMonth, rp(t.amount), rp(t.teacherAmount), rp(t.schoolAmount)]), [0.30, 0.14, 0.12, 0.16, 0.14, 0.14], ['left', 'left', 'left', 'right', 'right', 'right'])
        : [muted('Tidak ada titipan murid akhir bulan ini.')]),
      kv('Saldo total akhir (saldo akhir SMC + titipan)', rp(shu.totalBalance)),
      h4(`Uang masih di owner — ${rp(shu.ownerMoneyTotal)}`, 10),
      ...(shu.ownerMoney.length
        ? shu.ownerMoney.map(o => kv(`${o.name}${o.nig ? ` (${o.nig})` : ''}`, rp(o.amount)))
        : [muted('Tidak ada uang SMC di owner.')]),
      kv('Uang yang benar-benar ada', rp(shu.actualMoney)),
      h4('Rekonsiliasi Kas/Rekening', 10),
      kv('Saldo Kas Tunai sebenarnya', rp(rec.tunai)),
      kv('Saldo Rekening sebenarnya', rp(rec.rekening)),
      kv('Saldo Kas + Rekening sebenarnya', rp(rec.total)),
      kv('Selisih terhadap uang yang benar-benar ada', rp(rec.diff)),
      kv('  + Bagian guru sudah dipisah dari pembayaran masuk kas (bukan titipan, kumulatif)', rp(rec.teacherCash)),
      kv('  - Bagian SMC masih dipegang guru', rp(rec.smcHeld)),
      kv('  - Titipan lewat guru (nominal penuh)', rp(rec.titipanHeld)),
      kv('  - Titipan bayar dobel tercatat bulan depan (kas belum masuk bulan ini)', rp(rec.titipanNext)),
      kv('Sisa selisih tak terjelaskan', rp(rec.unexplained), { last: true }),
    ] }] : []),
    ...((fin.bankStatement && fin.bankStatement.hasStatement) ? [{ items: [
      h3(`Mutasi Bank (${month})`),
      ...(fin.bankStatement.interest != null ? [kv('Bunga Bank (masuk Rekening)', rp(fin.bankStatement.interest))] : []),
      ...(fin.bankStatement.interestTax != null ? [kv('Pajak Bunga (keluar Rekening)', rp(fin.bankStatement.interestTax))] : []),
      ...(fin.bankStatement.adminFee != null ? [kv('Biaya Admin Bank (keluar Rekening)', rp(fin.bankStatement.adminFee))] : []),
      ...(fin.bankStatement.transferFeeCount ? [
        kv(`Biaya Transfer — ${fin.bankStatement.transferFeeCount} transaksi (keluar Rekening)`, rp(fin.bankStatement.transferFeeTotal)),
        ...table(['Tanggal', 'Transfer Ke', 'Biaya'], fin.bankStatement.transferFees.map(t => [t.date, t.recipient, rp(t.amount)]), [0.22, 0.48, 0.30], ['left', 'left', 'right']),
      ] : []),
    ] }] : []),
    { items: [
      h3('Diagram'),
      h4('Pemasukan vs Pengeluaran'),
      barItem('Pemasukan', fin.incomeTotal, maxInOut),
      barItem('Pengeluaran', fin.expenseTotal, maxInOut),
      h4('Pengeluaran per kategori', 10),
      ...(j.expenseByCategory.length
        ? j.expenseByCategory.map(c => barItem(c.category, c.amount, maxCat, c.count + ' pengeluaran'))
        : [muted('Tidak ada pengeluaran bulan ini.')]),
    ] },
    (() => {
      const sec = moneyTable('Pemasukan per Kelas', 'Kelas',
        j.incomeByClass.map(r => [r.class, String(r.count), rp(r.amount)]),
        'Total pemasukan masuk kas', fin.incomeTotal);
      if (fin.viaTeacherTotal) sec.items.push(muted(`Di luar total di atas: ${rp(fin.viaTeacherTotal)} dari ${fin.viaTeacherCount} pembayaran lewat guru masih dipegang guru (tidak masuk kas).`, 4));
      return sec;
    })(),
    moneyTable('Pemasukan per Metode', 'Metode',
      j.incomeByMethod.map(r => [r.label, String(r.count), rp(r.amount)]),
      'Total pemasukan masuk kas', fin.incomeTotal),
    moneyTable('Pengeluaran per Kategori', 'Kategori',
      j.expenseByCategory.map(r => [r.category, String(r.count), rp(r.amount)]),
      'Total pengeluaran', fin.expenseTotal),
    { items: [
      h3(`Pengeluaran per Dompet (${month})`),
      h4('Pengeluaran lewat Rekening Bank'),
      ...((fin.expenseByWallet ? fin.expenseByWallet.rekening.rows.filter(r => !['Biaya Admin Bank', 'Pajak Bunga', 'Biaya Transfer'].includes(r.category)) : []).map(r => kv(`${r.category} (${r.count} pengeluaran)`, rp(r.amount)))),
      ...((fin.expenseByWallet && fin.expenseByWallet.rekening.adminGroup && fin.expenseByWallet.rekening.adminGroup.total > 0) ? (() => { const ag = fin.expenseByWallet.rekening.adminGroup; return [
        kv('Biaya Admin Bank (kelompok admin bank)', rp(ag.total)),
        kv('  Biaya admin bulanan', rp(ag.monthlyFee)),
        kv('  Pajak bunga', rp(ag.interestTax)),
        kv(`  Biaya transfer (${ag.transferFeeCount} transaksi)`, rp(ag.transferFeeTotal)),
        ...ag.transferFees.map(t => kv(`    ${t.date} transfer ke ${t.recipient}`, rp(t.amount))),
      ]; })() : []),
      kv('Total Pengeluaran lewat Rekening Bank', rp(fin.expenseByWallet ? fin.expenseByWallet.rekening.total : 0)),
      h4('Pengeluaran lewat Kas (Cash)', 10),
      ...((fin.expenseByWallet && fin.expenseByWallet.kas.rows.length)
        ? fin.expenseByWallet.kas.rows.map(r => kv(`${r.category} (${r.count} pengeluaran)`, rp(r.amount)))
        : [muted('Tidak ada pengeluaran.')]),
      kv('Total Pengeluaran lewat Kas (Cash)', rp(fin.expenseByWallet ? fin.expenseByWallet.kas.total : 0)),
      kv('Total Pengeluaran Gabungan', rp(fin.expenseByWallet ? fin.expenseByWallet.total : fin.expenseTotal), { last: true }),
    ] },
    { items: [
      h3('Murid'),
      h4(`Murid baru bulan ini (${j.students.newStudents.length})`),
      ...(j.students.newStudents.length
        ? j.students.newStudents.map((s, i, arr) => kv(`${s.name} (${s.nim}) · ${s.classes.join(', ')}`, 'Baru', { last: i === arr.length - 1 }))
        : [muted('Tidak ada murid baru bulan ini.')]),
      h4(`Murid aktif per kelas (${j.students.activeCount} murid aktif)`, 10),
      ...(j.students.activeByClass.length
        ? table(['Kelas', 'Murid Aktif'], j.students.activeByClass.map(r => [r.class, String(r.count)]), [0.6, 0.4], ['left', 'left'])
        : [muted('Tidak ada murid aktif.')]),
      h4(`Murid nonaktif saat ini (${j.students.inactive.length})`, 10),
      ...(j.students.inactive.length
        ? j.students.inactive.map((s, i, arr) => kv(`${s.name} (${s.nim})${s.classes.length ? ' · ' + s.classes.join(', ') : ''}`, 'Nonaktif', { last: i === arr.length - 1 }))
        : [muted('Tidak ada murid nonaktif.')]),
      muted(j.students.inactiveNote, 6),
    ] },
    { items: [
      h3(`Kehadiran Bulan Ini (${att.total} catatan)`),
      gridRow(attList.slice(0, 3).map(([label, n]) => ({ label, value: String(n) }))),
      gridRow([...attList.slice(3).map(([label, n]) => ({ label, value: String(n) })), { label: 'Total', value: String(att.total) }]),
      ...(att.total ? [] : [muted('Tidak ada catatan kehadiran bulan ini.')]),
    ] },
    { items: [
      h3(`Penggajian (${month})`),
      kv('Total gaji guru — Reguler', rp(pay.regTotal)),
      kv('Total gaji guru — Home Privat', rp(pay.hpTotal)),
      kv('Total gaji guru', rp(pay.teacherTotal)),
      kv('Gaji guru sudah dibayar (bersih)', rp(pay.teacherPaid)),
      kv('Potongan hutang guru', rp(pay.teacherDebtPaid || 0)),
      kv('Sisa gaji guru harus dibayar', rp(pay.teacherRemaining)),
      kv('Gaji admin', rp(pay.adminSalary)),
      kv('Gaji admin sudah dibayar (bersih)', rp(pay.adminPaid)),
      kv('Potongan hutang admin', rp(pay.adminDebtPaid || 0)),
      kv('Sisa gaji admin', rp(pay.adminRemaining), { last: true }),
    ] },
    { items: [
      h3(`Tunggakan — ${rp(j.arrearsTotal)} (${j.arrearsCount} tagihan)`),
      ...(j.arrears.length
        ? j.arrears.map((x, i, arr) => kv(`${x.studentName} (${x.nim}) · ${x.class}${x.arrearsMonths ? ` · menunggak ${x.arrearsMonths} bulan sejak ${x.firstArrearsMonth || ''}` : ''}`, rp(x.arrears), { last: i === arr.length - 1 }))
        : [muted('Tidak ada murid yang menunggak.')]),
    ] },
    { items: [
      h3(`Kelebihan Bayar / Kredit Murid — ${rp(j.creditTotal || 0)}`),
      ...((j.credits || []).length
        ? j.credits.map((c, i, arr) => kv(`${c.studentName} (${c.nim}) · ${c.class}`, rp(c.amount), { last: i === arr.length - 1 }))
        : [muted('Tidak ada kelebihan bayar.')]),
    ] },
  ];
  // Kepala dokumen halaman pertama (logo + nama sekolah di tengah).
  const st = settings || {};
  const school = st.schoolName || 'Synonym Music Course';
  const contact = docContact(st.address, st.whatsapp, st.email);
  let logoH = 0, logoW = 0;
  if (logo) {
    logoH = 42; logoW = logoH * logo.aspect;
    if (logoW > 210) { logoW = 210; logoH = logoW / logo.aspect; }
  }
  const schoolLines = pdfWrap(school, 15, true, CW);
  const contactLines = contact ? pdfWrap(contact, 9.5, false, CW) : [];
  const headerH = (logo ? logoH + 6 : 0) + schoolLines.length * 19
    + contactLines.length * 13 + 8 + 12 + 19 + 14 + 12;
  const drawHeader = ops => {
    let y = MT;
    if (logo) {
      ops.push(`q ${f(logoW)} 0 0 ${f(logoH)} ${f((PW - logoW) / 2)} ${f(PH - y - logoH)} cm /Im1 Do Q`);
      y += logoH + 6;
    }
    schoolLines.forEach(ln => { T(ops, ln, PW / 2, y, 15, true, INK, 'center'); y += 19; });
    contactLines.forEach(ln => { T(ops, ln, PW / 2, y, 9.5, false, MUT, 'center'); y += 13; });
    y += 8;
    LN(ops, ML, y, ML + CW, PUR, 1.6);
    LN(ops, ML, y + 3.2, ML + CW, PUR, 0.7);
    y += 12;
    T(ops, 'LAPORAN BULANAN', PW / 2, y, 13, true, INK, 'center', 1.8);
    y += 19;
    T(ops, 'Periode ' + month, PW / 2, y, 9.5, false, MUT, 'center');
  };
  // Paginasi: kartu utuh bila muat; bagian panjang terpotong antarbaris.
  const pageBottom = PH - MB;
  const pages = [[]];
  let cursor = MT + headerH;
  const newPage = () => { pages.push([]); cursor = MT; };
  sections.forEach((sec, si) => {
    const secH = 11 + sec.items.reduce((a, i) => a + i.h, 0) + 11;
    if (secH > pageBottom - cursor && secH <= pageBottom - MT) newPage();
    let firstOnPage = true;
    let lastHead = null, prevItem = null;
    sec.items.forEach((item, ii) => {
      const next = sec.items[ii + 1];
      const need = (firstOnPage ? 11 : 0) + item.h + (item.keepNext && next ? next.h : 0) + 11;
      if (cursor + need > pageBottom && pages[pages.length - 1].length) {
        newPage();
        firstOnPage = true;
        if (lastHead && prevItem && prevItem.isTableRow && !item.isTableHead) {
          pages[pages.length - 1].push({ item: lastHead, y: cursor + 11, section: si });
          cursor += 11 + lastHead.h;
          firstOnPage = false;
        }
      }
      const y = cursor + (firstOnPage ? 11 : 0);
      pages[pages.length - 1].push({ item, y, section: si });
      cursor = y + item.h;
      firstOnPage = false;
      if (item.isTableHead) lastHead = item;
      prevItem = item;
      if (ii === sec.items.length - 1) cursor += 11 + 8;
    });
  });
  const pageOps = pages.map((placed, pi) => {
    const ops = [];
    if (pi === 0) drawHeader(ops);
    let i = 0;
    while (i < placed.length) {
      let k = i;
      while (k + 1 < placed.length && placed[k + 1].section === placed[i].section) k++;
      const top = placed[i].y - 11;
      const bottom = placed[k].y + placed[k].item.h + 11;
      RR(ops, ML, top, CW, bottom - top, 15, '#ffffff', LINE);
      i = k + 1;
    }
    placed.forEach(pl => pl.item.draw(ops, ML + PADX, pl.y));
    T(ops, `Laporan Bulanan ${month} · Halaman ${pi + 1} dari ${pages.length}`, PW / 2, PH - 30, 8.5, false, MUT, 'center');
    return ops.join('\n');
  });
  // Rakit file PDF (objek + xref, offset byte persis).
  const firstPageId = logo ? 6 : 5;
  const kids = pages.map((_, i) => `${firstPageId + i * 2} 0 R`).join(' ');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ];
  if (logo) {
    let bin = '';
    for (let i = 0; i < logo.bytes.length; i += 8192) {
      bin += String.fromCharCode(...logo.bytes.subarray(i, i + 8192));
    }
    objects.push(`<< /Type /XObject /Subtype /Image /Width ${logo.w} /Height ${logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bytes.length} >>\nstream\n${bin}\nendstream`);
  }
  pages.forEach((_, i) => {
    const contentId = firstPageId + i * 2 + 1;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${logo ? ' /XObject << /Im1 5 0 R >>' : ''} >> /Contents ${contentId} 0 R >>`);
    objects.push(`<< /Length ${pageOps[i].length} >>\nstream\n${pageOps[i]}\nendstream`);
  });
  objects.push(`<< /Title (Laporan Bulanan ${month}) /Creator (Synonym Music Course) >>`);
  const infoId = objects.length;
  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets = [0];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
}

// ---------- Laporan Bulanan (menu sendiri) ----------
// Satu panggilan /api/monthly-report untuk semua 9 bagian halaman ini.
async function renderLaporanBulanan() {
  const m = $('#main');
  m.innerHTML = `<h2 class="noprint">Laporan Bulanan</h2>
    <div class="card noprint"><div class="row" style="align-items:flex-end"><div style="flex:1;min-width:160px">${monthPicker()}</div><div style="flex:1 1 auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn" id="lapXlsxBtn">Unduh Excel</button><button class="btn" id="lapCsvBtn">Unduh CSV</button><button class="btn" id="lapPdfBtn">Unduh PDF</button><button class="btn" id="lapPrintBtn">Cetak</button></div></div></div>
    <div id="lapBox"><div class="skel">Memuat laporan bulanan…</div></div>`;
  $('#lapXlsxBtn').onclick = () => downloadFile(`/api/laporan-bulanan?month=${S.month}&format=xlsx`, `laporan-bulanan-${S.month}.xlsx`);
  $('#lapCsvBtn').onclick = () => downloadFile(`/api/laporan-bulanan?month=${S.month}&format=csv`, `laporan-bulanan-${S.month}.csv`);
  $('#lapPrintBtn').onclick = () => window.print();
  let lapData = null, lapMonth = null;
  $('#lapPdfBtn').onclick = async () => {
    const btn = $('#lapPdfBtn');
    const old = btn.textContent;
    btn.disabled = true; btn.textContent = 'Membuat PDF…';
    try {
      let data = (lapData && lapMonth === S.month) ? lapData : null;
      if (!data) {
        const j = await api(`/api/monthly-report?month=${S.month}`);
        if (!j.ok) throw new Error(j.error || 'Gagal memuat laporan.');
        data = j;
      }
      const logo = await pdfLogoJpeg(docLogoSrc());
      const blob = buildLaporanPdf(data, S.month, S.settings, logo);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `laporan-bulanan-${S.month}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { alert('Gagal membuat PDF: ' + (e.message || e)); }
    btn.disabled = false; btn.textContent = old;
  };
  const bar = (label, amount, max, sub) => {
    const pct = max > 0 ? Math.round(amount / max * 100) : 0;
    return `<div class="bar-row"><div class="bar-label">${esc(label)}</div><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div><div class="bar-val">${rp(amount)}${sub ? ` <span class="muted">${esc(sub)}</span>` : ''}</div></div>`;
  };
  const load = async () => {
    const j = await api(`/api/monthly-report?month=${S.month}`);
    if (!j.ok) { $('#lapBox').innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    lapData = j; lapMonth = S.month;
    const f = j.finance, p = j.payroll, a = j.attendance;
    const shu = j.shu, sag = (shu && shu.adminGroup) || { monthlyFee: 0, interestTax: 0, transferFeeCount: 0, transferFeeTotal: 0, total: 0 };
    const rec = shu ? shu.reconciliation : null;
    const maxInOut = Math.max(f.incomeTotal, f.expenseTotal, 0);
    const maxCat = Math.max(0, ...j.expenseByCategory.map(c => c.amount));
    const att = [['Hadir', a.Hadir], ['Izin', a.Izin], ['Sakit', a.Sakit], ['Alpa', a.Alpa], ['Libur', a.Libur]];
    // Kepala laporan khusus cetak (tidak tampil di layar): logo dokumen +
    // nama/alamat/kontak sekolah di tengah, garis ganda, judul + periode —
    // sewajarnya dokumen laporan, sama seperti kepala nota/slip.
    const st = S.settings || {};
    $('#lapBox').innerHTML = `
    <div class="print-only">${docHeaderHTML(docLogoSrc(), st.schoolName || 'Synonym Music Course', docContact(st.address, st.whatsapp, st.email), 'Laporan Bulanan', 'Periode ' + S.month)}</div>
    <div class="card"><h3>Ringkasan Keuangan (${S.month})</h3>
      <div class="grid g3">
        <div class="card"><div class="muted">Pemasukan</div><div class="big">${rp(f.incomeTotal)}</div></div>
        <div class="card"><div class="muted">Pengeluaran</div><div class="big">${rp(f.expenseTotal)}</div></div>
        <div class="card"><div class="muted">${f.surplus >= 0 ? 'Surplus' : 'Defisit'}</div><div class="big">${rp(Math.abs(f.surplus || 0))}</div><div class="muted">${f.surplus >= 0 ? 'Pemasukan lebih besar dari pengeluaran' : 'Pengeluaran lebih besar dari pemasukan'}</div></div>
        <div class="card"><div class="muted">Saldo kas kumulatif</div><div class="big">${rp(f.total)}</div><div class="muted">Sampai akhir ${S.month}</div></div>
        <div class="card"><div class="muted">Kas Tunai</div><div class="big">${rp(f.tunai)}</div></div>
        <div class="card"><div class="muted">Rekening</div><div class="big">${rp(f.rekening)}</div></div>
      </div>
    </div>
    ${shu ? `<div class="card"><h3>Laporan SHU (${S.month})</h3>
      <div class="kv"><span>Bagian SMC dari pembayaran murid</span><b>${rp(shu.schoolShare)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Tagihan bulan ini</span><b>${rp(shu.schoolDetail.current)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Pelunasan tunggakan</span><b>${rp(shu.schoolDetail.arrears)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Titipan bulan lalu yang jatuh bulan ini</span><b>${rp(shu.schoolDetail.priorTitipan)}</b></div>
      <div class="kv"><span>Biaya pendaftaran</span><b>${rp(shu.registration)}</b></div>
      <div class="kv"><span>Bunga bank</span><b>${rp(shu.interest)}</b></div>
      <div class="kv total"><span>SHU kotor</span><b>${rp(shu.gross)}</b></div>
      <div class="kv"><span>Pengeluaran lewat Rekening Bank</span><b>${rp(shu.expenseRekening)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Biaya Admin Bank (kelompok admin bank)</span><b>${rp(sag.total)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;&nbsp;&nbsp;Biaya admin bulanan</span><b>${rp(sag.monthlyFee)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;&nbsp;&nbsp;Pajak bunga</span><b>${rp(sag.interestTax)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;&nbsp;&nbsp;Biaya transfer (${sag.transferFeeCount} transaksi)</span><b>${rp(sag.transferFeeTotal)}</b></div>
      <div class="kv"><span>Pengeluaran lewat Kas (Cash)</span><b>${rp(shu.expenseKas)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;Termasuk gaji admin dibayar bersih (sudah di kelompok di atas)</span><b>${rp(shu.adminPaid)}</b></div>
      <div class="kv total"><span>Total pengeluaran</span><b>${rp(shu.expenses)}</b></div>
      <div class="kv total"><span>SHU bersih</span><b>${rp(shu.net)}</b></div>
      <div class="kv"><span>Saldo akhir SMC bulan kemarin</span><b>${rp(shu.prevBalance)}</b></div>
      <div class="kv total"><span>Saldo akhir SMC</span><b>${rp(shu.balance)}</b></div>
      <h4 style="margin-top:14px">Titipan murid akhir ${S.month} — ${rp(shu.titipanTotal)}</h4>
      ${shu.titipan.length ? `<table class="rtable"><thead><tr><th>Murid</th><th>NIM</th><th>Kelas</th><th>Untuk Bulan</th><th>Nominal</th><th>Bagian Guru</th><th>Bagian SMC</th></tr></thead><tbody>${shu.titipan.map(t => `<tr><td data-label="Murid">${esc(t.studentName)}</td><td data-label="NIM">${esc(t.nim)}</td><td data-label="Kelas">${esc(t.class)}</td><td data-label="Untuk Bulan">${esc(t.billMonth)}</td><td data-label="Nominal">${rp(t.amount)}</td><td data-label="Bagian Guru">${rp(t.teacherAmount)}</td><td data-label="Bagian SMC">${rp(t.schoolAmount)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Tidak ada titipan murid akhir bulan ini.</p>'}
      <div class="kv total" style="margin-top:8px"><span>Saldo total akhir (saldo akhir SMC + titipan)</span><b>${rp(shu.totalBalance)}</b></div>
      <h4 style="margin-top:14px">Uang masih di owner — ${rp(shu.ownerMoneyTotal)}</h4>
      ${shu.ownerMoney.length ? shu.ownerMoney.map(o => `<div class="kv"><span>${esc(o.name)}${o.nig ? ` (${esc(o.nig)})` : ''}</span><b>${rp(o.amount)}</b></div>`).join('') : '<p class="muted">Tidak ada uang SMC di owner.</p>'}
      <div class="kv total" style="margin-top:8px"><span>Uang yang benar-benar ada</span><b>${rp(shu.actualMoney)}</b></div>
      <h4 style="margin-top:14px">Rekonsiliasi Kas/Rekening</h4>
      <div class="kv"><span>Saldo Kas Tunai sebenarnya</span><b>${rp(rec.tunai)}</b></div>
      <div class="kv"><span>Saldo Rekening sebenarnya</span><b>${rp(rec.rekening)}</b></div>
      <div class="kv"><span>Saldo Kas + Rekening sebenarnya</span><b>${rp(rec.total)}</b></div>
      <div class="kv"><span>Selisih terhadap uang yang benar-benar ada</span><b>${rp(rec.diff)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;+ Bagian guru sudah dipisah dari pembayaran masuk kas (bukan titipan, kumulatif)</span><b>${rp(rec.teacherCash)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;− Bagian SMC masih dipegang guru</span><b>${rp(rec.smcHeld)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;− Titipan lewat guru (nominal penuh)</span><b>${rp(rec.titipanHeld)}</b></div>
      <div class="kv"><span>&nbsp;&nbsp;− Titipan bayar dobel tercatat bulan depan (kas belum masuk bulan ini)</span><b>${rp(rec.titipanNext)}</b></div>
      <div class="kv total"><span>Sisa selisih tak terjelaskan</span><b>${rp(rec.unexplained)}</b></div>
    </div>` : ''}
    ${(f.bankStatement && f.bankStatement.hasStatement) ? `<div class="card"><h3>Mutasi Bank (${S.month})</h3>
      ${f.bankStatement.interest != null ? `<div class="kv"><span>Bunga Bank (masuk Rekening)</span><b>${rp(f.bankStatement.interest)}</b></div>` : ''}
      ${f.bankStatement.interestTax != null ? `<div class="kv"><span>Pajak Bunga (keluar Rekening)</span><b>${rp(f.bankStatement.interestTax)}</b></div>` : ''}
      ${f.bankStatement.adminFee != null ? `<div class="kv"><span>Biaya Admin Bank (keluar Rekening)</span><b>${rp(f.bankStatement.adminFee)}</b></div>` : ''}
      ${f.bankStatement.transferFeeCount ? `<div class="kv"><span>Biaya Transfer — ${f.bankStatement.transferFeeCount} transaksi (keluar Rekening)</span><b>${rp(f.bankStatement.transferFeeTotal)}</b></div>
      <table class="rtable"><thead><tr><th>Tanggal</th><th>Transfer Ke</th><th>Biaya</th></tr></thead><tbody>${f.bankStatement.transferFees.map(t => `<tr><td data-label="Tanggal">${t.date}</td><td data-label="Transfer Ke">${esc(t.recipient)}</td><td data-label="Biaya">${rp(t.amount)}</td></tr>`).join('')}</tbody></table>` : ''}
    </div>` : ''}
    <div class="card"><h3>Diagram</h3>
      <h4>Pemasukan vs Pengeluaran</h4>
      ${bar('Pemasukan', f.incomeTotal, maxInOut)}
      ${bar('Pengeluaran', f.expenseTotal, maxInOut)}
      <h4 style="margin-top:14px">Pengeluaran per kategori</h4>
      ${j.expenseByCategory.length ? j.expenseByCategory.map(c => bar(c.category, c.amount, maxCat, c.count + ' pengeluaran')).join('') : '<p class="muted">Tidak ada pengeluaran bulan ini.</p>'}
    </div>
    <div class="card"><h3>Pemasukan per Kelas</h3>
      ${j.incomeByClass.length ? `<table class="rtable"><thead><tr><th>Kelas</th><th>Jumlah Pembayaran</th><th>Nominal</th></tr></thead><tbody>${j.incomeByClass.map(r => `<tr><td data-label="Kelas">${esc(r.class)}</td><td data-label="Jumlah Pembayaran">${r.count}</td><td data-label="Nominal">${rp(r.amount)}</td></tr>`).join('')}</tbody></table><div class="kv" style="margin-top:8px"><span>Total pemasukan masuk kas</span><b>${rp(f.incomeTotal)}</b></div>` : '<p class="muted">Tidak ada pemasukan bulan ini.</p>'}
      ${f.viaTeacherTotal ? `<p class="muted" style="margin-top:8px">Di luar total di atas: ${rp(f.viaTeacherTotal)} dari ${f.viaTeacherCount} pembayaran lewat guru masih dipegang guru (tidak masuk kas).</p>` : ''}
    </div>
    <div class="card"><h3>Pemasukan per Metode</h3>
      ${j.incomeByMethod.length ? `<table class="rtable"><thead><tr><th>Metode</th><th>Jumlah Pembayaran</th><th>Nominal</th></tr></thead><tbody>${j.incomeByMethod.map(r => `<tr><td data-label="Metode">${esc(r.label)}</td><td data-label="Jumlah Pembayaran">${r.count}</td><td data-label="Nominal">${rp(r.amount)}</td></tr>`).join('')}</tbody></table><div class="kv" style="margin-top:8px"><span>Total pemasukan masuk kas</span><b>${rp(f.incomeTotal)}</b></div>` : '<p class="muted">Tidak ada pemasukan bulan ini.</p>'}
    </div>
    <div class="card"><h3>Pengeluaran per Kategori</h3>
      ${j.expenseByCategory.length ? `<table class="rtable"><thead><tr><th>Kategori</th><th>Jumlah Pengeluaran</th><th>Nominal</th></tr></thead><tbody>${j.expenseByCategory.map(r => `<tr><td data-label="Kategori">${esc(r.category)}</td><td data-label="Jumlah Pengeluaran">${r.count}</td><td data-label="Nominal">${rp(r.amount)}</td></tr>`).join('')}</tbody></table><div class="kv" style="margin-top:8px"><span>Total pengeluaran</span><b>${rp(f.expenseTotal)}</b></div>` : '<p class="muted">Tidak ada pengeluaran bulan ini.</p>'}
    </div>
    <div class="card"><h3>Pengeluaran per Dompet (${S.month})</h3>
      ${expenseWalletHtml(f.expenseByWallet)}
    </div>
    <div class="card"><h3>Murid</h3>
      <h4>Murid baru bulan ini (${j.students.newStudents.length})</h4>
      ${j.students.newStudents.length ? j.students.newStudents.map(s => `<div class="kv"><span>${esc(s.name)} (${esc(s.nim)}) · ${esc(s.classes.join(', '))}</span><b style="white-space:nowrap">Baru</b></div>`).join('') : '<p class="muted">Tidak ada murid baru bulan ini.</p>'}
      <h4 style="margin-top:14px">Murid aktif per kelas (${j.students.activeCount} murid aktif)</h4>
      ${j.students.activeByClass.length ? `<table class="rtable"><thead><tr><th>Kelas</th><th>Murid Aktif</th></tr></thead><tbody>${j.students.activeByClass.map(r => `<tr><td data-label="Kelas">${esc(r.class)}</td><td data-label="Murid Aktif">${r.count}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Tidak ada murid aktif.</p>'}
      <h4 style="margin-top:14px">Murid nonaktif saat ini (${j.students.inactive.length})</h4>
      ${j.students.inactive.length ? j.students.inactive.map(s => `<div class="kv"><span>${esc(s.name)} (${esc(s.nim)})${s.classes.length ? ' · ' + esc(s.classes.join(', ')) : ''}</span><b style="white-space:nowrap">Nonaktif</b></div>`).join('') : '<p class="muted">Tidak ada murid nonaktif.</p>'}
      <p class="muted" style="margin-top:8px">${esc(j.students.inactiveNote)}</p>
    </div>
    <div class="card"><h3>Kehadiran Bulan Ini (${a.total} catatan)</h3>
      <div class="grid g3">
        ${att.map(([label, n]) => `<div class="card"><div class="muted">${label}</div><div class="big">${n}</div></div>`).join('')}
        <div class="card"><div class="muted">Total</div><div class="big">${a.total}</div></div>
      </div>
      ${a.total ? '' : '<p class="muted">Tidak ada catatan kehadiran bulan ini.</p>'}
    </div>
    <div class="card"><h3>Penggajian (${S.month})</h3>
      <div class="kv"><span>Total gaji guru — Reguler</span><b>${rp(p.regTotal)}</b></div>
      <div class="kv"><span>Total gaji guru — Home Privat</span><b>${rp(p.hpTotal)}</b></div>
      <div class="kv"><span>Total gaji guru</span><b>${rp(p.teacherTotal)}</b></div>
      <div class="kv"><span>Gaji guru sudah dibayar (bersih)</span><b>${rp(p.teacherPaid)}</b></div>
      <div class="kv"><span>Potongan hutang guru</span><b>${rp(p.teacherDebtPaid || 0)}</b></div>
      <div class="kv"><span>Sisa gaji guru harus dibayar</span><b>${rp(p.teacherRemaining)}</b></div>
      <div class="kv"><span>Gaji admin</span><b>${rp(p.adminSalary)}</b></div>
      <div class="kv"><span>Gaji admin sudah dibayar (bersih)</span><b>${rp(p.adminPaid)}</b></div>
      <div class="kv"><span>Potongan hutang admin</span><b>${rp(p.adminDebtPaid || 0)}</b></div>
      <div class="kv"><span>Sisa gaji admin</span><b>${rp(p.adminRemaining)}</b></div>
    </div>
    <div class="card"><h3>Tunggakan — ${rp(j.arrearsTotal)} (${j.arrearsCount} tagihan)</h3>
      ${j.arrears.length ? j.arrears.map(x => `<div class="kv"><span>${esc(x.studentName)} (${esc(x.nim)}) · ${esc(x.class)}${x.arrearsMonths ? ` · menunggak ${x.arrearsMonths} bulan sejak ${esc(x.firstArrearsMonth || '')}` : ''}</span><b>${rp(x.arrears)}</b></div>`).join('') : '<p class="muted">Tidak ada murid yang menunggak.</p>'}
    </div>
    <div class="card"><h3>Kelebihan Bayar / Kredit Murid — ${rp(j.creditTotal || 0)}</h3>
      ${(j.credits || []).length ? j.credits.map(c => `<div class="kv"><span>${esc(c.studentName)} (${esc(c.nim)}) · ${esc(c.class)}</span><b>${rp(c.amount)}</b></div>`).join('') : '<p class="muted">Tidak ada kelebihan bayar.</p>'}
    </div>`;
  };
  bindMonth(load);
  await load();
}

// ---------- Konser ----------
const fmtDateID = d => {
  if (!d) return '';
  const p = String(d).split('-');
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return p.length === 3 ? `${Number(p[2])} ${BLN[Number(p[1]) - 1] || ''} ${p[0]}` : d;
};
const staffLabel = s => {
  if (!s) return '';
  if (s.kind === 'teacher') return (S.teachers.find(t => t.id === s.teacherId) || {}).name || s.name || '';
  if (s.kind === 'admin') return 'Admin';
  return s.name || '';
};
const staffText = ev => (ev.staff || []).map(staffLabel).filter(Boolean).join(', ') || '—';
const eventName = id => ((S.events || []).find(v => v.id === id) || {}).name || '';

// ---------- Pengeluaran (dipakai Keuangan & Konser) ----------
// openExpenseModal(e, opts): e = pengeluaran yang diubah (null = baru).
// opts.presetEventId = acara yang sudah dipilih; opts.onSaved = dipanggil
// setelah simpan berhasil (untuk muat ulang tampilan pemanggil).
function openExpenseModal(e, opts) {
  opts = opts || {};
  const evs = S.events || [];
  const selEvent = e ? (e.eventId || '') : (opts.presetEventId || '');
  openModal(`<h3>${e ? 'Ubah Pengeluaran' : 'Tambah Pengeluaran'}</h3>
    <div class="row">
      <div><label>Kategori</label><select id="exCat"><option ${e && e.category === 'Operasional' ? 'selected' : ''}>Operasional</option><option ${e && e.category === 'Sewa Tempat' ? 'selected' : ''}>Sewa Tempat</option><option ${e && e.category === 'Peralatan' ? 'selected' : ''}>Peralatan</option><option ${e && e.category === 'Listrik' ? 'selected' : ''}>Listrik</option><option ${e && e.category === 'Wifi' ? 'selected' : ''}>Wifi</option><option ${e && e.category === 'Kebersihan' ? 'selected' : ''}>Kebersihan</option><option ${e && e.category === 'Cicilan Bank' ? 'selected' : ''}>Cicilan Bank</option><option ${e && e.category === 'PDAM Air' ? 'selected' : ''}>PDAM Air</option><option ${e && e.category === 'PBB' ? 'selected' : ''}>PBB</option><option ${e && e.category === 'Fee Pendamping' ? 'selected' : ''}>Fee Pendamping</option><option ${e && e.category === 'Fee Crew' ? 'selected' : ''}>Fee Crew</option><option ${e && e.category === 'Konsumsi' ? 'selected' : ''}>Konsumsi</option><option ${e && e.category === 'Konser' ? 'selected' : ''}>Konser</option><option ${e && e.category === 'Tambahan Lain' ? 'selected' : ''}>Tambahan Lain</option><option ${e && e.category === 'Lainnya' ? 'selected' : ''}>Lainnya</option></select></div>
      <div><label>Acara/Konser</label><select id="exEvent"><option value="">— Tanpa acara —</option>${evs.map(v => `<option value="${v.id}" ${v.id === selEvent ? 'selected' : ''}>${esc(v.name)} · ${v.date}</option>`).join('')}</select></div>
      <div><label>Keterangan</label><input id="exDesc" placeholder="mis. Beli spidol" value="${e ? esc(e.description) : ''}"></div>
      <div><label>Nominal (Rp)</label><input id="exAmt" type="number" min="0" value="${e ? e.amount : ''}"></div>
      <div><label>Dibayar dari</label><select id="exMethod"><option value="tunai" ${e && e.method === 'tunai' ? 'selected' : ''}>Kas Tunai</option><option value="transfer" ${e && e.method === 'transfer' ? 'selected' : ''}>Rekening</option></select></div>
      <div><label>Tanggal</label><input id="exDate" type="date" value="${e ? (e.date || '') : todayStr()}"></div>
      <div id="exFeeWrap" style="display:none"><label>Biaya Transfer (Rp)</label><input id="exFee" type="number" min="0" value="${e ? (e.transferFee || '') : ''}"></div>
    </div>
    <p class="muted" id="exFeeHint" style="display:none">Diisi bila transfer kena biaya antarbank, kosongkan bila sesama bank/tidak ada biaya. Otomatis masuk pengeluaran Rekening kategori Biaya Transfer dan kelompok Biaya Admin Bank, tampil di Mutasi Bank. Bukan potongan gaji.</p>
    <div id="exTotalLine"></div>
    <p class="muted">Kategori Biaya Admin Bank, Biaya Transfer, dan Gaji Guru tidak bisa dibuat manual — biaya transfer diisi di form ini atau lewat Mutasi Bank.</p>
    <div style="margin-top:14px" class="row"><button class="btn" id="exSave">Simpan Pengeluaran</button><button class="btn ghost" id="exCancel">Batal</button></div>
    <div id="exErr"></div>`);
  $('#exCancel').onclick = () => closeModal();
  // Field biaya admin/bunga hanya tampil bila dibayar via transfer.
  const updExFee = () => {
    const isTf = $('#exMethod').value === 'transfer';
    $('#exFeeWrap').style.display = isTf ? '' : 'none';
    $('#exFeeHint').style.display = isTf ? '' : 'none';
    const amt = Number($('#exAmt').value) || 0;
    const fee = isTf ? (Number($('#exFee').value) || 0) : 0;
    $('#exTotalLine').innerHTML = isTf ? `<div class="kv total"><span>Total keluar (Rekening)</span><b>${rp(amt + fee)}</b></div>` : '';
  };
  $('#exMethod').onchange = updExFee;
  $('#exAmt').oninput = updExFee;
  $('#exFee').oninput = updExFee;
  updExFee();
  $('#exSave').onclick = async () => {
    const payload = { category: $('#exCat').value, eventId: $('#exEvent').value || null, description: $('#exDesc').value, amount: Number($('#exAmt').value), method: $('#exMethod').value, date: $('#exDate').value, transferFee: Number($('#exFee').value) || 0 };
    const r = e ? await api(`/api/expenses/${e.id}`, 'PUT', payload) : await api('/api/expenses', 'POST', payload);
    if (!r.ok) return errBox($('#exErr'), r.error);
    closeModal();
    if (opts.onSaved) opts.onSaved();
  };
}

// Form Tambah/Ubah Acara (popup). Yang bertugas: centang guru (nama + NIG)
// + Admin + kolom teks bebas untuk crew SMC lain. Crew luar (sound,
// perlengkapan) tidak perlu nama — cukup dicatat sebagai pengeluaran acara.
function openEventModal(ev, onSaved) {
  const sel = (ev ? (ev.staff || []) : []).filter(s => s.kind !== 'crew').map(s => ({ ...s }));
  const crewText = (ev ? (ev.staff || []) : []).filter(s => s.kind === 'crew').map(s => s.name).join(', ');
  openModal(`<h3>${ev ? 'Ubah Acara' : 'Tambah Acara'}</h3>
    <div class="row">
      <div><label>Nama acara *</label><input id="evName" placeholder="mis. Konser Piano Desember" value="${ev ? esc(ev.name) : ''}"></div>
      <div><label>Tanggal *</label><input id="evDate" type="date" value="${ev ? ev.date : todayStr()}"></div>
      <div><label>Lokasi</label><input id="evLoc" placeholder="mis. Aula SMC" value="${ev ? esc(ev.location || '') : ''}"></div>
    </div>
    <div style="margin-top:12px"><label>Yang bertugas (mereka yang dapat fee hari itu)</label>
      <div id="evStaffChips" class="chips"></div>
      <div class="staffpick"><input id="evStaffQ" placeholder="Cari nama guru atau Admin…" autocomplete="off"><div id="evStaffRes" class="staffres"></div></div>
      <div style="margin-top:8px"><label>Crew SMC lain (bukan guru — pisahkan nama dengan koma)</label><input id="evCrew" placeholder="mis. Budi, Sari" value="${esc(crewText)}"></div>
      <p class="muted">Crew luar seperti sound dan perlengkapan tidak perlu nama — cukup dicatat sebagai pengeluaran acara. Fee yang bertugas dicatat sebagai pengeluaran acara (Fee Pendamping / Fee Crew) dan tidak masuk hitungan gaji bulanan.</p>
    </div>
    <div style="margin-top:14px" class="row"><button class="btn" id="evSave">${ev ? 'Simpan Perubahan' : 'Tambah Acara'}</button><button class="btn ghost" id="evCancel">Batal</button></div>
    <div id="evErr"></div>`);
  $('#evCancel').onclick = () => closeModal();
  // Pemilih petugas: cari nama, ketuk untuk menambah (chip), ketuk × untuk melepas.
  const staffLabel = s => s.kind === 'admin' ? 'Admin' : `${s.name}${s.teacherId ? ` (${(S.teachers.find(t => t.id === s.teacherId) || {}).nig || ''})` : ''}`;
  const candidates = () => {
    const q = ($('#evStaffQ').value || '').trim().toLowerCase();
    const all = [{ kind: 'admin', name: 'Admin' }, ...S.teachers.map(t => ({ kind: 'teacher', teacherId: t.id, name: t.name, nig: t.nig }))];
    return all.filter(c => {
      if (sel.some(s => (s.kind === 'admin' && c.kind === 'admin') || (s.kind === 'teacher' && s.teacherId === c.teacherId))) return false;
      if (!q) return true;
      return (c.name + ' ' + (c.nig || '')).toLowerCase().includes(q);
    });
  };
  const drawChips = () => {
    $('#evStaffChips').innerHTML = sel.length ? sel.map((s, i) => `<span class="chip">${esc(staffLabel(s))}<button type="button" data-rm="${i}" aria-label="Hapus">×</button></span>`).join('') : '<span class="muted">Belum ada yang dipilih.</span>';
    document.querySelectorAll('#evStaffChips [data-rm]').forEach(b => b.onclick = () => { sel.splice(Number(b.dataset.rm), 1); drawChips(); drawRes(); });
  };
  const drawRes = () => {
    const list = candidates();
    $('#evStaffRes').innerHTML = list.length ? list.map((c, i) => `<button type="button" data-add="${i}">${esc(c.kind === 'admin' ? 'Admin' : `${c.name} (${c.nig || ''})`)}</button>`).join('') : '<div class="muted" style="padding:10px 12px">Tidak ada yang cocok.</div>';
    document.querySelectorAll('#evStaffRes [data-add]').forEach(b => b.onclick = () => { sel.push(list[Number(b.dataset.add)]); drawChips(); drawRes(); });
  };
  $('#evStaffQ').oninput = drawRes;
  drawChips(); drawRes();
  $('#evSave').onclick = async () => {
    const st = sel.map(s => ({ ...s }));
    $('#evCrew').value.split(',').map(s => s.trim()).filter(Boolean).forEach(n => st.push({ kind: 'crew', name: n }));
    const payload = { name: $('#evName').value.trim(), date: $('#evDate').value, location: $('#evLoc').value.trim(), staff: st };
    const r = ev ? await api(`/api/events/${ev.id}`, 'PUT', payload) : await api('/api/events', 'POST', payload);
    if (!r.ok) return errBox($('#evErr'), r.error);
    const j = await api('/api/events');
    if (j.ok) S.events = j.events;
    closeModal();
    if (onSaved) onSaved();
  };
}

async function renderKonser() {
  const m = $('#main');
  S.konserEventId = null;
  const load = async () => {
    const j = await api('/api/events');
    if (!j.ok) { m.innerHTML = `<h2>Konser</h2><div class="err">${esc(j.error)}</div>`; return; }
    S.events = j.events || [];
    m.innerHTML = `<h2>Konser</h2>
      <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Acara &amp; Konser</h3><button class="btn" id="evAddBtn">+ Tambah Acara</button></div>
      <p class="muted">Pengeluaran konser dicatat per acara supaya data rapi per konser. Dua acara di tanggal yang sama tetap tercatat sendiri-sendiri. Fee yang bertugas hari itu dicatat sebagai pengeluaran acara dan tidak masuk hitungan gaji bulanan.</p>
      <div id="evList" style="margin-top:12px"></div></div>`;
    $('#evAddBtn').onclick = () => openEventModal(null, () => load());
    const list = $('#evList');
    if (!S.events.length) { list.innerHTML = '<p class="muted">Belum ada acara. Ketuk "+ Tambah Acara" untuk membuat acara pertama.</p>'; return; }
    list.innerHTML = `<div class="cardgrid">${S.events.map(ev => `
      <div class="card ev-card" data-ev="${ev.id}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><b>${esc(ev.name)}</b><span class="badge">${fmtDateID(ev.date)}</span></div>
        ${ev.location ? `<div class="muted">${esc(ev.location)}</div>` : ''}
        <div class="kv"><span>Bertugas</span><b>${esc(staffText(ev))}</b></div>
        <div class="kv"><span>Pengeluaran</span><b>${ev.count || 0} item</b></div>
        <div class="kv"><span>Total</span><b>${rp(ev.total || 0)}</b></div>
      </div>`).join('')}</div>`;
    list.querySelectorAll('[data-ev]').forEach(c => c.onclick = () => { S.konserEventId = c.dataset.ev; renderKonserDetail(); });
  };
  const renderKonserDetail = async () => {
    const j = await api(`/api/events/${S.konserEventId}`);
    if (!j.ok) { S.konserEventId = null; return load(); }
    const ev = j.event; const exps = j.expenses || [];
    m.innerHTML = `<h2>Konser</h2>
      <p><button class="btn ghost small" id="evBack">← Semua Acara</button></p>
      <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap"><div><h3 style="margin:0">${esc(ev.name)}</h3><p class="muted" style="margin:4px 0 0">${fmtDateID(ev.date)}${ev.location ? ` · ${esc(ev.location)}` : ''}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost small" id="evEditBtn">Ubah Acara</button><button class="btn danger small" id="evDelBtn">Hapus Acara</button></div></div>
      <div class="kv" style="margin-top:10px"><span>Bertugas</span><b>${esc(staffText(ev))}</b></div>
      <div class="kv"><span>Total pengeluaran</span><b>${rp(ev.total || 0)}</b></div>
      <div style="margin:12px 0"><button class="btn" id="evExpAddBtn">+ Tambah Pengeluaran</button></div>
      ${exps.length ? `<table class="rtable"><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Nominal</th><th>Dari</th><th></th></tr>${exps.map(e => `<tr><td data-label="Tanggal">${e.date || ''}</td><td data-label="Kategori">${esc(e.category)}</td><td data-label="Keterangan">${expandableText(e.description)}</td><td data-label="Nominal">${rp(e.amount)}</td><td data-label="Dari">${e.method}</td><td data-label=""><button class="btn ghost small" data-expedit="${e.id}">Ubah</button> <button class="btn danger small" data-exp="${e.id}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="muted">Belum ada pengeluaran di acara ini.</p>'}
      </div>`;
    refreshExpandableText();
    $('#evBack').onclick = () => { S.konserEventId = null; load(); };
    $('#evEditBtn').onclick = () => openEventModal(ev, () => renderKonserDetail());
    $('#evDelBtn').onclick = async () => {
      if (!confirm(`Hapus acara "${ev.name}"? Pengeluarannya tetap tersimpan sebagai pengeluaran biasa (tautan acara dilepas).`)) return;
      await api(`/api/events/${ev.id}`, 'DELETE');
      S.konserEventId = null;
      load();
    };
    $('#evExpAddBtn').onclick = () => openExpenseModal(null, { presetEventId: ev.id, onSaved: () => renderKonserDetail() });
    document.querySelectorAll('[data-expedit]').forEach(b => b.onclick = () => {
      const e = exps.find(x => x.id === b.dataset.expedit);
      if (!e) return;
      openExpenseModal(e, { onSaved: () => renderKonserDetail() });
    });
    document.querySelectorAll('[data-exp]').forEach(b => b.onclick = async () => { if (!confirm('Hapus pengeluaran ini?')) return; await api(`/api/expenses/${b.dataset.exp}`, 'DELETE'); renderKonserDetail(); });
  };
  await load();
}

// ---------- Pengaturan ----------
async function renderPengaturan() {
  const m = $('#main');
  if (!S.pengTab) S.pengTab = 'akun';
  m.innerHTML = `<h2>Pengaturan</h2>
    <div class="tabs" id="pengTabs">
      <button data-tab="akun" class="${S.pengTab === 'akun' ? 'active' : ''}">Akun &amp; Sekolah</button>
      <button data-tab="tarif" class="${S.pengTab === 'tarif' ? 'active' : ''}">Tarif</button>
      <button data-tab="gaji" class="${S.pengTab === 'gaji' ? 'active' : ''}">Pembagian Gaji</button>
      <button data-tab="owner" class="${S.pengTab === 'owner' ? 'active' : ''}">Owner</button>
    </div>
    <div id="pengBody"></div>`;
  document.querySelectorAll('#pengTabs button').forEach(b => b.onclick = () => { S.pengTab = b.dataset.tab; renderPengaturan(); });
  renderPengTab();
}

function renderPengTab() {
  const body = $('#pengBody');
  if (!body) return;
  if (S.pengTab === 'tarif') return renderPengTabTarif(body);
  if (S.pengTab === 'gaji') return renderPengTabGaji(body);
  if (S.pengTab === 'owner') return renderPengTabOwner(body);
  renderPengTabAkun(body);
}

// ---------- Pengaturan: Akun & Sekolah ----------
function renderPengTabAkun(body) {
  const st = S.settings || {};
  const hasSq = !!(S.user && S.user.hasSecurityQuestion);
  body.innerHTML = `
    <div class="card"><h3>Akun Admin &amp; Data Sekolah</h3>
      <div class="kv"><span>Nama admin</span><b>${esc((S.user && S.user.name) || '-')}</b></div>
      <div class="kv"><span>Username</span><b>${esc((S.user && S.user.username) || '-')}</b></div>
      <div class="kv"><span>Nama sekolah</span><b>${esc(st.schoolName || '-')}</b></div>
      <div class="kv"><span>Alamat</span><b>${esc(st.address || '-')}</b></div>
      <div class="kv"><span>Email resmi</span><b>${esc(st.email || '-')}</b></div>
      <div class="kv"><span>No WA resmi</span><b>${esc(st.whatsapp || '-')}</b></div>
      <div style="margin-top:12px"><button class="btn" id="setEditBtn">Ubah</button></div>
    </div>
    <div class="card"><h3>Logo Web</h3>
      <p class="muted">Logo tampilan web: kepala sidebar, bar atas HP, dan halaman masuk. Mengubah logo ini tidak mengubah logo di dokumen. Bila tidak ada logo kustom, dipakai logo SMC bawaan.</p>
      <p class="muted">Ukuran disarankan: gambar kotak (persegi) 512 × 512 piksel, format PNG, supaya tampil rapi seperti logo bawaan. Gambar yang tidak persegi tetap ditampilkan proporsional.</p>
      <div style="text-align:center;margin:10px 0"><img id="logoWebPrev" src="${logoSrc()}" alt="Logo web" style="height:80px;max-width:240px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" id="logoWebEditBtn">Ubah Logo Web</button>
      </div>
    </div>
    <div class="card"><h3>Logo Dokumen</h3>
      <p class="muted">Logo untuk dokumen: nota/Bukti Pembayaran, Slip Gaji, dan dokumen lain yang menampilkan logo. Mengubah logo ini tidak mengubah logo web. Bila tidak ada logo kustom, dokumen memakai logo SMC navy bawaan.</p>
      <p class="muted">Ukuran disarankan: PNG transparan selebar ±600 piksel; bentuknya boleh memanjang (tidak harus kotak), misalnya logo tulisan sekolah.</p>
      <div style="text-align:center;margin:10px 0"><img id="logoDocPrev" src="${docLogoSrc()}" alt="Logo dokumen" style="height:80px;max-width:240px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" id="logoDocEditBtn">Ubah Logo Dokumen</button>
      </div>
    </div>
    <div class="card"><h3>Format Jam</h3>
      <p class="muted">Cara jam ditampilkan dan dipilih di seluruh aplikasi (Jadwal, Absensi, Jadwal Hari Ini di Beranda). Jam yang tersimpan di data tidak berubah. Pilihan tersimpan di perangkat ini — desktop dan HP boleh memakai format berbeda.</p>
      <label>Pilihan format</label>
      <select id="timeFmtSel">
        <option value="24" ${timeFormat() === '24' ? 'selected' : ''}>24 jam (mis. 14:00)</option>
        <option value="ampm" ${timeFormat() === 'ampm' ? 'selected' : ''}>AM/PM (mis. 2:00 PM)</option>
      </select>
      <p class="muted" id="timeFmtNote" style="margin-top:8px"></p>
    </div>
    <div class="card"><h3>Ruangan</h3>
      <p class="muted">Ubah nama ruangan — template mingguan dan jadwal harian yang memakai ruangan itu ikut diperbarui, jadi jadwal lama tidak rusak.</p>
      <div id="roomList"></div>
      <div id="roomMsg"></div>
    </div>
    <div class="card"><h3>Pertanyaan Keamanan (untuk Lupa Password)</h3>
      <p class="muted">Kode reset hanya tampil di layar setelah pertanyaan ini dijawab benar. Kode tidak pernah dikirim lewat tautan WhatsApp/email.</p>
      <p id="sqStatus">${hasSq ? '<span class="badge">Pertanyaan keamanan sudah dibuat</span>' : '<span class="badge amber">Pertanyaan keamanan belum dibuat</span> — buat dulu supaya Lupa Password bisa dipakai.'}</p>
      <div style="margin-top:12px"><button class="btn" id="sqEditBtn">${hasSq ? 'Ubah Pertanyaan Keamanan' : 'Buat Pertanyaan Keamanan'}</button></div>
    </div>
    <div class="card"><h3>Ganti Password</h3>
      <p class="muted">Mengganti password akan mencabut semua sesi — Anda akan kembali ke halaman masuk.</p>
      <div style="margin-top:12px"><button class="btn" id="cpEditBtn">Ganti Password</button></div>
    </div>
    <div class="card"><h3>Reset Demo</h3>
      <p class="muted">Dua pilihan untuk mengembalikan demo ke kondisi awal. Guru, owner, tarif, aturan gaji, ruangan, dan tanggal merah tetap dipertahankan di kedua pilihan.</p>
      <button class="btn danger" id="resetDemoBtn">Reset Demo</button>
      <p class="muted" style="margin-top:8px">Reset Demo — mengosongkan demo sampai 0 (murid 0, keuangan 0), untuk mulai dari nol.</p>
      <hr style="margin:16px 0">
      <button class="btn" id="restoreDemoBtn">Pulihkan Data Contoh</button>
      <p class="muted" style="margin-top:8px">Pulihkan Data Contoh — kembali ke data contoh standar, tidak nol (12 murid, pemasukan Rp2.700.000, saldo Rp3.965.000).</p>
    </div>`;
  $('#timeFmtSel').onchange = e => {
    try { localStorage.setItem('smc-time-format', e.target.value); } catch (err) {}
    $('#timeFmtNote').textContent = e.target.value === 'ampm'
      ? 'Format jam sekarang AM/PM — contoh jam dua siang tampil 2:00 PM di daftar jadwal dan pemilih jam.'
      : 'Format jam sekarang 24 jam — contoh jam dua siang tampil 14:00 di daftar jadwal dan pemilih jam.';
  };
  // ---- Ubah Akun Admin / Data Sekolah (popup) ----
  // Catatan: server demo tidak punya endpoint untuk mengubah nama/username
  // admin (hanya /api/settings untuk data sekolah + /api/change-password
  // untuk password), jadi nama & username tampil baca-saja di popup;
  // yang bisa diubah di sini adalah data sekolah.
  $('#setEditBtn').onclick = () => {
    openModal(`<h3>Ubah Akun Admin / Data Sekolah</h3>
      <div class="kv"><span>Nama admin</span><b>${esc((S.user && S.user.name) || '-')}</b></div>
      <div class="kv"><span>Username</span><b>${esc((S.user && S.user.username) || '-')}</b></div>
      <p class="muted">Nama dan username admin tidak bisa diubah di demo ini.</p>
      <label>Nama sekolah</label><input id="setName" value="${esc(st.schoolName || '')}">
      <label>Alamat</label><input id="setAddr" value="${esc(st.address || '')}">
      <label>Email resmi</label><input id="setEmail" value="${esc(st.email || '')}">
      <label>No WA resmi</label><input id="setWa" value="${esc(st.whatsapp || '')}">
      <div style="margin-top:14px" class="row"><button class="btn" id="setSave">Simpan</button><button class="btn ghost" id="setCancel">Batal</button></div>
      <div id="setMsg"></div>`);
    $('#setCancel').onclick = () => closeModal();
    $('#setSave').onclick = async () => {
      const j = await api('/api/settings', 'POST', { schoolName: $('#setName').value, address: $('#setAddr').value, email: $('#setEmail').value, whatsapp: $('#setWa').value });
      if (!j.ok) return errBox($('#setMsg'), j.error);
      await loadRefs();
      renderSidebar();
      closeModal();
      renderPengTab();
    };
  };
  // ---- Logo Web & Logo Dokumen (popup): pemilih file + pratinjau + hapus ----
  // Dua pengaturan terpisah: 'web' mengubah sidebar/topbar/login saja,
  // 'dokumen' mengubah nota/Bukti Pembayaran & Slip Gaji saja.
  const openLogoModal = (kind) => {
    const isWeb = kind === 'web';
    const title = isWeb ? 'Ubah Logo Web' : 'Ubah Logo Dokumen';
    const desc = isWeb
      ? 'Logo ini tampil di kepala sidebar, bar atas HP, dan halaman masuk. Logo di dokumen (nota/Bukti Pembayaran, Slip Gaji) tidak ikut berubah. Disarankan gambar kotak (persegi) 512 × 512 piksel format PNG supaya rapi seperti logo bawaan; format JPG, WEBP, atau GIF juga bisa (diperkecil otomatis).'
      : 'Logo ini tampil di nota/Bukti Pembayaran, Slip Gaji, dan dokumen lain. Logo web (sidebar, bar atas HP, halaman masuk) tidak ikut berubah. Disarankan PNG transparan selebar ±600 piksel, boleh memanjang; format JPG, WEBP, atau GIF juga bisa (diperkecil otomatis).';
    const endpoint = isWeb ? '/api/settings/logo' : '/api/settings/logo-dokumen';
    const field = isWeb ? 'logo' : 'logoDokumen';
    const pagePrevId = isWeb ? '#logoWebPrev' : '#logoDocPrev';
    const curSrc = isWeb ? logoSrc() : docLogoSrc();
    const mbody = openModal(`<h3>${title}</h3>
      <p class="muted">${desc}</p>
      <div style="text-align:center;margin:10px 0"><img id="logoPrevM" src="${curSrc}" alt="Logo saat ini" style="height:80px;max-width:240px"></div>
      <label>Pilih file logo baru</label>
      <input type="file" id="logoFile" accept="image/jpeg,image/png,image/webp,image/gif">
      <div id="logoMsg"></div>
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn ghost" id="logoDel">Hapus Logo</button>
        <button class="btn ghost" id="logoClose">Tutup</button>
      </div>`);
    const msgEl = () => mbody.querySelector('#logoMsg');
    const setPreviews = (src) => {
      const prev = mbody.querySelector('#logoPrevM');
      if (prev) prev.src = src;
      const pagePrev = $(pagePrevId);
      if (pagePrev) pagePrev.src = src;
    };
    mbody.querySelector('#logoClose').onclick = () => closeModal();
    mbody.querySelector('#logoFile').onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) { errBox(msgEl(), 'Logo harus berupa gambar JPG, PNG, WEBP, atau GIF.'); e.target.value = ''; return; }
      let dataUrl;
      try { dataUrl = await fileToLogo(file); } catch { if (mbody.isConnected) errBox(msgEl(), 'Gambar tidak bisa dibaca.'); e.target.value = ''; return; }
      // Popup sudah ditutup selagi gambar diproses: batalkan, jangan
      // menyentuh elemen yang sudah hilang dan jangan mengunggah.
      if (!mbody.isConnected) return;
      const j = await api(endpoint, 'POST', { logo: dataUrl });
      if (!mbody.isConnected) return;
      if (!j.ok) { errBox(msgEl(), j.error); e.target.value = ''; return; }
      const saved = isWeb ? j.logo : j.logoDokumen;
      S.settings[field] = saved;
      setPreviews(saved);
      if (isWeb) renderSidebar();
      okBox(msgEl(), isWeb ? 'Logo web disimpan.' : 'Logo dokumen disimpan.');
      e.target.value = '';
    };
    mbody.querySelector('#logoDel').onclick = async () => {
      if (!confirm(isWeb ? 'Hapus logo web kustom dan kembali ke logo SMC bawaan?' : 'Hapus logo dokumen kustom dan kembali ke logo SMC navy bawaan?')) return;
      const j = await api(endpoint, 'DELETE');
      if (!mbody.isConnected) return;
      if (!j.ok) return errBox(msgEl(), j.error);
      S.settings[field] = null;
      setPreviews(isWeb ? 'logo-web.svg?v=26' : 'logo-dokumen.svg?v=26');
      if (isWeb) renderSidebar();
      okBox(msgEl(), isWeb ? 'Logo web dihapus, kembali ke logo SMC bawaan.' : 'Logo dokumen dihapus, kembali ke logo SMC navy bawaan.');
    };
  };
  $('#logoWebEditBtn').onclick = () => openLogoModal('web');
  $('#logoDocEditBtn').onclick = () => openLogoModal('dokumen');
  // ---- Ruangan ----
  const drawRooms = () => {
    const rooms = (S.settings && S.settings.rooms) || [];
    $('#roomList').innerHTML = rooms.length ? rooms.map(r => `<div class="kv"><input data-room-input value="${esc(r)}" style="max-width:280px"><button class="btn ghost small" data-room-save="${esc(r)}">Ubah Nama</button></div>`).join('') : '<p class="muted">Belum ada ruangan.</p>';
    document.querySelectorAll('[data-room-save]').forEach(b => b.onclick = async () => {
      const oldName = b.dataset.roomSave;
      const input = b.closest('.kv').querySelector('[data-room-input]');
      const newName = (input ? input.value : '').trim();
      if (!newName) return errBox($('#roomMsg'), 'Nama ruangan tidak boleh kosong.');
      if (newName === oldName) return errBox($('#roomMsg'), 'Nama tidak berubah.');
      const j = await api('/api/rooms', 'PUT', { oldName, newName });
      if (!j.ok) return errBox($('#roomMsg'), j.error);
      okBox($('#roomMsg'), `Ruangan "${oldName}" diubah menjadi "${newName}" (${j.updatedTemplates} template, ${j.updatedSlots} jadwal diperbarui).`);
      await loadRefs();
      drawRooms();
    });
  };
  drawRooms();
  // ---- Pertanyaan keamanan (popup): jawaban TIDAK PERNAH ditampilkan /
  // diisi ulang — isian selalu kosong, tipe password; hanya lencana status.
  $('#sqEditBtn').onclick = () => {
    openModal(`<h3>${hasSq ? 'Ubah Pertanyaan Keamanan' : 'Buat Pertanyaan Keamanan'}</h3>
      <p class="muted">Kode reset hanya tampil di layar setelah pertanyaan ini dijawab benar. Jawaban disimpan ter-hash dan tidak pernah ditampilkan.</p>
      <p>${hasSq ? '<span class="badge">Pertanyaan keamanan sudah dibuat</span>' : '<span class="badge amber">Pertanyaan keamanan belum dibuat</span>'}</p>
      <label>Password saat ini</label><input id="sqPass" type="password" autocomplete="current-password">
      <label>Pertanyaan keamanan baru</label><input id="sqQ" placeholder="mis. Apa nama hewan peliharaan pertama Anda?">
      <label>Jawaban baru (disimpan ter-hash, tidak pernah ditampilkan)</label><input id="sqA" type="password" autocomplete="off" placeholder="Jawaban baru">
      <div style="margin-top:14px" class="row"><button class="btn" id="sqSave">Simpan Pertanyaan Keamanan</button><button class="btn ghost" id="sqCancel">Batal</button></div>
      <div id="sqMsg"></div>`);
    $('#sqCancel').onclick = () => closeModal();
    $('#sqSave').onclick = async () => {
      const j = await api('/api/settings/security-question', 'POST', { currentPassword: $('#sqPass').value, question: $('#sqQ').value, answer: $('#sqA').value });
      if (!j.ok) return errBox($('#sqMsg'), j.error);
      if (S.user) S.user.hasSecurityQuestion = true;
      closeModal();
      renderPengTab();
    };
  };
  // ---- Ganti Password (popup) ----
  $('#cpEditBtn').onclick = () => {
    openModal(`<h3>Ganti Password</h3>
      <p class="muted">Mengganti password akan mencabut semua sesi — Anda akan kembali ke halaman masuk.</p>
      <label>Password saat ini</label><input id="cpCur" type="password" autocomplete="current-password">
      <label>Password baru (minimal 6 karakter)</label><input id="cpNew" type="password" autocomplete="new-password">
      <label>Ulangi password baru</label><input id="cpNew2" type="password" autocomplete="new-password">
      <div style="margin-top:14px" class="row"><button class="btn" id="cpSave">Ganti Password</button><button class="btn ghost" id="cpCancel">Batal</button></div>
      <div id="cpMsg"></div>`);
    $('#cpCancel').onclick = () => closeModal();
    $('#cpSave').onclick = async () => {
      const cur = $('#cpCur').value;
      const nw = $('#cpNew').value;
      const nw2 = $('#cpNew2').value;
      if (nw.length < 6) return errBox($('#cpMsg'), 'Password baru minimal 6 karakter.');
      if (nw !== nw2) return errBox($('#cpMsg'), 'Password baru dan ulangannya tidak sama.');
      const j = await api('/api/change-password', 'POST', { currentPassword: cur, newPassword: nw });
      if (!j.ok) return errBox($('#cpMsg'), j.error);
      okBox($('#cpMsg'), (j.message || 'Password berhasil diganti.') + ' Anda akan kembali ke halaman masuk…');
      setTimeout(() => { closeModal(); showLogin(); }, 1500);
    };
  };
  // ---- Reset Demo (KHUSUS demo — jangan pernah ada di aplikasi asli) ----
  // Mengosongkan demo seperti reset 2026-12-11: murid 0, keuangan 0,
  // saldo awal 0/0, biaya admin bank 0, nomor kembali ke 0001; guru, owner,
  // tarif, aturan gaji, ruangan, dan tanggal merah tetap. Reset mencabut
  // semua sesi login, jadi setelah berhasil kembali ke halaman masuk.
  $('#resetDemoBtn').onclick = () => {
    const mbody = openModal(`<h3>Reset Demo — Kosongkan Semua Data</h3>
      <p><b>Yang akan DIHAPUS:</b></p>
      <ul>
        <li>Semua murid</li>
        <li>Semua pembayaran (SPP dan biaya pendaftaran)</li>
        <li>Semua pengeluaran</li>
        <li>Semua slip / pembayaran gaji (guru dan admin)</li>
        <li>Potongan biaya admin bank yang sudah tercatat</li>
        <li>Semua jadwal (template mingguan + jadwal harian) dan absensi</li>
        <li>Saldo awal kembali ke Rp0</li>
        <li>Nomor kembali ke awal (SMC-0001, SMC-BYR-0001, SMC-GJI-0001)</li>
      </ul>
      <p><b>Yang TETAP dipertahankan:</b> 9 guru, 3 owner, tarif, aturan gaji (Reguler + Home Privat), ruangan, dan tanggal merah.</p>
      <p class="muted">Reset ini mencabut sesi login — Anda akan kembali ke halaman masuk.</p>
      <label>Ketik RESET untuk mengonfirmasi</label>
      <input id="resetConfirmInput" placeholder="RESET" autocomplete="off">
      <div style="margin-top:14px" class="row"><button class="btn danger" id="resetConfirmBtn" disabled>Ya, Kosongkan Demo</button><button class="btn ghost" id="resetCancelBtn">Batal</button></div>
      <div id="resetMsg"></div>`);
    const input = mbody.querySelector('#resetConfirmInput');
    const confirmBtn = mbody.querySelector('#resetConfirmBtn');
    input.oninput = () => { confirmBtn.disabled = input.value.trim() !== 'RESET'; };
    input.focus();
    mbody.querySelector('#resetCancelBtn').onclick = () => closeModal();
    confirmBtn.onclick = async () => {
      confirmBtn.disabled = true;
      const j = await api('/api/reset-demo', 'POST', { empty: true });
      if (!mbody.isConnected) return;
      if (!j.ok) { confirmBtn.disabled = false; return errBox(mbody.querySelector('#resetMsg'), j.error); }
      closeModal();
      showLogin();
    };
  };
  // ---- Pulihkan Data Contoh (KHUSUS demo — jangan pernah ada di aplikasi asli) ----
  // Mengembalikan demo ke data contoh standar (seed): 12 murid (11 aktif),
  // pemasukan Rp2.700.000, pengeluaran Rp235.000, saldo Rp3.965.000.
  // Data Oim saat ini DIGANTI data contoh. Seperti reset, semua sesi login
  // dicabut, jadi setelah berhasil kembali ke halaman masuk.
  $('#restoreDemoBtn').onclick = () => {
    const mbody = openModal(`<h3>Pulihkan Data Contoh</h3>
      <p>Demo akan dikembalikan ke <b>data contoh standar</b>:</p>
      <ul>
        <li>12 murid contoh (11 aktif)</li>
        <li>Pemasukan Desember Rp2.700.000</li>
        <li>Pengeluaran Desember Rp235.000</li>
        <li>Saldo total Rp3.965.000 (Tunai Rp2.225.000 / Rekening Rp1.740.000)</li>
        <li>Saldo awal Rp1.000.000 / Rp500.000, biaya admin bank Rp10.000/bulan</li>
        <li>2 slip gaji contoh</li>
      </ul>
      <p><b>Data Anda saat ini akan DIGANTI:</b> semua murid, pembayaran (SPP dan biaya pendaftaran), pengeluaran, slip / pembayaran gaji, jadwal, dan absensi yang ada sekarang akan dihapus dan diganti data contoh.</p>
      <p><b>Yang TETAP dipertahankan:</b> 9 guru, 3 owner, tarif, aturan gaji (Reguler + Home Privat), ruangan, dan tanggal merah.</p>
      <p class="muted">Pemulihan ini mencabut sesi login — Anda akan kembali ke halaman masuk.</p>
      <label>Ketik PULIHKAN untuk mengonfirmasi</label>
      <input id="restoreConfirmInput" placeholder="PULIHKAN" autocomplete="off">
      <div style="margin-top:14px" class="row"><button class="btn" id="restoreConfirmBtn" disabled>Ya, Pulihkan Data Contoh</button><button class="btn ghost" id="restoreCancelBtn">Batal</button></div>
      <div id="restoreMsg"></div>`);
    const input = mbody.querySelector('#restoreConfirmInput');
    const confirmBtn = mbody.querySelector('#restoreConfirmBtn');
    input.oninput = () => { confirmBtn.disabled = input.value.trim() !== 'PULIHKAN'; };
    input.focus();
    mbody.querySelector('#restoreCancelBtn').onclick = () => closeModal();
    confirmBtn.onclick = async () => {
      confirmBtn.disabled = true;
      const j = await api('/api/reset-demo', 'POST', {});
      if (!mbody.isConnected) return;
      if (!j.ok) { confirmBtn.disabled = false; return errBox(mbody.querySelector('#restoreMsg'), j.error); }
      closeModal();
      showLogin();
    };
  };
}

// ---------- Pengaturan: Tarif ----------
async function renderPengTabTarif(body) {
  const st = S.settings || {};
  const disc = Number(st.discountPercent) || 0;
  const discLabel = `${Math.round(disc * 100) / 100}%`; // tampil saja; nilai tersimpan tetap presisi penuh
  const discPrice = v => Math.round((Number(v) || 0) * (1 - disc / 100));
  // Selalu ambil daftar terbaru dari server (bukan hanya S.tariffList).
  const tj = await api('/api/tariffs');
  if (tj.ok) S.tariffList = tj.tariffs;
  if (!body.isConnected) return;
  // Tab dalam Tarif: daftar difilter per Jenis supaya tidak terlalu panjang.
  const tarifTab = S.tarifTab || 'reguler';
  const counts = {};
  for (const r of (S.tariffList || [])) counts[r.type] = (counts[r.type] || 0) + 1;
  const list = [...(S.tariffList || [])].filter(r => r.type === tarifTab);
  const typeOrder = { reguler: 0, home_privat_dalam_kota: 1, home_privat_luar_kota: 2 };
  list.sort((a, b) => CLASSES.indexOf(a.class) - CLASSES.indexOf(b.class) || (a.teacherId ? 1 : 0) - (b.teacherId ? 1 : 0));
  const teacherLabel = r => {
    if (!r.teacherId) return '<span class="muted">Semua guru</span>';
    const name = esc(r.teacherName || '(guru dihapus)');
    const nig = r.teacherNig ? ` (${esc(r.teacherNig)})` : '';
    const flag = r.teacherMissing ? ' <span class="badge red">Guru dihapus</span>' : r.teacherStale ? ' <span class="badge amber">Tidak lagi mengajar kelas ini</span>' : '';
    return `<b>${name}</b>${nig}${flag}`;
  };
  body.innerHTML = `
    <div class="card"><h3>Daftar Tarif</h3>
      <p class="muted">Satu baris per kelas &amp; jenis les. Baris dengan guru berlaku khusus untuk guru itu di kelas &amp; jenis tersebut; bila tidak ada baris khusus, dipakai baris umum kelas itu; bila tidak ada baris sama sekali, dipakai tarif bawaan (Reguler Rp275.000, Biola Reguler Rp350.000, Home Privat dalam kota Rp350.000, luar kota Rp500.000).</p>
      <div class="tabs" id="tarifTabs">
        <button data-tariftab="reguler" class="${tarifTab === 'reguler' ? 'active' : ''}">Reguler (${counts.reguler || 0})</button>
        <button data-tariftab="home_privat_dalam_kota" class="${tarifTab === 'home_privat_dalam_kota' ? 'active' : ''}">Home Privat Dalam Kota (${counts.home_privat_dalam_kota || 0})</button>
        <button data-tariftab="home_privat_luar_kota" class="${tarifTab === 'home_privat_luar_kota' ? 'active' : ''}">Home Privat Luar Kota (${counts.home_privat_luar_kota || 0})</button>
      </div>
      ${list.length ? `<table class="fit rtable"><tr><th>Kelas</th><th>Jenis</th><th>Guru</th><th>Tarif / bulan</th><th>Setelah diskon ${discLabel}</th><th></th></tr>
        ${list.map(r => `<tr><td data-label="Kelas">${esc(r.class)}</td><td data-label="Jenis">${esc(TYPES[r.type] || r.type)}</td><td data-label="Guru">${teacherLabel(r)}</td><td data-label="Tarif / bulan"><b>${rp(r.amount)}</b></td><td data-label="Setelah diskon ${discLabel}">${rp(discPrice(r.amount))}</td><td data-label="" style="white-space:nowrap"><button class="btn ghost small" data-tariff-edit="${r.id}">Ubah</button> <button class="btn danger small" data-tariff-del="${r.id}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="muted">Belum ada baris tarif untuk jenis ini — penagihan memakai tarif bawaan.</p>'}
      <div style="margin-top:12px"><button class="btn" id="tariffAddBtn">+ Tambah Tarif</button></div>
      <div id="tariffMsg"></div>
    </div>
    <div class="card"><h3>Diskon</h3>
      <div class="kv"><span>Diskon (berlaku ke semua kategori)</span><b>${discLabel}</b></div>
      <p class="muted" style="margin-top:8px">Form pembayaran mengambil pilihan tarif normal / diskon dari sini: tarif diskon = tarif daftar × (1 − diskon%). Contoh: tarif Rp275.000 dengan diskon ${discLabel} menjadi ${rp(discPrice(275000))}.</p>
      <div style="margin-top:12px"><button class="btn" id="discEditBtn">Ubah Diskon</button></div>
    </div>
    <div class="card"><h3>Biaya Administrasi Pendaftaran</h3>
      <p class="muted">Dikenakan saat Tambah Murid manual (bukan impor), dihitung per registrasi: jumlah frekuensi semua kelas yang diambil x biaya ini (1 kelas seminggu 2 kali = 2x, dua kelas masing-masing seminggu 1 kali = 2x, tanpa kelas = 1x). Tercatat otomatis sebagai pemasukan kategori Pendaftaran di Keuangan dan Laporan Bulanan — bukan pembayaran SPP, tanpa kwitansi SMC-BYR, dan tidak memengaruhi tagihan maupun gaji. Nilai 0 = tidak ada biaya (kotak centang di form tambah murid disembunyikan).</p>
      <div class="kv"><span>Biaya saat ini</span><b>${rp(Number(st.biayaPendaftaran ?? 100000) || 0)}</b></div>
      <div class="row" style="margin-top:10px"><div><label style="margin-top:0">Biaya pendaftaran (Rp)</label><input type="number" id="regFeeVal" min="0" step="1" value="${Number(st.biayaPendaftaran ?? 100000) || 0}"></div>
      <div style="flex:0"><label>&nbsp;</label><button class="btn" id="regFeeSave">Simpan</button></div></div>
      <div id="regFeeMsg"></div>
    </div>
`;
  // ---- Tab dalam Tarif ----
  document.querySelectorAll('#tarifTabs button').forEach(b => b.onclick = () => { S.tarifTab = b.dataset.tariftab; renderPengTab(); });
  // ---- Tambah / Ubah Tarif (popup) ----
  // Menambah dari sebuah tab: Jenis otomatis terisi jenis tab itu (tetap bisa diubah).
  const openTariffModal = (row) => {
    const defType = row ? row.type : (S.tarifTab || 'reguler');
    openModal(`<h3>${row ? 'Ubah Tarif' : 'Tambah Tarif'}</h3>
      <div class="row">
        <div><label>Kelas</label><select id="tfClass">${CLASSES.map(c => `<option ${row && row.class === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div><label>Jenis</label><select id="tfType">${Object.entries(TYPES).map(([v, l]) => `<option value="${v}" ${defType === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>
      <label>Guru (opsional — kosongkan untuk tarif umum kelas ini)</label>
      <select id="tfTeacher"></select>
      <label>Tarif (Rp/bulan)</label><input type="number" id="tfAmount" min="0" value="${row ? row.amount : ''}">
      <p class="muted" style="margin-top:6px">Pratinjau setelah diskon ${discLabel}: <b id="tfPrev"></b></p>
      <p class="muted" id="tfNote"></p>
      <div style="margin-top:14px" class="row"><button class="btn" id="tfSave">${row ? 'Simpan Perubahan' : 'Tambah Tarif'}</button><button class="btn ghost" id="tfCancel">Batal</button></div>
      <div id="tfMsg"></div>`);
    const syncNote = () => {
      const tid = $('#tfTeacher').value;
      const cls = $('#tfClass').value;
      const type = $('#tfType').value;
      const general = (S.tariffList || []).find(x => x.class === cls && x.type === type && !x.teacherId && (!row || x.id !== row.id));
      if (row && row.teacherId && (row.teacherMissing || row.teacherStale)) {
        $('#tfNote').textContent = `Guru baris ini (${row.teacherName || 'guru dihapus'}) sudah tidak mengajar kelas ${cls} — pilih guru lain atau kosongkan untuk menjadikannya tarif umum.`;
      } else if (tid) {
        $('#tfNote').textContent = general ? `Tarif khusus ini mengalahkan tarif umum ${cls} (${rp(general.amount)}) untuk guru tersebut.` : 'Tarif khusus ini berlaku untuk guru tersebut di kelas & jenis ini.';
      } else {
        $('#tfNote').textContent = 'Tarif umum: berlaku untuk semua guru di kelas & jenis ini, kecuali yang punya tarif khusus.';
      }
    };
    const syncTeachers = () => {
      const cls = $('#tfClass').value;
      const teachers = S.teachers.filter(x => x.classes.includes(cls));
      const cur = row && !row.teacherMissing && !row.teacherStale ? row.teacherId : null;
      $('#tfTeacher').innerHTML = `<option value="">Semua guru (tarif umum)</option>` + teachers.map(x => `<option value="${x.id}" ${cur === x.id ? 'selected' : ''}>${esc(x.name)} (${x.nig})</option>`).join('');
      syncNote();
    };
    const syncPrev = () => { $('#tfPrev').textContent = rp(discPrice(Number($('#tfAmount').value) || 0)); };
    $('#tfClass').onchange = () => { syncTeachers(); syncPrev(); };
    $('#tfType').onchange = syncNote;
    $('#tfTeacher').onchange = syncNote;
    $('#tfAmount').oninput = syncPrev;
    syncTeachers(); syncPrev();
    $('#tfCancel').onclick = () => closeModal();
    $('#tfSave').onclick = async () => {
      const payload = { class: $('#tfClass').value, type: $('#tfType').value, amount: Number($('#tfAmount').value), teacherId: $('#tfTeacher').value || null };
      const j = row ? await api(`/api/tariffs/${row.id}`, 'PUT', payload) : await api('/api/tariffs', 'POST', payload);
      if (!j.ok) return errBox($('#tfMsg'), j.error);
      closeModal();
      renderPengTab();
    };
  };
  $('#tariffAddBtn').onclick = () => openTariffModal(null);
  document.querySelectorAll('[data-tariff-edit]').forEach(b => b.onclick = () => {
    const r = (S.tariffList || []).find(x => String(x.id) === String(b.dataset.tariffEdit));
    if (r) openTariffModal(r);
  });
  document.querySelectorAll('[data-tariff-del]').forEach(b => b.onclick = async () => {
    if (!confirm('Hapus baris tarif ini? Penagihan untuk kombinasi itu akan memakai tarif umum / tarif bawaan.')) return;
    const j = await api(`/api/tariffs/${b.dataset.tariffDel}`, 'DELETE');
    if (!j.ok) return errBox($('#tariffMsg'), j.error);
    renderPengTab();
  });
  // ---- Ubah Biaya Administrasi Pendaftaran ----
  $('#regFeeSave').onclick = async () => {
    const v = Math.round(Number($('#regFeeVal').value));
    if (isNaN(v) || v < 0) return errBox($('#regFeeMsg'), 'Biaya pendaftaran harus 0 atau lebih.');
    const j = await api('/api/settings/pricing', 'POST', { biayaPendaftaran: v });
    if (!j.ok) return errBox($('#regFeeMsg'), j.error);
    await loadRefs();
    okBox($('#regFeeMsg'), `Biaya pendaftaran disimpan: ${rp(v)}.`);
    renderPengTab();
  };
  // ---- Ubah Diskon (popup) ----
  $('#discEditBtn').onclick = () => {
    openModal(`<h3>Ubah Diskon</h3>
      <p class="muted">Diskon berlaku ke semua kategori tarif. Tarif diskon = tarif × (1 − diskon%).</p>
      <label>Diskon (%)</label><input type="number" id="dcVal" min="0" max="100" step="any" value="${disc}">
      <p class="muted">Pratinjau: <b id="dcPrev"></b></p>
      <div style="margin-top:14px" class="row"><button class="btn" id="dcSave">Simpan Diskon</button><button class="btn ghost" id="dcCancel">Batal</button></div>
      <div id="dcMsg"></div>`);
    const syncPrev = () => {
      const d = Number($('#dcVal').value) || 0;
      const dp = v => Math.round(v * (1 - d / 100));
      $('#dcPrev').textContent = `Regular ${rp(dp(275000))} · Biola ${rp(dp(350000))} · HP dalam kota ${rp(dp(350000))} · HP luar kota ${rp(dp(500000))}`;
    };
    $('#dcVal').oninput = syncPrev;
    syncPrev();
    $('#dcCancel').onclick = () => closeModal();
    $('#dcSave').onclick = async () => {
      const j = await api('/api/settings/pricing', 'POST', { discountPercent: Number($('#dcVal').value) });
      if (!j.ok) return errBox($('#dcMsg'), j.error);
      await loadRefs();
      closeModal();
      renderPengTab();
    };
  };
}

// ---------- Pengaturan: Pembagian Gaji ----------
// Tab sendiri sejak Butir 6: semua pengaturan pembagian gaji yang dulu
// tersebar di tab Tarif (persen umum/owner, gaji admin) dan menu Penggajian
// (aturan per kelas & guru, aturan Home Privat) kini berkumpul di sini.
// Perhitungan dan pembayaran gaji tetap di menu Penggajian.
async function renderPengTabGaji(body) {
  const st = S.settings || {};
  body.innerHTML = `
    <div class="card"><h3>Pembagian Gaji Umum</h3>
      <p class="muted">Berlaku bila tidak ada aturan khusus per kelas &amp; guru. Gaji dihitung dari pembayaran murid yang benar-benar masuk pada bulan pembayaran, bukan dari tagihan.</p>
      <div class="kv"><span>Persen guru umum</span><b>${st.teacherPercent ?? '-'}%</b></div>
      <div class="kv"><span>Persen guru-owner</span><b>${st.ownerPercent ?? '-'}%</b></div>
      <div class="kv"><span>Gaji admin</span><b>${rp(st.adminSalary)} / bulan</b></div>
      <div style="margin-top:12px"><button class="btn" id="payShareEditBtn">Ubah Pembagian Gaji</button></div>
    </div>
    <div id="rulesPanel"><div class="skel">Memuat aturan gaji…</div></div>`;
  // ---- Ubah Pembagian Gaji (popup) ----
  $('#payShareEditBtn').onclick = () => {
    openModal(`<h3>Ubah Pembagian Gaji</h3>
      <div class="row">
        <div><label>Persen guru umum (%)</label><input type="number" id="psTeacherPct" min="0" max="100" step="any" value="${st.teacherPercent ?? ''}"></div>
        <div><label>Persen guru-owner (%)</label><input type="number" id="psOwnerPct" min="0" max="100" step="any" value="${st.ownerPercent ?? ''}"></div>
        <div><label>Gaji admin (Rp/bulan)</label><input type="number" id="psAdmin" min="0" value="${st.adminSalary ?? ''}"></div>
      </div>
      <div style="margin-top:14px" class="row"><button class="btn" id="psSave">Simpan Pembagian Gaji</button><button class="btn ghost" id="psCancel">Batal</button></div>
      <div id="psMsg"></div>`);
    $('#psCancel').onclick = () => closeModal();
    $('#psSave').onclick = async () => {
      const j = await api('/api/settings/pricing', 'POST', {
        teacherPercent: Number($('#psTeacherPct').value),
        ownerPercent: Number($('#psOwnerPct').value),
        adminSalary: Number($('#psAdmin').value),
      });
      if (!j.ok) return errBox($('#psMsg'), j.error);
      await loadRefs();
      closeModal();
      renderPengTab();
    };
  };
  await loadRulesPanel($('#rulesPanel'), () => renderPengTab());
}

// ---------- Pengaturan: Owner ----------
function renderPengTabOwner(body) {
  body.innerHTML = `
    <div class="card"><h3>Owner</h3>
      <p class="muted">Owner adalah guru yang juga pemilik sekolah; pembagian gajinya memakai persen guru-owner. Owner juga tampil berlabel “Juga owner” di menu Guru.</p>
      <div id="ownerList"><div class="skel">Memuat daftar owner…</div></div>
      <div style="margin-top:10px"><button class="btn" id="ownerAddBtn">+ Tambah Owner</button></div>
      <div id="ownerMsg"></div>
    </div>`;
  let ownersCache = [];
  // ---- Tambah/Ubah Owner (popup, pilih guru) ----
  // Server demo tidak punya endpoint PUT owner: "Ubah" dilakukan dengan
  // menambah tautan owner baru dulu, baru menghapus tautan lama — bila
  // tambah gagal, tautan lama tetap utuh.
  const openOwnerModal = (owner) => {
    const ownedIds = new Set(ownersCache.map(o => o.teacherId));
    const candidates = S.teachers.filter(t => owner ? (t.id === owner.teacherId || !ownedIds.has(t.id)) : !ownedIds.has(t.id));
    openModal(`<h3>${owner ? `Ubah Owner — ${esc(owner.teacherName)}` : 'Tambah Owner'}</h3>
      <p class="muted">Pilih guru yang ditautkan sebagai owner. Pembagian gajinya memakai persen guru-owner.</p>
      <label>Guru</label>
      <select id="ownerPick">${candidates.length ? candidates.map(t => `<option value="${t.id}" ${owner && t.id === owner.teacherId ? 'selected' : ''}>${esc(t.name)} (${t.nig})</option>`).join('') : '<option value="">(tidak ada guru yang bisa dipilih)</option>'}</select>
      <div style="margin-top:14px" class="row"><button class="btn" id="ownerSave">${owner ? 'Simpan Perubahan' : 'Tambah Owner'}</button><button class="btn ghost" id="ownerCancel">Batal</button></div>
      <div id="ownerModalMsg"></div>`);
    $('#ownerCancel').onclick = () => closeModal();
    $('#ownerSave').onclick = async () => {
      const teacherId = $('#ownerPick').value;
      if (!teacherId) return errBox($('#ownerModalMsg'), 'Pilih guru dulu.');
      if (owner && teacherId === owner.teacherId) { closeModal(); return; }
      const j = await api('/api/owners', 'POST', { teacherId });
      if (!j.ok) return errBox($('#ownerModalMsg'), j.error);
      if (owner) {
        const r = await api(`/api/owners/${owner.id}`, 'DELETE');
        if (!r.ok) return errBox($('#ownerModalMsg'), r.error);
      }
      await loadRefs();
      closeModal();
      loadOwners();
    };
  };
  const loadOwners = async () => {
    const j = await api('/api/owners');
    if (!j.ok) { $('#ownerList').innerHTML = `<div class="err">${esc(j.error)}</div>`; return; }
    ownersCache = j.owners;
    $('#ownerList').innerHTML = j.owners.length ? j.owners.map(o => `<div class="kv"><span><b>${esc(o.teacherName)}</b> (${o.nig}) — ${esc((o.classes || []).join(', '))} <span class="badge amber">Juga mengajar</span></span><span style="white-space:nowrap"><button class="btn ghost small" data-owner-edit="${o.id}">Ubah</button> <button class="btn danger small" data-owner-del="${o.id}">Hapus</button></span></div>`).join('') : '<p class="muted">Belum ada owner.</p>';
    document.querySelectorAll('[data-owner-edit]').forEach(b => b.onclick = () => {
      const o = ownersCache.find(x => String(x.id) === String(b.dataset.ownerEdit));
      if (o) openOwnerModal(o);
    });
    document.querySelectorAll('[data-owner-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Hapus owner ini? Guru tetap ada, hanya status owner-nya yang dicabut.')) return;
      const r = await api(`/api/owners/${b.dataset.ownerDel}`, 'DELETE');
      if (!r.ok) return errBox($('#ownerMsg'), r.error);
      await loadRefs();
      loadOwners();
    });
  };
  $('#ownerAddBtn').onclick = () => openOwnerModal(null);
  loadOwners();
}

// ---------- boot ----------
// Tampilkan formulir masuk SEGERA — jangan tunggu jawaban /api/me dulu.
// Sesi diperiksa di latar belakang; bila masih berlaku, langsung masuk app.
showLogin();
// Logo web kustom (bila ada) tampil di halaman masuk sebelum login.
(async () => {
  try {
    const r = await fetch('/api/public/logo');
    const j = await r.json();
    if (j.ok && j.logo) { const img = $('#loginLogo'); if (img) img.src = j.logo; }
  } catch { /* tetap pakai logo-web.svg bawaan */ }
})();
(async () => {
  const me = await api('/api/me');
  if (me.ok) { S.user = me.user; showApp(); }
})();

