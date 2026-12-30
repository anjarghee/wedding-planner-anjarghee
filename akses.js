// Pop-up bergaya aplikasi, pengganti confirm(), prompt(), dan alert() bawaan browser
(() => {
  let antre = Promise.resolve();
  const buka = (pesan, jenis, awal = '') => {
    const jalan = () => new Promise((selesai) => {
      const bahaya = /hapus|matikan|blokir|cabut/i.test(pesan);
      const el = document.createElement('div');
      el.className = 'dlg-latar';
      el.innerHTML = '<form class="dlg" role="alertdialog" aria-modal="true"><div class="dlg-ikon"></div><p></p><input class="form-input"><div class="dlg-aksi"><button type="button" class="btn btn-outline">Batal</button><button type="submit" class="btn btn-primary"></button></div></form>';
      const form = el.firstChild, input = el.querySelector('input'), [batal, ok] = el.querySelectorAll('button');
      el.querySelector('.dlg-ikon').textContent = bahaya ? '!' : jenis === 'info' ? 'i' : '?';
      el.querySelector('p').textContent = pesan;
      ok.textContent = jenis === 'info' ? 'Mengerti' : /^sertakan/i.test(pesan) ? 'Dengan nominal' : bahaya ? 'Ya, lanjutkan' : 'OK';
      if (/^sertakan/i.test(pesan)) { batal.textContent = 'Tanpa nominal'; el.querySelector('p').textContent = 'Sertakan nominal pembayaran di laporan?'; }
      if (bahaya && jenis !== 'info') { form.classList.add('bahaya'); }
      if (jenis !== 'teks') input.remove(); else { input.value = awal; if (/password/i.test(pesan)) input.type = 'password'; }
      if (jenis === 'info') batal.remove();
      const fokusLama = document.activeElement;
      const tutup = (hasil) => { removeEventListener('keydown', esc, true); el.remove(); fokusLama?.focus?.(); selesai(hasil); };
      const gagal = jenis === 'teks' ? null : false;
      const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); tutup(gagal); } };
      addEventListener('keydown', esc, true);
      batal.onclick = () => tutup(gagal);
      form.onsubmit = (e) => { e.preventDefault(); tutup(jenis === 'teks' ? input.value : true); };
      document.body.appendChild(el);
      (jenis === 'teks' ? input : bahaya && jenis !== 'info' ? batal : ok).focus();
    });
    return (antre = antre.then(jalan));
  };
  window.tanya = (pesan) => buka(String(pesan), 'tanya');
  window.tanyaTeks = (pesan, awal) => buka(String(pesan), 'teks', awal);
  window.alert = (pesan) => { buka(String(pesan), 'info'); };
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
.dlg-latar{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,35,30,.5);animation:dlg-muncul .18s ease}
.dlg{width:100%;max-width:400px;max-height:90vh;overflow-y:auto;background:#fff;border-radius:22px;padding:24px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.25);animation:dlg-naik .22s ease}
.dlg-ikon{width:48px;height:48px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;background:#f4ecd8;color:var(--emerald)}
.dlg p{white-space:pre-line;font-size:14px;line-height:1.6;margin:0 0 16px;overflow-wrap:anywhere}
.dlg input{margin-bottom:16px;font-size:16px}
.dlg-aksi{display:flex;gap:10px}.dlg-aksi .btn{flex:1;justify-content:center;min-height:42px}
.dlg.bahaya .dlg-ikon{background:#fdeaea;color:var(--danger)}
.dlg.bahaya .btn-primary{background:var(--danger);border-color:var(--danger);color:#fff}
@keyframes dlg-muncul{from{opacity:0}}
@keyframes dlg-naik{from{transform:translateY(14px) scale(.97)}}
@media(prefers-reduced-motion:reduce){.dlg,.dlg-latar{animation:none}}
` }));
})();

// Akses WO & privasi. Dipakai index.html, wo.html, dan admin.html.
(() => {
  const el = (html) => { const d = document.createElement('div'); d.className = 'card'; d.style.marginBottom = '16px'; d.innerHTML = html; return d; };
  const clean = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const db = supabaseClient;
  const fail = (error) => error && alert('Gagal: ' + error.message);

  // APLIKASI KLIEN (index.html)
  if (document.getElementById('profile-akun')) {
    const card = el('<div class="card-title">Akses Wedding Organizer</div><div></div>');
    document.getElementById('profile-akun').prepend(card);
    const note = el('Transaksi dan RAB disembunyikan oleh klien, sehingga angkanya tampil Rp0.');
    note.classList.add('hidden');
    document.querySelector('#page-dashboard .stats-grid').before(note);
    let rows = [];
    async function load() {
      const vendor = state.member?.role === 'VENDOR';
      const { data } = await db.from('wo_access').select('*').eq('workspace_id', state.workspace.id);
      rows = data || [];
      card.classList.toggle('hidden', vendor);
      const mine = vendor && rows.find(r => r.wo_user_id === state.user.id);
      note.classList.toggle('hidden', !mine?.hide_money);
      if (mine?.hide_savings || (vendor && state.settings.force_hide_savings)) document.querySelector(`[onclick="switchSubtab('finance', 'savings', this)"]`)?.classList.add('hidden');
      const box = (r, key, label) => `<label style="display:block"><input type="checkbox" data-id="${r.id}" data-key="${key}" ${r[key] ? 'checked' : ''}> ${label}</label>`;
      card.lastElementChild.innerHTML = rows.map(r => `<div class="log-item"><div><strong>${clean(r.wo_name)}</strong> <span class="chip">${{ pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' }[r.status]}</span>${box(r, 'hide_savings', 'Sembunyikan tabungan')}${box(r, 'hide_money', 'Sembunyikan transaksi & RAB')}</div><div class="td-actions">${r.status !== 'approved' ? `<button type="button" class="btn-edit-sm" data-id="${r.id}" data-set="approved">Setujui</button>` : ''}${r.status !== 'rejected' ? `<button type="button" class="btn-danger-ghost" data-id="${r.id}" data-set="rejected">${r.status === 'approved' ? 'Cabut' : 'Tolak'}</button>` : ''}</div></div>`).join('') || '<div class="empty-state">Belum ada permintaan dari WO.</div>';
    }
    const save = async (id, patch) => { fail((await db.from('wo_access').update(patch).eq('id', id)).error); await load(); };
    card.onclick = e => { const b = e.target.closest('[data-set]'); if (b) save(b.dataset.id, { status: b.dataset.set }); };
    card.onchange = e => save(e.target.dataset.id, { [e.target.dataset.key]: e.target.checked });
    const refresh = window.refreshAllData;
    window.refreshAllData = async () => { await refresh(); await load(); };
  }

  // PANEL WO (wo.html)
  if (document.getElementById('tab-clients')) {
    const card = el('<div class="card-title">Hubungkan klien yang sudah punya akun</div><div class="header-tools" style="margin-top:10px"><input class="form-input ws-search" placeholder="Kode pasangan" aria-label="Kode pasangan"><button type="button" class="btn btn-primary btn-sm">Kirim permintaan</button></div><p class="list-meta" style="margin-top:8px">Klien muncul di daftar setelah menyetujui. Muat ulang halaman untuk memeriksa.</p>');
    document.getElementById('tab-clients').prepend(card);
    const input = card.querySelector('input');
    card.querySelector('button').onclick = async () => {
      if (!input.value.trim()) return;
      const { data, error } = await db.rpc('request_wo_access', { p_code: input.value });
      if (error) return fail(error);
      showToast(data); input.value = '';
    };
    const open = window.openDetail;
    window.openDetail = async (id) => {
      open(id);
      const box = el('<div class="form-label">Catatan internal WO (tidak terlihat klien)</div><textarea class="form-input" rows="3" disabled></textarea><button type="button" class="btn btn-outline btn-sm" style="margin-top:8px" disabled>Simpan catatan</button>');
      document.getElementById('detailBody').appendChild(box);
      const area = box.querySelector('textarea'), btn = box.querySelector('button');
      const { data, error } = await db.from('wo_notes').select('note').eq('workspace_id', id).eq('wo_user_id', woState.user.id).maybeSingle();
      if (error) return fail(error);
      area.value = data?.note || ''; area.disabled = btn.disabled = false;
      btn.onclick = async () => {
        const res = await db.from('wo_notes').upsert({ workspace_id: id, wo_user_id: woState.user.id, note: area.value });
        res.error ? fail(res.error) : showToast('Catatan disimpan.');
      };
    };
  }

  // PANEL SUPERADMIN (admin.html)
  const adminLink = document.querySelector('a[href="wo.html"]');
  if (adminLink && !document.getElementById('profile-akun')) {
    const card = el('<div class="card-title">Privasi global</div><label><input type="checkbox"> Sembunyikan catatan tabungan dari semua WO</label>');
    adminLink.closest('header, .topbar').after(card);
    const check = card.querySelector('input');
    db.from('app_settings').select('force_hide_savings').eq('id', 1).maybeSingle().then(({ data }) => check.checked = !!data?.force_hide_savings);
    check.onchange = async () => {
      const { error } = await db.from('app_settings').update({ force_hide_savings: check.checked }).eq('id', 1);
      if (error) { check.checked = !check.checked; fail(error); }
    };
  }
})();

// Kartu "Mulai dari sini" dan pelengkapan profil vendor
(() => {
  const make = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };

  // 1. index.html: kartu langkah awal
  if (document.getElementById('profile-akun')) {
    const card = make('card hidden', '');
    document.querySelector('#page-dashboard .stats-grid').before(card);
    const hideKey = () => 'mulai-tutup-' + state.workspace.id;
    let steps = [];
    async function render() {
      let closed = false;
      try { closed = !!localStorage.getItem(hideKey()); } catch {}
      if (closed || state.member?.role === 'VENDOR') return card.classList.add('hidden');
      const { count } = await supabaseClient.from('workspace_members').select('*', { count: 'exact', head: true }).eq('workspace_id', state.workspace.id);
      steps = [
        ['Bagikan kode ke pasangan', count >= 2, 'Salin kode', () => copyText(state.workspace.invite_code, 'Kode pasangan disalin')],
        ['Isi tanggal acara dan target budget', !!state.workspace.wedding_date && Number(state.workspace.target_budget) > 0, 'Buka Profil', () => showPage('profile')],
        ['Isi pos RAB', state.rab.length > 0, 'Buka Keuangan', () => showPage('finance')],
        ['Tambah atau impor tamu', state.guests.length > 0, 'Buka Tamu', () => showPage('guests')],
        ['Tambah vendor', state.vendors.length > 0, 'Buka Vendor', () => showPage('vendor')]
      ];
      const done = steps.filter(s => s[1]).length;
      card.classList.toggle('hidden', done === steps.length);
      card.innerHTML = `<div class="card-header"><div class="card-title">Mulai dari sini · ${done}/${steps.length}</div><button type="button" class="btn btn-outline btn-sm" data-close>Sembunyikan</button></div><div class="progress-track"><div class="progress-fill" style="width:${done / steps.length * 100}%"></div></div>` +
        steps.map(([text, ok, action], i) => `<div class="log-item" style="align-items:center"><span style="${ok ? 'text-decoration:line-through;opacity:.55' : 'font-weight:600'}">${ok ? '✓' : i + 1 + '.'} ${text}</span>${ok ? '' : `<button type="button" class="btn-edit-sm" data-step="${i}">${action}</button>`}</div>`).join('');
    }
    card.onclick = e => {
      if (e.target.closest('[data-close]')) {
        try { localStorage.setItem(hideKey(), '1'); } catch {}
        card.classList.add('hidden');
      }
      const b = e.target.closest('[data-step]');
      if (b) steps[b.dataset.step][3]();
    };
    const refresh = window.refreshAllData;
    window.refreshAllData = async () => { await refresh(); await render(); };
  }

  // 2. wo.html: akun sudah terverifikasi tetapi profil vendor belum ada
  if (document.getElementById('deniedView')?.querySelector('#deniedMsg') && typeof woState !== 'undefined') {
    const denied = window.showDenied;
    window.showDenied = (msg) => {
      denied(msg);
      if (!woState.user || woState.profile) return;
      document.getElementById('deniedMsg').textContent = `Lengkapi profil usaha untuk ${woState.user.email}. Isi hanya jika Anda vendor/WO, karena akun vendor tidak bisa bergabung sebagai calon pengantin.`;
      const form = document.createElement('form');
      form.style.cssText = 'text-align:left;margin-bottom:12px';
      const normalizeWa = (raw) => { let d = String(raw ?? '').replace(/\D/g, ''); if (!d) return ''; if (d.startsWith('0')) d = '62' + d.slice(1); else if (d.startsWith('8')) d = '62' + d; else if (!d.startsWith('62')) d = '62' + d; return '+' + d; };
      form.innerHTML = '<div class="form-group"><label class="form-label">Nama usaha / brand</label><input class="form-input" name="business_name" required></div><div class="form-group"><label class="form-label">Nomor WhatsApp</label><input class="form-input" name="whatsapp" type="tel" placeholder="+6282314xxxxxx" required></div><button class="btn btn-primary">Simpan dan masuk panel</button>';
      const waInput = form.querySelector('[name="whatsapp"]');
      if (waInput) waInput.addEventListener('blur', () => { waInput.value = normalizeWa(waInput.value); });
      document.getElementById('deniedMsg').after(form);
      form.onsubmit = async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button');
        btn.disabled = true;
        const v = Object.fromEntries(new FormData(form));
        const { error } = await supabaseClient.from('wo_profiles').insert({ user_id: woState.user.id, business_name: v.business_name.trim(), whatsapp: normalizeWa(v.whatsapp), max_workspaces: 10, is_active: true });
        if (error) { btn.disabled = false; return alert('Gagal menyimpan: ' + error.message); }
        location.reload();
      };
    };
  }
})();

