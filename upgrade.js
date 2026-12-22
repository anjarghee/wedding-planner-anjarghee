// Fitur tambahan. Dimuat setelah skrip utama di index.html.
(() => {
  const $ = id => document.getElementById(id);
  const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

  // Gaya disatukan di sini agar selalu ikut termuat
  document.head.appendChild(make('style', '', `
.tools{display:flex;gap:10px;margin-bottom:12px;align-items:stretch}
.tools .form-input{flex:1;min-width:0;border-radius:999px;padding:10px 18px}
.xls{flex:none;display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:0 18px;background:#1f7246;color:#fff;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer;box-shadow:0 6px 14px rgba(31,114,70,.25)}
.xls:hover{background:#185c38}.xls:disabled{opacity:.6}
.nx-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:8px}
.nx-all{border:0;background:none;color:var(--emerald);font-family:inherit;font-size:12px;font-weight:700;cursor:pointer}
.todo{display:flex;align-items:center;gap:14px;padding:12px 14px;margin-top:8px;border:1px solid var(--border);border-left:4px solid var(--gold);border-radius:14px;background:#fdfcfa}
.todo.late{border-left-color:var(--danger);background:#fdf6f5}
.todo b{display:block;font-size:14px;font-weight:600;line-height:1.4;margin-bottom:6px}
.todo .chip{margin:0 6px 4px 0}
.tick{flex:none;width:32px;height:32px;border-radius:50%;border:2px solid var(--gold);background:#fff;color:var(--gold-soft);font-weight:700;cursor:pointer}
.tick:hover{background:var(--success);border-color:var(--success);color:#fff}
@media(max-width:520px){.xls span{display:none}.xls{padding:0 14px}}
`));

  // Notifikasi halus pengganti alert()
  const toast = document.body.appendChild(make('div', ''));
  toast.id = 'toast'; toast.setAttribute('role', 'status');
  let timer;
  window.alert = msg => {
    toast.textContent = msg; toast.className = 'show';
    clearTimeout(timer); timer = setTimeout(() => toast.className = '', 3500);
  };

  // Tombol Esc menutup jendela
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeHelpModal(); } });

  // Pustaka Excel baru diunduh saat pertama kali dipakai
  const loadExcel = () => window.ExcelJS ? Promise.resolve() : new Promise((ok, fail) => {
    const sc = make('script', '');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
    sc.onload = ok; sc.onerror = () => { sc.remove(); fail(); };
    document.head.appendChild(sc);
  });

  // Pencarian + unduh CSV di setiap tabel
  ['rabList','txList','checklistList','kuaList','seserahanList','vendorList','guestList','dresscodeList','rundownList'].forEach(id => {
    const box = $(id);
    const bar = make('div', 'tools', '<input class="form-input" type="search" placeholder="Cari nama, status, atau catatan" aria-label="Cari"><button type="button" class="xls" aria-label="Unduh Excel">⬇ <span>Unduh Excel</span></button>');
    box.before(bar);
    const input = bar.querySelector('input');

    const apply = () => {
      const heads = [...box.querySelectorAll('thead th')].map(th => th.textContent.trim());
      const q = input.value.toLowerCase();
      let phase = null, shown = 0;
      const closePhase = () => phase && phase.classList.toggle('hidden', !shown);
      box.querySelectorAll('tbody tr').forEach(tr => {
        if (tr.classList.contains('phase-row')) { closePhase(); phase = tr; shown = 0; return; }
        [...tr.cells].forEach((td, i) => td.dataset.label = heads[i] || '');
        const hit = tr.textContent.toLowerCase().includes(q);
        tr.classList.toggle('hidden', !hit);
        if (hit) shown++;
      });
      closePhase();
    };
    input.oninput = apply;
    new MutationObserver(apply).observe(box, { childList: true });

    const btn = bar.querySelector('button');
    btn.onclick = async () => {
      const rows = [...box.querySelectorAll('tbody tr:not(.phase-row):not(.hidden)')];
      if (!rows.length) return alert('Belum ada data untuk diunduh.');
      btn.disabled = true;
      try {
        await loadExcel();
        const title = box.closest('.card').querySelector('.card-title').textContent.trim();
        const heads = [...box.querySelectorAll('thead th')].slice(0, -1).map(th => th.textContent.replace('(Klik)', '').trim());
        const data = rows.map(r => [...r.cells].slice(0, -1).map(c => {
          const t = c.textContent.trim().replace(/\s+/g, ' ').replace(/^[○✓⏳★]\s*/, '');
          return /^-?Rp-?[\d.]+$/.test(t) ? Number(t.replace(/[^\d-]/g, '').replace(/^--/, '-')) : t;
        }));
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('Data', { views: [{ state: 'frozen', ySplit: 4 }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToHeight: 0 } });
        const fill = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
        const line = { style: 'thin', color: { argb: 'FFE4DCCB' } };
        [title, `${state.workspace.couple_name} · dicetak ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`].forEach((text, i) => {
          ws.mergeCells(i + 1, 1, i + 1, heads.length);
          const c = ws.getCell(i + 1, 1);
          c.value = text;
          c.font = i ? { italic: true, color: { argb: 'FF667069' } } : { bold: true, size: 16, color: { argb: 'FF173A32' } };
        });
        ws.getRow(4).values = heads;
        ws.getRow(4).eachCell(c => { c.fill = fill('FF173A32'); c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; });
        data.forEach((values, n) => {
          const row = ws.addRow(values);
          row.eachCell({ includeEmpty: true }, c => {
            c.border = { top: line, bottom: line, left: line, right: line };
            c.alignment = { vertical: 'top', wrapText: true };
            if (typeof c.value === 'number') c.numFmt = '"Rp"#,##0';
            if (n % 2) c.fill = fill('FFF8F5EF');
          });
        });
        heads.forEach((h, i) => ws.getColumn(i + 1).width = Math.min(45, Math.max(14, h.length + 4, ...data.map(d => String(d[i]).length + 4))));
        ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: heads.length } };
        const a = make('a', '');
        a.href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));
        a.download = title.replace(/[^\w ]+/g, '').replace(/\s+/g, '-') + '.xlsx';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } catch (err) { alert('Gagal membuat file Excel. Cek koneksi internet lalu coba lagi.'); }
      finally { btn.disabled = false; }
    };
  });

  // Beranda: langkah berikutnya + pemakaian anggaran
  const next = make('div', 'card'), budget = make('div', 'card');
  document.querySelector('#page-dashboard .stats-grid').after(next, budget);

  const today = () => new Date().toLocaleDateString('en-CA');
  function renderExtra() {
    const todo = state.checklists
      .filter(c => c.status !== 'Selesai')
      .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999') || phaseSortKey(b.phase) - phaseSortKey(a.phase))
      .slice(0, 4);
    next.innerHTML = '<div class="nx-head"><div class="card-title">Langkah berikutnya</div><button type="button" class="nx-all">Lihat semua</button></div>' + (todo.map(c => {
      const late = c.due_date && c.due_date < today();
      const when = c.due_date ? new Date(c.due_date + 'T00:00:00').toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' }) : c.phase;
      return `<div class="todo ${late ? 'late' : ''}"><button type="button" class="tick" data-id="${esc(c.id)}" aria-label="Tandai selesai" title="Tandai selesai">✓</button><div><b>${esc(c.title)}</b>${late ? '<span class="chip chip-danger">Terlambat</span>' : ''}<span class="chip">${esc(when)}</span><span class="chip chip-gold">${esc(c.pic)}</span></div></div>`;
    }).join('') || '<div class="empty-state">Semua tugas selesai.</div>');

    const spent = {};
    state.tx.forEach(t => spent[t.category_id] = (spent[t.category_id] || 0) + Number(t.amount || 0));
    budget.innerHTML = '<div class="card-title">Pemakaian anggaran per pos</div>' + (state.rab.map(r => {
      const used = spent[r.id] || 0, plan = Number(r.estimated_budget || 0);
      const pct = plan ? Math.round(used / plan * 100) : (used ? 100 : 0);
      return `<div class="bar"><p><span>${esc(r.name)}</span><strong style="color:${used > plan ? 'var(--danger)' : 'inherit'}">${used > plan ? 'Lebih ' + formatRp(used - plan) : pct + '%'}</strong></p><div class="progress-track" style="margin-top:4px"><div class="progress-fill" style="width:${Math.min(pct, 100)}%"></div></div></div>`;
    }).join('') || '<div class="empty-state">Tambahkan pos di menu Keuangan.</div>');
  }
  next.onclick = e => {
    if (e.target.closest('.nx-all')) return document.querySelectorAll('.nav-item')[2].click();
    const b = e.target.closest('.tick');
    if (!b) return;
    const c = state.checklists.find(x => String(x.id) === b.dataset.id);
    if (c) updateStatusFast('checklists', c.id, 'Selesai', `Menyelesaikan ${c.title}`);
  };
  const original = window.updateSummaryCards;
  window.updateSummaryCards = () => { original(); renderExtra(); };
})();
