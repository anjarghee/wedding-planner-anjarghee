// Peringatan RAB, jatuh tempo, impor tamu, link lihat saja
(() => {
  const $ = id => document.getElementById(id);
  const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
  const day = () => new Date().toLocaleDateString('en-CA');
  let dues = [], duesError = false, shareToken = null;

  // PERINGATAN RAB
  const warn = () => make('div', 'card hidden');
  const warnHome = warn(), warnFin = warn();
  [warnHome, warnFin].forEach(w => { w.style.cssText = 'border-color:var(--danger);background:#fdf2f2;color:var(--danger);grid-column:1/-1;font-size:13px'; w.setAttribute('role', 'alert'); });
  document.querySelector('#page-dashboard .stats-grid').after(warnHome);
  $('finance-rab').prepend(warnFin);

  // JATUH TEMPO
  const due = make('div', 'card');
  warnHome.after(due);
  function renderDues() {
    if (duesError) { due.innerHTML = '<div class="card-title">Jatuh tempo pembayaran</div><div class="empty-state">Belum bisa dimuat. Pastikan supabase.sql sudah dijalankan.</div>'; return; }
    due.innerHTML = '<div class="card-header"><div class="card-title">Jatuh tempo pembayaran</div><button type="button" class="btn btn-primary btn-sm" data-act="add">+ Jadwal</button></div>' + (dues.map(d => {
      const left = Math.round((new Date(d.due_date) - new Date(day())) / 86400000);
      const label = left < 0 ? `Lewat ${-left} hari` : left === 0 ? 'Hari ini' : `${left} hari lagi`;
      return `<div class="log-item"><div><strong>${esc(d.title)}</strong><br>${esc(d.kind)} · ${formatRp(d.amount)} · ${esc(d.due_date.split('-').reverse().join('/'))}<br><span class="chip ${left < 0 ? 'chip-danger' : left <= 7 ? 'chip-warn' : ''}">${label}</span></div><div class="td-actions"><button type="button" class="btn-edit-sm" data-act="pay" data-id="${esc(d.id)}">Lunasi</button><button type="button" class="btn-danger-ghost" data-act="del" data-id="${esc(d.id)}">Hapus</button></div></div>`;
    }).join('') || '<div class="empty-state">Belum ada jadwal. Tambahkan DP atau pelunasan vendor.</div>');
  }
  async function loadDues() {
    const { data, error } = await supabaseClient.from('payment_dues').select('*').eq('workspace_id', state.workspace.id).eq('paid', false).order('due_date');
    duesError = !!error; dues = data || []; renderDues();
  }
  due.onclick = async e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'add') return openDue();
    const d = dues.find(x => x.id === b.dataset.id);
    if (!d || !confirm(b.dataset.act === 'pay' ? `Tandai "${d.title}" sudah dibayar dan catat di Transaksi?` : `Hapus jadwal "${d.title}"?`)) return;
    b.disabled = true;
    const table = () => supabaseClient.from('payment_dues');
    if (b.dataset.act === 'del') await table().delete().eq('id', d.id);
    else {
      const { data, error } = await table().update({ paid: true }).eq('id', d.id).eq('paid', false).select();
      if (error) alert('Gagal: ' + error.message);
      else if (data.length) {
        const res = await supabaseClient.from('transactions').insert({ workspace_id: state.workspace.id, title: d.title, amount: d.amount, payment_type: d.kind, funding_source: 'Tabungan Bersama', paid_at: day(), notes: 'Dari jadwal jatuh tempo', created_by: state.user.id });
        if (res.error) { await table().update({ paid: false }).eq('id', d.id); alert('Gagal: ' + res.error.message); }
      }
    }
    await refreshAllData();
  };

  const dlg = make('div', 'modal-backdrop hidden', `<form class="modal-card">
    <div class="modal-head"><div class="card-title">Jadwal pembayaran</div><button type="button" class="modal-close" aria-label="Tutup">×</button></div>
    <div class="form-group"><label class="form-label">Vendor / keperluan</label><input class="form-input" name="title" required list="vendorNames"><datalist id="vendorNames"></datalist></div>
    <div class="form-group"><label class="form-label">Jenis</label><select class="form-select" name="kind"><option>DP</option><option>Cicilan</option><option value="Lunas">Pelunasan</option></select></div>
    <div class="form-group"><label class="form-label">Nominal (Rp)</label><input class="form-input" type="number" name="amount" min="1" required></div>
    <div class="form-group"><label class="form-label">Jatuh tempo</label><input class="form-input" type="date" name="due_date" required></div>
    <button class="btn btn-primary">Simpan jadwal</button></form>`);
  document.body.appendChild(dlg);
  const form = dlg.querySelector('form');
  const openDue = () => { form.reset(); $('vendorNames').innerHTML = state.vendors.map(v => `<option value="${esc(v.name)}">`).join(''); dlg.classList.remove('hidden'); };
  dlg.querySelector('.modal-close').onclick = () => dlg.classList.add('hidden');
  form.onsubmit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    const { error } = await supabaseClient.from('payment_dues').insert({ ...v, amount: Number(v.amount), workspace_id: state.workspace.id });
    if (error) return alert('Gagal menyimpan: ' + error.message);
    dlg.classList.add('hidden');
    await loadDues();
  };

  // IMPOR TAMU
  const loadExcel = () => window.ExcelJS ? Promise.resolve() : new Promise((ok, fail) => {
    const s = make('script', '');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
    s.onload = ok; s.onerror = () => { s.remove(); fail(); };
    document.head.appendChild(s);
  });
  const imp = make('div', 'td-actions', '<button type="button" class="btn btn-outline btn-sm">Unduh template</button><button type="button" class="btn btn-gold btn-sm">Impor Excel</button><input type="file" accept=".xlsx" class="hidden">');
  imp.style.cssText = 'margin-bottom:12px;flex-wrap:wrap';
  $('more-tamu').querySelector('.card-header').after(imp);
  const [tpl, pick] = imp.querySelectorAll('button'), file = imp.querySelector('input');
  tpl.onclick = async () => {
    try {
      await loadExcel();
      const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Tamu');
      ws.columns = ['Nama', 'Pihak (Berdua/CPP/CPW/VIP)', 'Undangan (Website/Cetak)', 'Jumlah Orang', 'Catatan'].map(header => ({ header, width: 30 }));
      ws.getRow(1).font = { bold: true };
      const a = make('a', '');
      a.href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));
      a.download = 'template-tamu.xlsx'; a.click();
    } catch { alert('Gagal membuat template. Cek koneksi internet.'); }
  };
  pick.onclick = () => file.click();
  file.onchange = async () => {
    if (!file.files[0]) return;
    pick.disabled = true;
    try {
      await loadExcel();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await file.files[0].arrayBuffer());
      const ws = wb.worksheets[0];
      if (!/^nama/i.test(ws.getCell('A1').text.trim())) return alert('Kolom A1 harus "Nama". Pakai template.');
      const key = (n, s) => `${n}|${s}`.toLowerCase();
      const seen = new Set(state.guests.map(g => key(g.name, g.side)));
      const rows = []; let skipped = 0;
      const choose = (text, list) => list.find(x => x.toLowerCase() === text.trim().toLowerCase()) || list[0];
      ws.eachRow((r, n) => {
        if (n === 1) return;
        const cell = i => String(r.getCell(i).text ?? '').trim();
        const name = cell(1), side = choose(cell(2), ['Berdua', 'CPP', 'CPW', 'VIP']);
        if (!name) return;
        if (seen.has(key(name, side))) return skipped++;
        seen.add(key(name, side));
        rows.push({ workspace_id: state.workspace.id, name, side, invitation_type: choose(cell(3), ['Website', 'Cetak']), pax_estimate: Math.max(1, parseInt(cell(4), 10) || 2), notes: cell(5) });
      });
      if (!rows.length) return alert(`Tidak ada tamu baru (${skipped} sudah ada).`);
      if (!confirm(`Impor ${rows.length} tamu? ${skipped} data ganda dilewati. Jumlah orang kosong diisi 2.`)) return;
      const { error } = await supabaseClient.from('guests').insert(rows);
      if (error) throw error;
      logActivity(`Mengimpor ${rows.length} tamu dari Excel`);
      await refreshAllData();
      alert(`${rows.length} tamu berhasil diimpor.`);
    } catch (err) { alert('Impor gagal: ' + (err?.message || 'file tidak terbaca')); }
    finally { pick.disabled = false; file.value = ''; }
  };

  // LINK LIHAT SAJA
  const share = make('div', 'card', '<div class="card-title">Link lihat saja untuk keluarga / WO</div><p class="list-meta" style="margin-bottom:12px">Tanpa nominal dan tanpa akses ubah. Berisi acara, vendor beserta nomor WA, tugas, seragam, dan total porsi.</p><div class="td-actions" style="flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm">Salin link</button><button type="button" class="btn-danger-ghost">Matikan link</button></div>');
  $('more-profil').prepend(share);
  const [copy, off] = share.querySelectorAll('button');
  const table = () => supabaseClient.from('workspace_shares');
  copy.onclick = async () => {
    const id = state.workspace.id;
    let { data, error } = await table().select('token').eq('workspace_id', id).maybeSingle();
    if (!error && !data) ({ data, error } = await table().insert({ workspace_id: id }).select('token').single());
    if (error) return alert('Gagal membuat link: ' + error.message);
    const url = new URL('lihat.html', location.href); url.hash = data.token;
    navigator.clipboard.writeText(url.href).then(() => alert('Link lihat saja disalin.')).catch(() => prompt('Salin link ini:', url.href));
  };
  off.onclick = async () => {
    if (!confirm('Matikan link? Orang yang sudah menerimanya tidak bisa membukanya lagi.')) return;
    const { error } = await table().delete().eq('workspace_id', state.workspace.id);
    alert(error ? 'Gagal: ' + error.message : 'Link sudah dimatikan.');
  };

  const summary = window.updateSummaryCards;
  window.updateSummaryCards = () => {
    summary();
    const total = state.rab.reduce((s, r) => s + Number(r.estimated_budget || 0), 0);
    const over = total - Number(state.workspace.target_budget || 0);
    [warnHome, warnFin].forEach(w => {
      w.classList.toggle('hidden', over <= 0);
      w.innerHTML = `<strong>RAB melebihi target ${formatRp(over)}.</strong> Kurangi estimasi pos atau naikkan target di Profil.`;
    });
  };
  const refresh = window.refreshAllData;
  window.refreshAllData = async () => { await refresh(); await loadDues(); };
})();