// Panel WO: template checklist/rundown dan laporan PDF
(() => {
  if (typeof woState === 'undefined') return;
  const db = supabaseClient;
  const fail = (e) => showToast('Gagal: ' + e.message, true);
  const label = { checklists: 'Checklist', rundown: 'Rundown' };
  const ambil = (tabel, ws) => db.from(tabel).select('*').eq('workspace_id', ws);
  const kunci = (kind, x) => String(kind === 'checklists' ? x.title : `${String(x.start_time).slice(0, 5)}|${x.activity}`).toLowerCase();

  const open = window.openDetail;
  window.openDetail = async (id) => {
    await open(id);
    const box = document.createElement('div');
    box.className = 'card';
    box.innerHTML = '<div class="form-label">Template</div><select class="form-select" aria-label="Pilih template"></select><div class="header-tools" style="margin:8px 0"><button type="button" class="btn btn-primary btn-sm" data-a="pasang">Pasang ke klien ini</button><button type="button" class="btn-danger-ghost" data-a="hapus">Hapus template</button></div><div class="header-tools"><button type="button" class="btn btn-outline btn-sm" data-a="checklists">Simpan checklist jadi template</button><button type="button" class="btn btn-outline btn-sm" data-a="rundown">Simpan rundown jadi template</button></div><button type="button" class="btn btn-gold btn-sm" data-a="pdf" style="margin-top:12px">Laporan PDF</button>';
    document.getElementById('detailBody').appendChild(box);
    const select = box.querySelector('select');
    let list = [];
    async function muat() {
      const { data, error } = await db.from('wo_templates').select('*').order('name');
      if (error) return fail(error);
      list = data;
      select.innerHTML = list.map(t => `<option value="${esc(t.id)}">${esc(t.name)} (${label[t.kind]}, ${t.items.length})</option>`).join('') || '<option value="">Belum ada template</option>';
    }

    box.onclick = async (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const a = b.dataset.a, t = list.find(x => x.id === select.value);
      if (a === 'pdf') return laporan(id);
      b.disabled = true;
      try {
        if (label[a]) {
          const { data, error } = await ambil(a, id);
          if (error) return fail(error);
          const rows = data.filter(r => a !== 'checklists' || r.module === 'Persiapan');
          if (!rows.length) return showToast(`${label[a]} klien ini masih kosong.`, true);
          const name = await tanyaTeks('Nama template:');
          if (!name?.trim()) return;
          const items = rows.map(({ id, workspace_id, created_at, updated_at, created_by, due_date, status, ...rest }) => rest);
          const res = await db.from('wo_templates').insert({ name: name.trim(), kind: a, items });
          if (res.error) return fail(res.error);
          showToast('Template disimpan.');
          await muat();
        } else if (t && a === 'hapus') {
          if (!await tanya(`Hapus template "${t.name}"?`)) return;
          const res = await db.from('wo_templates').delete().eq('id', t.id);
          if (res.error) return fail(res.error);
          await muat();
        } else if (t && a === 'pasang') {
          const { data, error } = await ambil(t.kind, id);
          if (error) return fail(error);
          const ada = new Set(data.map(x => kunci(t.kind, x)));
          const rows = t.items.filter(x => !ada.has(kunci(t.kind, x))).map(x => ({ ...x, workspace_id: id, ...(t.kind === 'checklists' ? { status: 'Belum' } : {}) }));
          if (!rows.length) return showToast('Semua isi template sudah ada di klien ini.');
          if (!await tanya(`Tambahkan ${rows.length} data ke klien ini?`)) return;
          const res = await db.from(t.kind).insert(rows);
          if (res.error) return fail(res.error);
          await loadWoData();
          showToast(`${rows.length} data ditambahkan.`);
        }
      } finally { b.disabled = false; }
    };
    await muat();
  };

  async function laporan(id) {
    const ws = woState.workspaces.find(w => w.id === id);
    const uang = await tanya('Sertakan nominal pembayaran?\nOK = dengan nominal, Batal = tanpa nominal.');
    const win = window.open('', '_blank');
    if (!win) return showToast('Izinkan pop-up untuk membuat laporan.', true);
    win.document.write('Menyiapkan laporan...');
    const res = await Promise.all(['checklists', 'rundown', 'vendors', 'guests', 'transactions'].map(t => ambil(t, id)));
    const error = res.find(r => r.error)?.error;
    if (error) { win.close(); return fail(error); }
    const [cl, run, ven, gst, tx] = res.map(r => r.data);
    const table = (judul, head, rows) => `<h2>${judul}</h2>` + (rows.length ? `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c || '-')}</td>`).join('')}</tr>`).join('')}</table>` : '<p>Belum ada data.</p>');
    run.sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
    const tgl = ws.wedding_date ? new Date(ws.wedding_date + 'T00:00:00').toLocaleDateString('id-ID', { dateStyle: 'full' }) : '-';
    win.document.open();
    win.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Laporan ${esc(ws.couple_name)}</title><style>body{font:12px/1.5 sans-serif;color:#222;margin:24px}h1,h2{color:#173a32}h2{margin-top:22px;font-size:15px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:5px 7px;text-align:left;vertical-align:top}th{background:#173a32;color:#fff}tr{break-inside:avoid}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:14mm}</style></head><body><h1>${esc(ws.couple_name)}</h1><p>${esc(tgl)}<br>Disusun oleh ${esc(woState.profile.business_name)}<br>${gst.length} undangan, ${gst.reduce((s, g) => s + Number(g.pax_estimate || 0), 0)} orang · Tugas selesai ${cl.filter(c => c.status === 'Selesai').length}/${cl.length}</p>`
      + table('Susunan acara', ['Waktu', 'Kegiatan', 'PIC', 'Lokasi'], run.map(r => [`${String(r.start_time || '').slice(0, 5)}–${String(r.end_time || '').slice(0, 5)}`, r.activity, r.pic_name, r.location]))
      + table('Vendor', ['Nama', 'Kategori', 'Status'], ven.map(v => [v.name, v.category_name, v.status]))
      + table('Checklist', ['Tugas', 'PIC', 'Status'], cl.map(c => [c.title, c.pic, c.status]))
      + (uang ? table('Pembayaran tercatat', ['Judul', 'Tanggal', 'Nominal'], tx.map(x => [x.title, x.paid_at, formatRp(x.amount)])) + `<p><strong>Total: ${formatRp(tx.reduce((s, x) => s + Number(x.amount || 0), 0))}</strong></p>` : '')
      + '</body></html>');
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  }
})();

