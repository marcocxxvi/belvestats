/* BELVESTATS — Classifiche */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  const R = { mode: 'all', season: '', month: '', from: '', to: '', key: 'goals', dir: 'desc', min: false };

  const COLS = [
    { k: 'name', label: 'Giocatore' },
    { k: 'goals', label: 'Gol', n: true },
    { k: 'apps', label: 'Pres.', n: true, title: 'Presenze' },
    { k: 'w', label: 'V', n: true, title: 'Vittorie' },
    { k: 'd', label: 'P', n: true, title: 'Pareggi' },
    { k: 'l', label: 'S', n: true, title: 'Sconfitte' },
    { k: 'avg', label: 'Media', n: true, title: 'Media gol a partita' },
    { k: 'winRate', label: 'Win %', n: true, title: 'Vittorie / presenze × 100' }
  ];

  function currentFilter() {
    if (R.mode === 'season') return { type: 'season', seasonId: R.season };
    if (R.mode === 'month') return { type: 'month', month: R.month };
    if (R.mode === 'range') return { type: 'range', from: R.from, to: R.to };
    return { type: 'all' };
  }

  function rows() {
    const db = Store.db;
    const ms = S.filter(db.matches, currentFilter());
    const table = S.playerTable(db, ms);
    let list = db.players.map(p => Object.assign({ p, name: D.full(p) }, table.get(p.id))).filter(r => r.apps > 0);
    if (R.min) list = list.filter(r => r.apps >= db.settings.minApps);
    const dir = R.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      let c;
      if (R.key === 'name') c = a.name.localeCompare(b.name, 'it') * dir;
      else c = (a[R.key] - b[R.key]) * dir;
      return c || b.goals - a.goals || b.apps - a.apps || a.name.localeCompare(b.name, 'it');
    });
    return { list, ms };
  }

  function tableHtml() {
    const { list, ms } = rows();
    const minApps = Store.db.settings.minApps;
    if (!ms.length) return UI.empty({ icon: 'chart', title: 'Nessuna partita nel periodo', text: 'Seleziona un altro periodo o registra nuove partite.' });
    if (!list.length) return UI.empty({ icon: 'users', title: 'Nessun giocatore in classifica', text: R.min ? 'Nessuno raggiunge il minimo di ' + minApps + ' presenze.' : 'Le partite del periodo contengono solo ospiti.' });
    const th = COLS.map(c => `<th class="sortable ${c.n ? 'n' : ''} ${c.k === 'name' ? 'sticky-col' : ''} ${R.key === c.k ? 'sorted ' + R.dir : ''}" data-sort="${c.k}" ${c.title ? `title="${c.title}"` : ''}>${c.label}</th>`).join('');
    const body = list.map((r, i) => {
      const lowSample = r.apps < minApps;
      const td = (k, v) => `<td class="n ${R.key === k ? 'sorted' : ''}">${v}</td>`;
      return `<tr class="${i < 3 ? 'top' + (i + 1) : ''}">
        <td class="pos">${i + 1}</td>
        <td class="sticky-col"><a class="pcell" href="#/giocatore/${r.p.id}">${UI.avatar(r.p, 'sm')}<div><div class="pc-name">${esc(D.short(r.p))}</div><div class="pc-sub">${UI.ROLE_LABEL[r.p.role]}</div></div></a></td>
        ${td('goals', r.goals)}${td('apps', r.apps)}${td('w', r.w)}${td('d', r.d)}${td('l', r.l)}
        ${td('avg', U.num(r.avg))}${td('winRate', U.pct(r.winRate) + (lowSample ? '<sup class="dim" title="Meno di ' + minApps + ' presenze">*</sup>' : ''))}
      </tr>`;
    }).join('');
    const tot = S.totals(ms);
    return `<div class="table-wrap"><table class="table">
        <thead><tr><th class="pos">#</th>${th}</tr></thead><tbody>${body}</tbody></table></div>
      <p class="hint mt">${ms.length} ${U.plural(ms.length, 'partita', 'partite')} · ${tot.goals} gol nel periodo · clicca le intestazioni per ordinare. <span class="dim">* meno di ${minApps} presenze (campione poco significativo).</span> Gli ospiti non entrano in classifica.</p>`;
  }

  function filterControls() {
    const db = Store.db;
    if (R.mode === 'season') {
      if (!db.seasons.length) return '<span class="muted">Nessuna stagione: <a class="accent" href="#/stagioni">creane una</a>.</span>';
      return `<select class="select" id="rk-season">${D.seasonsSorted().map(s => `<option value="${s.id}" ${R.season === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>`;
    }
    if (R.mode === 'month') {
      const months = S.months(db.matches);
      if (!months.length) return '<span class="muted">Nessuna partita registrata.</span>';
      return `<select class="select" id="rk-month">${months.map(m => `<option value="${m}" ${R.month === m ? 'selected' : ''}>${U.monthLabel(m)}</option>`).join('')}</select>`;
    }
    if (R.mode === 'range') {
      return `<label class="field" style="flex-direction:row;align-items:center;gap:8px"><span>Dal</span><input class="input" type="date" id="rk-from" value="${R.from}" style="width:auto"></label>
              <label class="field" style="flex-direction:row;align-items:center;gap:8px"><span>al</span><input class="input" type="date" id="rk-to" value="${R.to}" style="width:auto"></label>`;
    }
    return '';
  }

  function periodLabel() {
    if (R.mode === 'season') { const s = D.season(R.season); return s ? s.name : 'stagione'; }
    if (R.mode === 'month') return U.monthLabel(R.month);
    if (R.mode === 'range') return (R.from ? U.fmtDate(R.from) : 'inizio') + ' – ' + (R.to ? U.fmtDate(R.to) : 'oggi');
    return 'Classifica generale';
  }

  function exportCSV() {
    const { list } = rows();
    const out = [['Posizione', 'Giocatore', 'Soprannome', 'Ruolo', 'Gol', 'Presenze', 'Vittorie', 'Pareggi', 'Sconfitte', 'Gol fatti squadra', 'Gol subiti squadra', 'Media gol', 'Win rate %']];
    list.forEach((r, i) => out.push([i + 1, r.name, r.p.nickname, UI.ROLE_LABEL[r.p.role], r.goals, r.apps, r.w, r.d, r.l, r.gf, r.ga, r.avg.toFixed(2).replace('.', ','), r.winRate.toFixed(1).replace('.', ',')]));
    const slug = periodLabel().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    U.download('belvestats-classifica-' + slug + '.csv', U.toCSV(out), 'text/csv;charset=utf-8');
    UI.toast('CSV della classifica scaricato.', 'ok');
  }

  BS.Views.rankings = {
    title: 'Classifiche',
    render(params, query) {
      const db = Store.db;
      if (query.season && D.season(query.season)) { R.mode = 'season'; R.season = query.season; }
      if (R.mode === 'season' && !D.season(R.season)) R.season = (D.currentSeason() || {}).id || '';
      const months = S.months(db.matches);
      if (R.mode === 'month' && !months.includes(R.month)) R.month = months[0] || '';

      const head = UI.pageHead({
        kicker: 'Graduatorie',
        title: 'Classifiche',
        sub: 'Basate solo sulle statistiche reali: nessun punteggio artificiale.',
        actions: db.matches.length ? `<button class="btn" id="rk-csv">${UI.icon('download')} Esporta CSV</button>` : ''
      });
      if (!db.matches.length) return head + UI.card({ body: UI.empty({ icon: 'chart', title: 'Classifica vuota', text: 'Registra la prima partita per vedere la classifica.', action: '<a class="btn btn-primary admin-only" href="#/nuova-partita">' + UI.icon('plus') + ' Nuova partita</a>' }) });

      return head + `
        <div class="toolbar">
          <div class="seg" id="rk-mode">
            <button class="${R.mode === 'all' ? 'on' : ''}" data-mode="all">Generale</button>
            <button class="${R.mode === 'season' ? 'on' : ''}" data-mode="season">Stagione</button>
            <button class="${R.mode === 'month' ? 'on' : ''}" data-mode="month">Mese</button>
            <button class="${R.mode === 'range' ? 'on' : ''}" data-mode="range">Periodo</button>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">${filterControls()}</div>
          <label class="check" style="margin-left:auto"><input type="checkbox" id="rk-min" ${R.min ? 'checked' : ''}> Solo con almeno ${db.settings.minApps} presenze</label>
        </div>
        ${UI.card({ title: esc(periodLabel()), icon: 'chart', body: '<div id="rk-table">' + tableHtml() + '</div>' })}`;
    },
    mount(root) {
      const csv = U.$('#rk-csv', root);
      if (csv) csv.addEventListener('click', exportCSV);
      const tbl = U.$('#rk-table', root);
      if (!tbl) return;
      U.$$('[data-mode]', root).forEach(b => b.addEventListener('click', () => { R.mode = b.dataset.mode; BS.App.refresh(); }));
      const on = (sel, ev, fn) => { const el = U.$(sel, root); if (el) el.addEventListener(ev, fn); };
      on('#rk-season', 'change', e => { R.season = e.target.value; BS.App.refresh(); });
      on('#rk-month', 'change', e => { R.month = e.target.value; BS.App.refresh(); });
      on('#rk-from', 'change', e => { R.from = e.target.value; BS.App.refresh(); });
      on('#rk-to', 'change', e => { R.to = e.target.value; BS.App.refresh(); });
      on('#rk-min', 'change', e => { R.min = e.target.checked; tbl.innerHTML = tableHtml(); });
      tbl.addEventListener('click', e => {
        const th = e.target.closest('[data-sort]');
        if (!th) return;
        const k = th.dataset.sort;
        if (R.key === k) R.dir = R.dir === 'desc' ? 'asc' : 'desc';
        else { R.key = k; R.dir = k === 'name' ? 'asc' : 'desc'; }
        tbl.innerHTML = tableHtml();
      });
      if (location.hash.includes('?')) history.replaceState(null, '', '#/classifiche');
    }
  };
})();
