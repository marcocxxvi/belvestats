/* BELVESTATS — Storico partite + scheda partita */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  const state = { season: '', month: '', q: '' };

  function filtered() {
    let ms = S.chrono(Store.db.matches).reverse();
    if (state.season === '__none') ms = ms.filter(m => !m.seasonId);
    else if (state.season) ms = ms.filter(m => m.seasonId === state.season);
    if (state.month) ms = ms.filter(m => m.date.slice(0, 7) === state.month);
    const q = U.normName(state.q);
    if (q) {
      ms = ms.filter(m => {
        const names = [...m.teamA.players, ...m.teamB.players].map(e => e.kind === 'p' ? [D.full(D.player(e.id)), (D.player(e.id) || {}).nickname].join(' ') : e.name);
        return U.normName([m.name, m.notes, m.teamA.name, m.teamB.name, ...names].join(' ')).includes(q);
      });
    }
    return ms;
  }

  function listHtml() {
    const ms = filtered();
    if (!ms.length) return UI.empty({ icon: 'search', title: 'Nessuna partita trovata', text: 'Modifica i filtri o la ricerca.' });
    const groups = {};
    ms.forEach(m => { (groups[m.date.slice(0, 7)] = groups[m.date.slice(0, 7)] || []).push(m); });
    const tot = S.totals(ms);
    return `<p class="hint" style="margin:-8px 0 16px">${ms.length} ${U.plural(ms.length, 'partita', 'partite')} · ${tot.goals} gol · media ${U.num(tot.avg, 1)}</p>` +
      Object.entries(groups).map(([k, list]) => `
      <div class="month-group">
        <div class="month-title">${U.monthLabel(k)} <span>${list.length} ${U.plural(list.length, 'partita', 'partite')}</span></div>
        <div class="mlist">${list.map(UI.matchRow).join('')}</div>
      </div>`).join('');
  }

  function exportCSV() {
    const ms = filtered().slice().reverse();
    const rows = [['Data', 'Nome', 'Stagione', 'Formato', 'Squadra A', 'Gol A', 'Gol B', 'Squadra B', 'Esito', 'Formazione A', 'Formazione B', 'Marcatori A', 'Marcatori B', 'Autogol a favore A', 'Autogol a favore B', 'Note']];
    const line = t => t.players.map(e => D.entryName(e) + (e.kind === 'g' ? ' (ospite)' : '')).join(', ');
    const scorers = t => t.players.filter(e => e.goals).map(e => D.entryName(e) + ' ' + e.goals).join(', ');
    ms.forEach(m => rows.push([
      m.date, m.name, m.seasonId ? (D.season(m.seasonId) || {}).name : '', 'C' + m.format,
      D.teamName(m, 'A'), m.scoreA, m.scoreB, D.teamName(m, 'B'),
      m.scoreA === m.scoreB ? 'Pareggio' : 'Vince ' + (m.scoreA > m.scoreB ? D.teamName(m, 'A') : D.teamName(m, 'B')),
      line(m.teamA), line(m.teamB), scorers(m.teamA), scorers(m.teamB), m.teamA.ownGoals, m.teamB.ownGoals, m.notes
    ]));
    U.download('belvestats-storico-partite-' + U.todayISO() + '.csv', U.toCSV(rows), 'text/csv;charset=utf-8');
    UI.toast('CSV dello storico scaricato.', 'ok');
  }

  BS.Views.matches = {
    title: 'Storico partite',
    render() {
      const db = Store.db;
      const head = UI.pageHead({
        kicker: 'Archivio',
        title: 'Storico partite',
        sub: 'Ogni partita disputata al Belvedere. Apri una scheda per vedere formazioni, marcatori e note.',
        actions: (db.matches.length ? `<button class="btn" id="mt-csv">${UI.icon('download')} CSV</button>` : '') + `<a class="btn btn-primary admin-only" href="#/nuova-partita">${UI.icon('plus')} Nuova partita</a>`
      });
      if (!db.matches.length) {
        return head + UI.card({ body: UI.empty({ icon: 'pitch', title: 'Nessuna partita registrata', text: 'Lo storico si riempirà partita dopo partita.', action: `<a class="btn btn-primary admin-only" href="#/nuova-partita">${UI.icon('plus')} Registra la prima partita</a>` }) });
      }
      if (state.season && state.season !== '__none' && !D.season(state.season)) state.season = '';
      const months = S.months(db.matches);
      if (state.month && !months.includes(state.month)) state.month = '';
      return head + `
        <div class="toolbar">
          <label class="search-box">${UI.icon('search')}<input class="input" id="mt-q" type="search" placeholder="Cerca giocatore, ospite, squadra o note…" value="${esc(state.q)}" autocomplete="off"></label>
          <select class="select" id="mt-season" aria-label="Stagione">
            <option value="">Tutte le stagioni</option>
            ${D.seasonsSorted().map(s => `<option value="${s.id}" ${state.season === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            <option value="__none" ${state.season === '__none' ? 'selected' : ''}>Senza stagione</option>
          </select>
          <select class="select" id="mt-month" aria-label="Mese">
            <option value="">Tutti i mesi</option>
            ${months.map(m => `<option value="${m}" ${state.month === m ? 'selected' : ''}>${U.monthLabel(m)}</option>`).join('')}
          </select>
        </div>
        <div id="mt-list">${listHtml()}</div>`;
    },
    mount(root) {
      const list = U.$('#mt-list', root);
      const csv = U.$('#mt-csv', root);
      if (csv) csv.addEventListener('click', exportCSV);
      if (!list) return;
      const q = U.$('#mt-q', root);
      q.addEventListener('input', U.debounce(() => { state.q = q.value; list.innerHTML = listHtml(); }, 150));
      U.$('#mt-season', root).addEventListener('change', e => { state.season = e.target.value; list.innerHTML = listHtml(); });
      U.$('#mt-month', root).addEventListener('change', e => { state.month = e.target.value; list.innerHTML = listHtml(); });
    }
  };

  /* ---------- Scheda partita ---------- */
  function lineupCard(m, t) {
    const team = D.team(m, t);
    const res = S.sideResult(m, t);
    const lus = S.lineupsForTeam(Store.db, team);
    const rows = team.players.slice().sort((a, b) => b.goals - a.goals).map(e => {
      const p = e.kind === 'p' ? D.player(e.id) : null;
      return `<div class="lu-row">
        ${UI.entryAvatar(e, 'md')}
        <div class="lu-name">${p ? `<a class="plink" href="#/giocatore/${p.id}">${esc(D.full(p))}</a><small>${p.nickname ? '“' + esc(p.nickname) + '” · ' : ''}${UI.ROLE_LABEL[p.role]}${p.number != null ? ' · #' + p.number : ''}</small>` : `<span class="guest-name">${esc(e.name)}</span><small>Ospite occasionale</small>`}</div>
        ${e.goals ? `<span class="lu-goals">${UI.icon('ball')}<b>${e.goals}</b></span>` : ''}
      </div>`;
    }).join('') + (team.ownGoals ? `<div class="lu-row"><span class="avatar avatar-md avatar-guest">AG</span><div class="lu-name"><span class="muted">Autogol a favore</span></div><span class="lu-goals">${UI.icon('ball')}<b>${team.ownGoals}</b></span></div>` : '');
    return UI.card({
      title: `<span class="team-dot ${t.toLowerCase()}"></span>${esc(D.teamName(m, t))}`,
      actions: UI.resBadge(res),
      body: (lus.length ? `<div style="margin:-4px 0 10px">${lus.map(l => `<span class="tag tag-accent">Formazione · ${esc(l.name)}</span>`).join(' ')}</div>` : '') + `<div class="lineup-list">${rows}</div>`
    });
  }

  BS.Views.match = {
    title: 'Partita',
    render({ id }) {
      const m = D.match(id);
      if (!m) return UI.empty({ icon: 'alert', title: 'Partita non trovata', text: 'Potrebbe essere stata eliminata.', action: '<a class="btn btn-primary" href="#/partite">Storico partite</a>' });
      const season = m.seasonId ? D.season(m.seasonId) : null;
      const draw = m.scoreA === m.scoreB;
      const winner = draw ? null : (m.scoreA > m.scoreB ? 'A' : 'B');
      const scorers = [...m.teamA.players.map(e => ({ e, t: 'A' })), ...m.teamB.players.map(e => ({ e, t: 'B' }))].filter(x => x.e.goals > 0).sort((a, b) => b.e.goals - a.e.goals);
      const awards = Store.db.awards.filter(a => a.matchId === m.id);
      const all = S.chrono(Store.db.matches);
      const idx = all.findIndex(x => x.id === m.id);
      const prev = all[idx - 1], next = all[idx + 1];

      return `
        <a class="back-link" href="#/partite">${UI.icon('back')} Storico partite</a>
        <section class="scoreboard">
          <div class="sb-meta">${U.fmtDateLong(m.date)} · Calcio a ${m.format}${season ? ' · ' + esc(season.name) : ''}</div>
          ${m.name ? `<div class="kicker" style="justify-content:center;margin-top:10px">${esc(m.name)}</div>` : ''}
          <div class="sb-grid">
            <div class="sb-team a ${winner === 'A' ? 'w' : ''}">${esc(D.teamName(m, 'A'))}<small>${m.teamA.players.length} giocatori</small></div>
            <div class="sb-score">${m.scoreA}<i>–</i>${m.scoreB}</div>
            <div class="sb-team b ${winner === 'B' ? 'w' : ''}">${esc(D.teamName(m, 'B'))}<small>${m.teamB.players.length} giocatori</small></div>
          </div>
          <span class="sb-result ${draw ? 'draw' : ''}">${draw ? 'Pareggio' : 'Vince ' + esc(D.teamName(m, winner))}</span>
        </section>

        <div class="page-actions admin-only" style="margin-bottom:18px">
          <a class="btn" href="#/modifica-partita/${m.id}">${UI.icon('edit')} Modifica</a>
          <button class="btn" data-action="award-new" data-match="${m.id}">${UI.icon('medal')} Assegna premio</button>
          <button class="btn btn-danger" id="mt-del">${UI.icon('trash')} Elimina</button>
        </div>

        ${UI.card({ title: 'Formazioni in campo', icon: 'pitch', body: UI.pitch(m) })}

        <div class="grid g-2 mt">${lineupCard(m, 'A')}${lineupCard(m, 'B')}</div>

        <div class="grid g-2 mt">
          ${UI.card({ title: 'Marcatori', icon: 'ball', body: scorers.length ? `<div class="lineup-list">${scorers.map(x => `<div class="lu-row"><span class="team-dot ${x.t.toLowerCase()}"></span>${UI.entryAvatar(x.e, 'sm')}<div class="lu-name">${UI.entryLabel(x.e)}<small>${esc(D.teamName(m, x.t))}</small></div><span class="lu-goals"><b>${x.e.goals}</b></span></div>`).join('')}</div>` : '<p class="muted">Nessun marcatore (0–0 o solo autogol).</p>' })}
          ${UI.card({ title: 'Note e premi', icon: 'file', body: `
            ${m.notes ? `<p class="notes">${esc(m.notes)}</p>` : '<p class="muted">Nessuna nota.</p>'}
            ${awards.length ? `<div class="award-list mt">${awards.map(a => { const p = D.player(a.playerId); return `<div class="award-pill manual">${UI.icon((D.AWARD_TYPES[a.type] || D.AWARD_TYPES.custom).icon)}<div><b>${esc(a.title)}</b><span>${esc(D.short(p))}${a.note ? ' · ' + esc(a.note) : ''}</span></div></div>`; }).join('')}</div>` : ''}
            <p class="hint mt">Registrata il ${U.fmtDateTime(m.createdAt)}${m.updatedAt && m.updatedAt !== m.createdAt ? ' · modificata il ' + U.fmtDateTime(m.updatedAt) : ''}${m.demo ? ' · <span class="tag tag-demo">Demo</span>' : ''}</p>` })}
        </div>

        <div class="form-actions" style="justify-content:space-between">
          ${prev ? `<a class="btn btn-ghost" href="#/partita/${prev.id}">${UI.icon('back')} ${U.fmtDate(prev.date)}</a>` : '<span></span>'}
          ${next ? `<a class="btn btn-ghost" href="#/partita/${next.id}">${U.fmtDate(next.date)} ${UI.icon('chevron')}</a>` : ''}
        </div>`;
    },
    mount(root, { id }) {
      const del = U.$('#mt-del', root);
      if (!del) return;
      del.addEventListener('click', async () => {
        const m = D.match(id);
        const ok = await UI.confirm({
          title: 'Eliminare la partita?',
          message: `<p>La partita del <b>${U.fmtDate(m.date)}</b> (${esc(D.teamName(m, 'A'))} ${m.scoreA}–${m.scoreB} ${esc(D.teamName(m, 'B'))}) verrà eliminata definitivamente.</p><p>Presenze, gol, vittorie, classifiche e record di tutti i giocatori verranno ricalcolati.</p>`,
          confirmText: 'Elimina partita',
          danger: true,
          requireText: 'ELIMINA'
        });
        if (!ok) return;
        if (D.deleteMatch(id)) {
          UI.toast('Partita eliminata: statistiche ricalcolate.', 'ok');
          BS.App.refreshChrome();
          BS.App.go('#/partite');
        }
      });
    }
  };
})();