// Panel WO: tugas tim hari-H dan perapian tampilan
(() => {
  if (typeof woState === 'undefined') return;
  const db = supabaseClient;
  const fail = (e) => showToast('Gagal: ' + e.message, true);

  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#tab-clients>.card{margin-bottom:16px}
#tab-clients .card-header{flex-direction:column;align-items:stretch}
#tab-clients .card-header .header-tools{display:grid;grid-template-columns:170px 1fr auto;gap:8px;width:100%}
#tab-clients .header-tools .form-input{max-width:none;width:100%;margin:0}
#detailModal .modal-card{max-width:640px;max-height:90vh;overflow-y:auto}
#detailBody .card{padding:16px;margin:12px 0 0;box-shadow:none}
#detailBody summary{cursor:pointer;font-weight:700;color:var(--emerald)}
.nt{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--border);font-size:13px}
.nt .chip{flex:none;min-width:76px;text-align:center}
.tm{display:grid;grid-template-columns:1fr 2fr 110px auto;gap:6px;margin:10px 0}
@media(max-width:640px){#tab-clients .card-header .header-tools,.tm{grid-template-columns:1fr}}
` }));

  // Tombol pintas tugas & catatan di hitungan mundur
  const countdown = window.renderCountdownSection;
  window.renderCountdownSection = () => {
    countdown();
    document.querySelectorAll('#countdownAllList .cd-item-right a[href*="ws_id="]').forEach(link => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-primary btn-sm', textContent: 'Tugas & Catatan' });
      b.onclick = () => openDetail(new URL(link.href).searchParams.get('ws_id'));
      link.before(b);
    });
  };
  const clients = window.renderClients;
  window.renderClients = () => {
    clients();
    if (!woState.workspaces.length) document.getElementById('clientList').innerHTML = '<div class="empty-state">Belum ada klien. Buat klien baru atau hubungkan lewat kode pasangan.</div>';
  };

  // TUGAS TIM HARI-H
  const open = window.openDetail;
  window.openDetail = async (id) => {
    await open(id);
    const box = document.createElement('details');
    box.className = 'card';
    box.innerHTML = '<summary>Tugas tim hari-H</summary><form class="tm"><input class="form-input" name="member" placeholder="Nama anggota" required><input class="form-input" name="task" placeholder="Tugas" required><input class="form-input" type="time" name="at_time" aria-label="Jam"><button class="btn btn-primary btn-sm">Tambah</button></form><div></div><button type="button" class="btn btn-outline btn-sm" data-salin style="margin-top:8px">Salin untuk WhatsApp</button>';
    document.getElementById('detailBody').appendChild(box);
    const form = box.querySelector('form'), list = form.nextElementSibling;
    let tugas = [];
    async function muat() {
      const { data, error } = await db.from('wo_tasks').select('*').eq('workspace_id', id).order('at_time');
      if (error) return fail(error);
      tugas = data;
      list.innerHTML = tugas.map(t => `<div class="nt"><input type="checkbox" data-id="${esc(t.id)}" ${t.done ? 'checked' : ''} aria-label="Selesai"><span style="flex:1;${t.done ? 'text-decoration:line-through;opacity:.6' : ''}"><strong>${esc(String(t.at_time || '').slice(0, 5))} ${esc(t.member)}</strong><br>${esc(t.task)}</span><button type="button" class="btn-danger-ghost" data-hapus="${esc(t.id)}">Hapus</button></div>`).join('') || '<div class="empty-state">Belum ada tugas.</div>';
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      const { error } = await db.from('wo_tasks').insert({ ...v, at_time: v.at_time || null, workspace_id: id });
      if (error) return fail(error);
      form.reset(); await muat();
    };
    box.onchange = async (e) => {
      if (!e.target.dataset.id) return;
      const { error } = await db.from('wo_tasks').update({ done: e.target.checked }).eq('id', e.target.dataset.id);
      if (error) fail(error);
      await muat();
    };
    box.onclick = async (e) => {
      const h = e.target.closest('[data-hapus]');
      if (h && await tanya('Hapus tugas ini?')) {
        const { error } = await db.from('wo_tasks').delete().eq('id', h.dataset.hapus);
        if (error) fail(error);
        await muat();
      }
      if (e.target.closest('[data-salin]')) {
        const teks = 'Tugas tim hari-H\n' + tugas.map(t => `- ${String(t.at_time || '').slice(0, 5)} ${t.member}: ${t.task}`).join('\n');
        navigator.clipboard.writeText(teks).then(() => showToast('Daftar tugas disalin.'), () => showToast('Gagal menyalin.', true));
      }
    };
    await muat();
  };
})();

// Panel WO: Bantuan & Request Fitur
(() => {
  if (typeof woState === 'undefined') return;
  const make = (tag, cls, html) => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
  const pilihan = [
    ['Tanya Cara Pakai', 'Kelola klien, permintaan akses, template, tugas tim, atau laporan.', 'saya ingin bertanya cara pakai panel WO'],
    ['Laporkan Kendala / Error', 'Sertakan screenshot dan langkah sebelum error muncul.', 'saya ingin melaporkan kendala di panel WO'],
    ['Tambah Kuota Klien', 'Ajukan penambahan slot jika kuota sudah hampir penuh.', 'saya ingin menambah kuota klien'],
    ['Request Fitur Baru', 'Saran fitur yang membantu pekerjaan tim WO Anda.', 'saya punya usulan fitur untuk panel WO']
  ];

  const modal = make('div', 'modal-backdrop hidden', '<div class="modal-card" style="max-width:460px;max-height:90vh;overflow-y:auto" role="dialog" aria-modal="true" aria-label="Bantuan"><div class="modal-head"><div class="card-title">Bantuan &amp; Request Fitur</div><button type="button" class="modal-close" aria-label="Tutup">×</button></div><p class="list-meta" style="margin-bottom:12px">Hubungi tim Anjarghee Invitation via WhatsApp:</p>' +
    pilihan.map(([judul, info], i) => `<a data-i="${i}" target="_blank" rel="noopener" style="display:block;padding:12px 16px;margin-top:8px;border:1px solid var(--border);border-radius:12px;background:#fdfcfa;text-decoration:none"><strong style="color:var(--emerald)">${judul}</strong><br><span class="list-meta">${info}</span></a>`).join('') + '</div>');
  document.body.appendChild(modal);
  const tutup = () => modal.classList.add('hidden');
  modal.onclick = (e) => { if (e.target === modal || e.target.closest('.modal-close')) tutup(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });

  const card = make('div', 'card', '<div class="card-header"><div><div class="card-title">Bantuan &amp; Request Fitur</div><div class="list-meta">Ada kendala atau ide? Hubungi admin.</div></div><button type="button" class="btn btn-outline btn-sm">Buka Bantuan</button></div>');
  document.getElementById('wo-profile-akun').lastElementChild.before(card);
  card.querySelector('button').onclick = () => {
    const usaha = woState.profile?.business_name || '-';
    modal.querySelectorAll('a[data-i]').forEach(a => a.href = 'https://wa.me/6282314645425?text=' + encodeURIComponent(`Halo Admin Anjarghee Invitation, ${pilihan[a.dataset.i][2]}.\nUsaha: ${usaha}\nEmail: ${woState.user.email}`));
    modal.classList.remove('hidden');
  };
})();

// Angka ringkasan tidak terpotong di layar sempit
if (document.getElementById('profile-akun')) document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.stat-value{font-size:clamp(15px,3.8vw,21px);white-space:nowrap}' }));

// Panel superadmin: riwayat perubahan
(() => {
  const link = document.querySelector('a[href="wo.html"]');
  if (!link || document.getElementById('profile-akun')) return;
  const db = supabaseClient;
  const clean = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const nama = { workspaces: 'Workspace', workspace_members: 'Anggota', rab_categories: 'RAB', transactions: 'Transaksi', wedding_savings: 'Tabungan', checklists: 'Checklist', seserahan: 'Seserahan', vendors: 'Vendor', guests: 'Tamu', dresscodes: 'Seragam', rundown: 'Rundown', wo_profiles: 'Profil WO', wo_access: 'Akses WO' };
  const aksi = { INSERT: 'Tambah', UPDATE: 'Ubah', DELETE: 'Hapus' };
  const card = document.createElement('div');
  card.className = 'card';
  card.style.margin = '16px 0';
  card.innerHTML = `<div class="card-title">Riwayat Perubahan</div><div class="header-tools" style="margin:10px 0"><select class="form-select" data-f="action" style="width:auto"><option value="">Semua aksi</option>${Object.entries(aksi).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><select class="form-select" data-f="table_name" style="width:auto"><option value="">Semua data</option>${Object.entries(nama).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button type="button" class="btn btn-primary btn-sm">Muat riwayat</button></div><div></div><button type="button" class="btn btn-outline btn-sm hidden">Muat lebih banyak</button>`;
  const footer = document.querySelector('.site-footer');
  footer ? footer.before(card) : link.closest('header').parentElement.append(card);
  const [show, more] = card.querySelectorAll('button'), list = more.previousElementSibling;
  let offset = 0;
  async function load(reset) {
    if (reset) { offset = 0; list.innerHTML = ''; }
    let q = db.from('audit_log').select('*').order('id', { ascending: false }).range(offset, offset + 29);
    card.querySelectorAll('[data-f]').forEach(f => { if (f.value) q = q.eq(f.dataset.f, f.value); });
    const [{ data, error }, ws] = await Promise.all([q, db.from('workspaces').select('id, couple_name')]);
    if (error) return alert('Gagal memuat riwayat: ' + error.message);
    const klien = Object.fromEntries((ws.data || []).map(w => [w.id, w.couple_name]));
    list.insertAdjacentHTML('beforeend', data.map(r => {
      const row = r.new_data || r.old_data || {};
      const judul = row.name || row.title || row.couple_name || row.activity || row.display_name || row.business_name || row.wo_name || row.group_name || '';
      const beda = r.action === 'UPDATE'
        ? Object.keys(r.new_data).filter(k => JSON.stringify(r.new_data[k]) !== JSON.stringify(r.old_data[k])).map(k => `${k}: ${JSON.stringify(r.old_data[k])} → ${JSON.stringify(r.new_data[k])}`)
        : Object.entries(row).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
      return `<details style="border-top:1px solid var(--border);padding:8px 0;font-size:13px"><summary><span class="chip ${r.action === 'DELETE' ? 'chip-danger' : ''}">${aksi[r.action]}</span> <strong>${clean(nama[r.table_name])}</strong> ${clean(judul)} · ${clean(klien[r.workspace_id] || (r.workspace_id ? 'Workspace terhapus' : '-'))}<br><span class="list-meta">${clean(r.actor_email || 'sistem')} · ${clean(new Date(r.at).toLocaleString('id-ID'))}</span></summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${clean(beda.join('\n'))}</pre></details>`;
    }).join('') || (offset ? '' : '<div class="empty-state">Belum ada riwayat.</div>'));
    offset += data.length;
    more.classList.toggle('hidden', data.length < 30);
  }
  show.onclick = () => load(true);
  more.onclick = () => load(false);
})();

// Link lihat saja (satu kartu) dan username akun vendor
(() => {
  const make = (html) => Object.assign(document.createElement('div'), { className: 'card', innerHTML: html });

  if (document.getElementById('profile-akun')) {
    const card = make('<div class="card-title">Link lihat saja untuk keluarga / WO</div><p class="list-meta" style="margin-bottom:12px">Tanpa nominal dan tidak bisa mengubah data. Jika link tersebar ke orang yang salah, matikan lalu bagikan link baru.</p><div class="td-actions" style="flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm">Salin link</button><button type="button" class="btn-danger-ghost">Matikan link lama</button></div>');
    document.getElementById('profile-akun').prepend(card);
    const [salin, ganti] = card.querySelectorAll('button');
    salin.onclick = () => copyShareLink();
    ganti.onclick = async () => {
      if (!await tanya('Link lama tidak akan bisa dibuka lagi. Lanjutkan?')) return;
      const { data, error } = await supabaseClient.rpc('ganti_share_token', { p_ws: state.workspace.id });
      if (error) return alert('Gagal: ' + error.message);
      state.workspace.share_token = data;
      alert('Link lama sudah mati. Tekan "Salin link" untuk membagikan yang baru.');
    };
    const refresh = window.refreshAllData;
    window.refreshAllData = async () => { await refresh(); card.classList.toggle('hidden', state.member?.role === 'VENDOR'); };
  }

  const panel = document.getElementById('wo-profile-akun');
  if (!panel) return;
  const card = make('<div class="card-title">Username Login</div><p class="list-meta" style="margin-bottom:12px">Huruf kecil, angka, titik, garis bawah, atau strip. Minimal 3 karakter. Nama usaha dan nomor WA diubah pada kartu di atas.</p><form><div class="form-group"><input class="form-input" name="u" required pattern="[a-z0-9._\\-]{3,}" aria-label="Username baru" placeholder="Username baru" autocapitalize="none"></div><button class="btn btn-primary">Simpan username</button></form>');
  panel.firstElementChild.after(card);
  const form = card.querySelector('form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const username = form.u.value.trim().toLowerCase();
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      const { error } = await supabaseClient.rpc('set_account_username', { p_username: username, p_whatsapp: woState.profile?.whatsapp || null });
      if (error) return showToast(/already/i.test(error.message) ? 'Username sudah dipakai akun lain.' : 'Gagal: ' + error.message, true);
      const res = await supabaseClient.auth.updateUser({ data: { username } });
      if (res.error) return showToast('Gagal: ' + res.error.message, true);
      showToast('Username disimpan. Coba login dengan username baru.');
      form.reset();
    } finally { btn.disabled = false; }
  };
})();

// Panel WO: tanggal bergabung dan tampilan kartu / tabel
(() => {
  const list = document.getElementById('clientList');
  if (!list || typeof woState === 'undefined') return;
  const simpan = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const ambil = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  let mode = ambil('wo-tampilan') || 'card', zoom = Number(ambil('wo-zoom')) || 1, gabung = {};

  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
.tampil{display:flex;gap:6px;justify-content:flex-end;align-items:center;flex-wrap:wrap;margin:8px 0}
.tampil .aktif{background:var(--emerald);color:#fff}
.tbl-klien{overflow-x:auto;border:1px solid var(--border);border-radius:14px}
.tbl-klien table{width:100%;border-collapse:collapse;font-size:calc(13px * var(--z,1));white-space:nowrap}
.tbl-klien th,.tbl-klien td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--border)}
.tbl-klien th{background:var(--emerald);color:#fff}
` }));
  const bar = document.createElement('div');
  bar.className = 'tampil';
  bar.innerHTML = '<button type="button" class="btn btn-outline btn-sm" data-m="card">Kartu</button><button type="button" class="btn btn-outline btn-sm" data-m="table">Tabel</button><button type="button" class="btn btn-outline btn-sm" data-z="-0.1" aria-label="Perkecil tabel">−</button><button type="button" class="btn btn-outline btn-sm" data-z="0.1" aria-label="Perbesar tabel">+</button>';
  list.before(bar);

  const tanggal = (ws) => {
    const sendiri = ws.wo_owner_id === woState.user.id;
    const t = sendiri ? ws.created_at : gabung[ws.id];
    return `${sendiri ? 'Dibuat' : 'Bergabung'} ${t ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}`;
  };

  const asli = window.renderClients;
  window.renderClients = () => {
    asli();
    bar.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('aktif', b.dataset.m === mode));
    bar.querySelectorAll('[data-z]').forEach(b => b.classList.toggle('hidden', mode !== 'table'));
    const baris = [...list.querySelectorAll('.list-item')].map(item => {
      const id = item.querySelector('[onclick^="openDetail"]')?.getAttribute('onclick').split("'")[1];
      return { item, ws: woState.workspaces.find(w => w.id === id) };
    }).filter(x => x.ws);
    if (!baris.length) return;
    if (mode === 'card') {
      baris.forEach(({ item, ws }) => item.querySelector('.list-meta').insertAdjacentHTML('beforeend', ` &middot; <strong>${esc(tanggal(ws))}</strong>`));
      return;
    }
    const rows = baris.map(({ item, ws }) => {
      const terpakai = woState.tx.filter(t => t.workspace_id === ws.id).reduce((s, t) => s + Number(t.amount || 0), 0);
      const acara = ws.wedding_date ? new Date(ws.wedding_date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
      return `<tr><td><strong>${esc(ws.couple_name)}</strong></td><td>${esc(ws.invite_code)}</td><td>${esc(tanggal(ws))}</td><td>${esc(acara)}</td><td>${formatRp(terpakai)}</td><td><div class="td-actions">${item.querySelector('.list-actions').innerHTML}</div></td></tr>`;
    }).join('');
    list.innerHTML = `<div class="tbl-klien" style="--z:${zoom}"><table><thead><tr><th>Klien</th><th>Kode</th><th>Masuk</th><th>Tanggal acara</th><th>Realisasi</th><th>Aksi</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  };
  bar.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.m) { mode = b.dataset.m; simpan('wo-tampilan', mode); }
    else { zoom = Math.min(1.4, Math.max(0.8, Math.round((zoom + Number(b.dataset.z)) * 10) / 10)); simpan('wo-zoom', zoom); }
    renderClients();
  };

  const muat = window.loadWoData;
  window.loadWoData = async (...a) => {
    await muat(...a);
    const { data } = await supabaseClient.from('wo_access').select('workspace_id, approved_at').eq('wo_user_id', woState.user.id);
    gabung = Object.fromEntries((data || []).map(r => [r.workspace_id, r.approved_at]));
    renderClients();
  };
})();

// Perapian hasil tes: angka tidak terpotong, tombol jendela Detail tetap di bawah
(() => {
  if (typeof woState === 'undefined') return;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.stat-value{font-size:clamp(15px,4.4vw,22px);white-space:nowrap}.cd-item-right{flex-wrap:wrap;gap:6px}.cd-item-right .btn{white-space:nowrap;height:auto;min-height:36px}' }));
  const open = window.openDetail;
  window.openDetail = async (id) => {
    await open(id);
    const body = document.getElementById('detailBody');
    const aksi = [...body.querySelectorAll('a')].find(a => a.textContent.includes('Kelola Klien'))?.parentElement;
    if (aksi && aksi !== body) body.appendChild(aksi);
  };
})();

// Nomor WA bantuan mengikuti pengaturan superadmin
(() => {
  if (location.pathname.endsWith('admin.html')) return;
  let nomor = '';
  supabaseClient.from('app_settings').select('admin_wa').eq('id', 1).maybeSingle().then(({ data }) => nomor = String(data?.admin_wa || '').replace(/\D/g, '').replace(/^0/, '62'));
  const ganti = (url) => nomor ? String(url).replace('wa.me/6282314645425', 'wa.me/' + nomor) : url;
  addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="wa.me/6282314645425"]'); if (a) a.href = ganti(a.href); }, true);
  if (typeof window.open === 'function') {
    const buka = window.open.bind(window);
    window.open = (url, ...r) => buka(url && ganti(url), ...r);
  }
})();

// Superadmin: semua akun, hapus vendor, dan pengaturan tambahan
(() => {
  const tabs = document.querySelector('[data-tab="settings"]');
  const setForm = document.getElementById('tab-settings');
  if (!tabs || !setForm) return;
  const db = supabaseClient;
  const clean = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const tgl = (t) => t ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
  let akun = [];

  const tombol = document.createElement('button');
  tombol.className = 'subtab-btn'; tombol.dataset.tab = 'akun'; tombol.textContent = 'Semua Akun';
  tabs.before(tombol);
  const panel = document.createElement('section');
  panel.id = 'tab-akun'; panel.className = 'hidden';
  panel.innerHTML = '<div class="card"><div class="card-title">Semua Akun Terdaftar</div><p class="list-meta" id="akunRingkas"></p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><input class="form-input" type="search" placeholder="Cari username, WA, nama usaha, atau ruang" style="flex:1;min-width:200px"><select class="form-select" style="width:auto"><option value="">Semua tipe</option><option>Pasangan</option><option>Vendor</option><option>Belum gabung</option><option>Superadmin</option></select><button type="button" class="btn btn-outline btn-sm" data-unduh>Unduh CSV</button></div><div id="akunList"></div></div>';
  setForm.before(panel);
  const cari = panel.querySelector('input'), tipe = panel.querySelector('select'), list = panel.querySelector('#akunList');
  const saring = () => akun.filter(a => (!tipe.value || a.tipe === tipe.value) && [a.username, a.email, a.wa, a.usaha, a.ruang].join(' ').toLowerCase().includes(cari.value.toLowerCase()));

  function gambar() {
    const hitung = (t) => akun.filter(a => a.tipe === t).length;
    panel.querySelector('#akunRingkas').textContent = `${akun.length} akun: ${hitung('Pasangan')} pasangan, ${hitung('Vendor')} vendor, ${hitung('Belum gabung')} belum gabung.`;
    list.innerHTML = saring().map(a => {
      const wa = String(a.wa || '').replace(/\D/g, '').replace(/^0/, '62');
      return `<div class="list-item" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 0;border-top:1px solid var(--border)"><div style="min-width:0;overflow-wrap:anywhere"><strong>${clean(a.usaha || a.username || a.email)}</strong> <span class="chip">${clean(a.tipe)}</span>${a.blokir ? ' <span class="chip chip-danger">Diblokir</span>' : ''}<br><span class="list-meta">${clean(a.email)} · WA ${wa ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener">+${wa}</a>` : '-'}<br>Ruang: ${clean(a.ruang || '-')} · Daftar ${tgl(a.dibuat)} · Terakhir masuk ${tgl(a.masuk)}</span></div>${a.tipe === 'Superadmin' ? '' : `<div class="td-actions" style="flex-wrap:wrap"><button type="button" class="btn-edit-sm" data-a="password" data-id="${clean(a.id)}">Ganti password</button><button type="button" class="btn-edit-sm" data-a="${a.blokir ? 'buka' : 'blokir'}" data-id="${clean(a.id)}">${a.blokir ? 'Buka blokir' : 'Blokir'}</button><button type="button" class="btn-danger-ghost" data-a="hapus" data-id="${clean(a.id)}">Hapus akun</button></div>`}</div>`;
    }).join('') || '<div class="empty-state">Tidak ada akun yang cocok.</div>';
  }
  async function muat() {
    list.innerHTML = '<div class="empty-state">Memuat...</div>';
    const { data, error } = await db.rpc('admin_akun');
    if (error) return list.innerHTML = `<div class="empty-state">Gagal memuat: ${clean(error.message)}</div>`;
    akun = data || []; gambar();
  }
  async function aksi(id, jenis, label) {
    let password = null;
    if (jenis === 'hapus' && await tanyaTeks(`Akun ${label} akan dihapus permanen. Data ruang pasangan tetap tersimpan. Ketik HAPUS untuk lanjut.`) !== 'HAPUS') return;
    if (jenis === 'password' && !(password = await tanyaTeks(`Password baru untuk ${label} (minimal 8 karakter):`))) return;
    if ((jenis === 'blokir' || jenis === 'buka') && !await tanya(`${jenis === 'blokir' ? 'Blokir' : 'Buka blokir'} ${label}?`)) return;
    const { error } = await db.rpc('admin_aksi', { p_user: id, p_aksi: jenis, p_password: password });
    if (error) return alert('Gagal: ' + error.message);
    showToast('Berhasil.');
    await muat();
    if (jenis === 'hapus') setTimeout(() => location.reload(), 800);
  }
  list.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (b) aksi(b.dataset.id, b.dataset.a, akun.find(a => a.id === b.dataset.id)?.email);
  };
  cari.oninput = tipe.onchange = gambar;
  panel.querySelector('[data-unduh]').onclick = () => {
    const sel = (v) => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const csv = [['Tipe', 'Email', 'Username', 'WhatsApp', 'Nama usaha', 'Ruang', 'Daftar'], ...saring().map(a => [a.tipe, a.email, a.username, a.wa, a.usaha, a.ruang, tgl(a.dibuat)])].map(r => r.map(sel).join(';')).join('\r\n');
    const l = document.createElement('a');
    l.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    l.download = 'daftar-akun.csv'; l.click();
  };

  const pindah = window.switchAdminTab;
  window.switchAdminTab = (tab, btn) => {
    pindah(tab, btn);
    document.querySelectorAll('.subtab-btn[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    panel.classList.toggle('hidden', tab !== 'akun');
    if (tab === 'akun') muat();
  };
  tombol.onclick = () => switchAdminTab('akun', tombol);

  // Tombol hapus pada daftar Mitra Vendor
  const vendor = document.getElementById('tab-vendors');
  const pasang = () => vendor.querySelectorAll('[onclick^="toggleVendorActive"]').forEach(b => {
    if (b.parentElement.querySelector('[data-hapus-vendor]')) return;
    const id = b.getAttribute('onclick').split("'")[1];
    const h = Object.assign(document.createElement('button'), { type: 'button', className: 'btn-danger-ghost', textContent: 'Hapus akun' });
    h.dataset.hapusVendor = id;
    h.onclick = () => aksi(id, 'hapus', 'vendor ini');
    b.after(h);
  });
  new MutationObserver(pasang).observe(vendor, { childList: true, subtree: true });
  pasang();

  // Pengaturan tambahan
  const kartu = document.createElement('div');
  kartu.className = 'card'; kartu.style.marginTop = '16px';
  kartu.innerHTML = '<div class="card-title">Bantuan &amp; Pendaftaran</div><div class="form-group" style="margin-top:10px"><label class="form-label">Nomor WA admin untuk tombol Bantuan</label><input class="form-input" type="tel" placeholder="08..."></div><label style="display:block;margin-bottom:12px"><input type="checkbox"> Buka pendaftaran akun baru</label><button type="button" class="btn btn-primary btn-sm">Simpan</button>';
  setForm.appendChild(kartu);
  const [wa, buka] = kartu.querySelectorAll('input'), simpan = kartu.querySelector('button');
  simpan.disabled = true;
  db.from('app_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
    if (!data || !('allow_signup' in data)) return;
    wa.value = data.admin_wa || ''; buka.checked = data.allow_signup; simpan.disabled = false;
  });
  simpan.onclick = async () => {
    const { error } = await db.from('app_settings').update({ admin_wa: wa.value.trim() || null, allow_signup: buka.checked }).eq('id', 1);
    error ? alert('Gagal: ' + error.message) : showToast('Pengaturan disimpan.');
  };
})();

// Superadmin: kontak, login, dan aktivitas pada Daftar Pasangan; kolom pertama tabel tetap diam
(() => {
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
.admin-table th:first-child,.admin-table td:first-child,.tbl-klien th:first-child,.tbl-klien td:first-child{position:sticky;left:0;z-index:2;max-width:170px;white-space:normal;box-shadow:2px 0 4px rgba(0,0,0,.1)}
.admin-table td:first-child,.tbl-klien td:first-child{background:#fff}
.admin-table th:first-child{background:#f1ede3;z-index:3}
.tbl-klien th:first-child{background:var(--emerald);z-index:3}
` }));
  const list = document.getElementById('workspaceList');
  if (!list || typeof adminState === 'undefined') return;
  const db = supabaseClient;
  let akun = {}, aktif = {};
  const waktu = (t) => t ? new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

  function kontak(anggota) {
    const box = document.createElement('div');
    anggota.forEach(m => {
      const wa = String(akun[m.user_id]?.wa || '').replace(/\D/g, '').replace(/^0/, '62');
      const item = document.createElement(wa ? 'a' : 'span');
      item.textContent = `${m.display_name || m.role}: ${wa ? '+' + wa : 'WA belum diisi'}`;
      item.style.display = 'block';
      if (wa) { item.href = 'https://wa.me/' + wa; item.target = '_blank'; item.rel = 'noopener'; }
      box.appendChild(item);
    });
    if (!anggota.length) box.textContent = 'Belum ada anggota';
    return box;
  }

  const asli = window.renderWorkspaces;
  window.renderWorkspaces = (...a) => {
    asli(...a);
    const table = list.querySelector('table');
    if (table && !table.dataset.lengkap) {
      table.dataset.lengkap = '1';
      const head = table.tHead.rows[0];
      ['Kontak WA', 'Terakhir login', 'Aktivitas terakhir'].forEach(t => head.insertBefore(Object.assign(document.createElement('th'), { textContent: t }), head.lastElementChild));
    }
    list.querySelectorAll('[onclick^="openDetail("]').forEach(b => {
      const wadah = b.closest('tr, .list-item') || b.parentElement.parentElement;
      if (wadah.dataset.lengkap) return;
      wadah.dataset.lengkap = '1';
      const wsId = b.getAttribute('onclick').split("'")[1];
      const anggota = adminState.members.filter(m => m.workspace_id === wsId);
      const login = anggota.map(m => akun[m.user_id]?.masuk).filter(Boolean).sort((x, y) => new Date(y) - new Date(x))[0];
      const log = aktif[wsId];
      const teksLog = log ? `${waktu(log.created_at)} · ${log.actor_name}: ${log.action_text}` : '-';
      if (wadah.tagName === 'TR') {
        [kontak(anggota), waktu(login), teksLog].forEach(isi => {
          const td = document.createElement('td');
          td.append(isi);
          if (isi === teksLog) td.style.cssText = 'min-width:220px;white-space:normal';
          wadah.insertBefore(td, wadah.lastElementChild);
        });
      } else {
        const baris = kontak(anggota);
        baris.style.cssText = 'font-size:12px;margin-top:6px;overflow-wrap:anywhere';
        baris.append(Object.assign(document.createElement('div'), { textContent: 'Terakhir login: ' + waktu(login) }), Object.assign(document.createElement('div'), { textContent: 'Aktivitas terakhir: ' + teksLog }));
        wadah.firstElementChild.appendChild(baris);
      }
    });
  };
  Promise.all([db.rpc('admin_akun'), db.from('activity_logs').select('workspace_id, actor_name, action_text, created_at').order('created_at', { ascending: false }).limit(1000)]).then(([u, l]) => {
    akun = Object.fromEntries((u.data || []).map(x => [x.id, x]));
    (l.data || []).forEach(x => aktif[x.workspace_id] ||= x);
    // gambar ulang agar data tambahan ikut terisi
    renderWorkspaces();
  });
})();

// Statistik kunjungan dan klik (superadmin tidak dihitung)
(() => {
  const db = supabaseClient;
  const isAdminPage = !!document.getElementById('tab-settings') && !document.getElementById('profile-akun');
  const baca = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const tulis = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let id = baca('st-id');
  if (!id) { id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); tulis('st-id', id); }
  const halaman = isAdminPage ? 'Admin' : document.getElementById('clientList') ? 'Panel WO' : 'Aplikasi pasangan';
  const catat = async (jenis, label) => {
    if (!isAdminPage && baca('st-admin')) return;
    const { data } = await db.rpc('catat_statistik', { p_jenis: jenis, p_halaman: halaman, p_label: label, p_pengunjung: id });
    if (data === true) tulis('st-admin', '1');
  };
  // tunggu sesi login terbaca dulu supaya superadmin dikenali
  db.auth.getSession().then(() => catat(isAdminPage ? 'cek' : 'lihat', null));
  if (!isAdminPage) {
    addEventListener('click', (e) => {
      const b = e.target.closest?.('.btn, .nav-item, .subtab-btn');
      const label = b?.textContent.replace(/[^\p{L} &+\/-]/gu, '').trim();
      if (label) catat('klik', label);
    }, true);
    return;
  }

  const ringkas = document.querySelector('.stats-grid');
  if (!ringkas) return;
  const clean = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
.st-kotak{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px;margin:12px 0}
.st-kotak div{border:1px solid var(--border);border-radius:14px;padding:12px;background:#fdfcfa}
.st-kotak b{display:block;font-size:22px;color:var(--emerald)}.st-kotak span{font-size:12px;color:var(--ink-muted)}
.st-grafik{display:flex;align-items:flex-end;gap:2px;height:120px;border-bottom:1px solid var(--border)}
.st-grafik i{flex:1;background:var(--gold);border-radius:4px 4px 0 0;min-height:2px}
.st-baris{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--border);font-size:13px}
.st-dua{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;margin-top:16px}
` }));
  const card = document.createElement('div');
  card.className = 'card'; card.style.marginBottom = '16px';
  card.innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div class="card-title">Performa Website</div><select class="form-select" style="width:auto" aria-label="Periode"><option value="7">7 hari</option><option value="30" selected>30 hari</option><option value="90">90 hari</option></select></div><div></div>';
  ringkas.before(card);
  const pilih = card.querySelector('select'), isi = card.lastElementChild;
  const daftar = (judul, rows) => `<div><strong>${judul}</strong>${rows.map(r => `<div class="st-baris"><span>${clean(r.nama)}</span><b>${Number(r.jumlah)}</b></div>`).join('') || '<div class="st-baris">Belum ada data.</div>'}</div>`;
  async function muat() {
    isi.innerHTML = '<div class="empty-state">Memuat...</div>';
    const { data: d, error } = await db.rpc('ringkasan_statistik', { p_hari: Number(pilih.value) });
    if (error || !d) { isi.innerHTML = `<div class="empty-state">Belum bisa dimuat. Jalankan statistik.sql. ${clean(error?.message)}</div>`; return; }
    const max = Math.max(1, ...d.harian.map(h => h.lihat));
    const tgl = (t) => new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    isi.innerHTML = `<div class="st-kotak">${[['Tayangan halaman', d.lihat], ['Pengunjung unik', d.pengunjung], ['Klik tombol', d.klik], ['Akun baru', d.akun], ['Ruang baru', d.ruang]].map(([n, v]) => `<div><b>${Number(v).toLocaleString('id-ID')}</b><span>${n}</span></div>`).join('')}</div>
      <span class="list-meta">Tayangan per hari (tertinggi ${max}). Ketuk batang untuk rincian.</span>
      <div class="st-grafik">${d.harian.map(h => `<i style="height:${h.lihat / max * 100}%" title="${tgl(h.tgl)}: ${h.lihat} tayangan, ${h.akun} akun baru"></i>`).join('')}</div>
      <div class="list-meta" style="display:flex;justify-content:space-between"><span>${tgl(d.harian[0].tgl)}</span><span class="st-info"></span><span>${tgl(d.harian.at(-1).tgl)}</span></div>
      <div class="st-dua">${daftar('Halaman dibuka', d.halaman)}${daftar('Tombol paling sering diklik', d.tombol)}</div>`;
  }
  isi.onclick = (e) => { if (e.target.matches('.st-grafik i')) isi.querySelector('.st-info').textContent = e.target.title; };
  pilih.onchange = muat;
  db.auth.getSession().then(muat);
})();

// Foto pasangan sebagai tema (aplikasi pasangan dan panel WO)
(() => {
  const db = supabaseClient;
  const sah = (f) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f || '');

  // Panel WO: foto bulat di daftar klien
  const list = document.getElementById('clientList');
  if (list && typeof woState !== 'undefined') {
    let foto = null;
    const pasang = () => list.querySelectorAll('[onclick^="openDetail"]').forEach(b => {
      const wadah = b.closest('tr, .list-item');
      const c = foto?.[b.getAttribute('onclick').split("'")[1]];
      if (!wadah || !c || wadah.querySelector('.foto-bulat')) return;
      const img = Object.assign(document.createElement('img'), { className: 'foto-bulat', src: c.foto, alt: '' });
      img.style.cssText = `width:44px;height:44px;border-radius:50%;object-fit:cover;object-position:${c.posisi};display:block;margin-bottom:6px;border:2px solid var(--gold)`;
      (wadah.tagName === 'TR' ? wadah.cells[0] : wadah.firstElementChild).prepend(img);
    });
    const asli = window.renderClients;
    window.renderClients = () => {
      asli(); pasang();
      if (foto || !woState.user) return;
      foto = {};
      db.from('workspace_covers').select('workspace_id, foto, posisi').then(({ data }) => {
        (data || []).filter(c => sah(c.foto)).forEach(c => foto[c.workspace_id] = c);
        pasang();
      });
    };
    return;
  }

  const profil = document.getElementById('profile-akun');
  if (!profil) return;
  let data = null;
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<div class="card-title">Foto Pasangan</div><p class="list-meta" style="margin-bottom:10px">Menjadi latar kartu utama di Beranda. Foto dikecilkan otomatis.</p><div data-pratinjau style="height:160px;border-radius:14px;background:#eee8da center/cover;display:flex;align-items:center;justify-content:center;font-size:13px">Belum ada foto</div><div data-atur><div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><button type="button" class="btn btn-primary btn-sm" data-pilih>Pilih foto</button><button type="button" class="btn-danger-ghost" data-hapus>Hapus foto</button><select class="form-select" style="width:auto" aria-label="Posisi foto"><option value="top">Posisi atas</option><option value="center">Posisi tengah</option><option value="bottom">Posisi bawah</option></select></div><label style="display:block;font-size:13px"><input type="checkbox"> Tampilkan juga di link lihat saja</label></div><input type="file" accept="image/*" class="hidden">';
  profil.prepend(card);
  const pratinjau = card.querySelector('[data-pratinjau]'), pilih = card.querySelector('[data-pilih]'), hapus = card.querySelector('[data-hapus]');
  const posisi = card.querySelector('select'), bagikan = card.querySelector('[type=checkbox]'), file = card.querySelector('[type=file]');

  function terapkan() {
    const ada = data && sah(data.foto);
    pratinjau.style.backgroundImage = ada ? `url("${data.foto}")` : '';
    pratinjau.style.backgroundPosition = data?.posisi || 'center';
    pratinjau.textContent = ada ? '' : 'Belum ada foto';
    posisi.value = data?.posisi || 'center';
    bagikan.checked = !!data?.tampil_di_link;
    posisi.disabled = bagikan.disabled = !ada;
    hapus.classList.toggle('hidden', !ada);
    card.querySelector('[data-atur]').classList.toggle('hidden', state.member?.role === 'VENDOR');
    const hero = document.querySelector('#page-dashboard .hero-card');
    hero.style.backgroundImage = ada ? `linear-gradient(rgba(16,40,34,.45),rgba(16,40,34,.82)),url("${data.foto}")` : '';
    hero.style.backgroundSize = 'cover';
    hero.style.backgroundPosition = data?.posisi || 'center';
  }
  async function simpan(ubah) {
    const baru = { ...data, ...ubah, workspace_id: state.workspace.id };
    const { error } = await db.from('workspace_covers').upsert(baru);
    if (error) { alert('Gagal menyimpan foto: ' + error.message); return terapkan(); }
    data = baru; terapkan();
  }
  async function kecilkan(f) {
    const img = await createImageBitmap(f, { imageOrientation: 'from-image' });
    const kanvas = document.createElement('canvas');
    for (let sisi = 1200; sisi >= 500; sisi -= 140) {
      const s = Math.min(1, sisi / Math.max(img.width, img.height));
      kanvas.width = Math.round(img.width * s); kanvas.height = Math.round(img.height * s);
      const ctx = kanvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, kanvas.width, kanvas.height);
      ctx.drawImage(img, 0, 0, kanvas.width, kanvas.height);
      const hasil = kanvas.toDataURL('image/jpeg', 0.75);
      if (hasil.length < 300000) return hasil;
    }
    throw new Error('foto terlalu besar');
  }
  pilih.onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0];
    if (!f) return;
    pilih.disabled = true; pilih.textContent = 'Memproses...';
    try { await simpan({ foto: await kecilkan(f), posisi: posisi.value, tampil_di_link: bagikan.checked }); }
    catch { alert('Foto tidak bisa dibaca. Coba file JPG atau PNG.'); }
    finally { pilih.disabled = false; pilih.textContent = 'Pilih foto'; file.value = ''; }
  };
  posisi.onchange = () => simpan({ posisi: posisi.value });
  bagikan.onchange = () => simpan({ tampil_di_link: bagikan.checked });
  hapus.onclick = async () => {
    if (!await tanya('Hapus foto pasangan?')) return;
    const { error } = await db.from('workspace_covers').delete().eq('workspace_id', state.workspace.id);
    if (error) return alert('Gagal: ' + error.message);
    data = null; terapkan();
  };
  const refresh = window.refreshAllData;
  window.refreshAllData = async () => {
    await refresh();
    const res = await db.from('workspace_covers').select('*').eq('workspace_id', state.workspace.id).maybeSingle();
    data = res.data; terapkan();
  };
})();