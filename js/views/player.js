/* BELVESTATS — Profilo individuale */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  function awardsFor(pid) {
    const db = Store.db;
    const out = [];
    const all = S.chrono(db.matches);
    const minApps = db.settings.minApps;
    // Premi automatici stagionali
    for (const s of D.seasonsSorted()) {
      const ms = all.filter(m => m.seasonId === s.id);
      if (!ms.length) continue;
      const ongoing = !s.endDate || s.endDate >= U.todayISO();
      for (const a of S.autoAwards(db, ms, minApps)) {
        if (a.leaders && a.leaders.ids.includes(pid)) {
          out.push({ auto: true, icon: a.icon, title: a.title, sub: esc(s.name) + (ongoing ? ' · in corso' : '') + ' · ' + a.fmt(a.leaders.value) + (a.leaders.ids.length > 1 ? ' (pari merito)' : '') });
        }
      }
    }
    // Primati all-time attuali
    if (all.length) {
      for (const a of S.autoAwards(db, all, minApps)) {
        if (a.leaders && a.leaders.ids.includes(pid)) out.push({ auto: true, icon: a.icon, title: a.title + ' all-time', sub: 'Primato attuale · ' + a.fmt(a.leaders.value) });
      }
    }
    // Premi manuali
    for (const a of db.awards.filter(x => x.playerId === pid).sort((x, y) => y.date.localeCompare(x.date))) {
      const m = a.matchId ? D.match(a.matchId) : null;
      out.push({ auto: false, icon: (D.AWARD_TYPES[a.type] || D.AWARD_TYPES.custom).icon, title: esc(a.title), sub: U.fmtDate(a.date) + (m ? ' · ' + esc(D.matchLabel(m)) : '') + (a.note ? ' · ' + esc(a.note) : '') });
    }
    return out;
  }

  BS.Views.player = {
    title: 'Profilo',
    render({ id }, q) {
      const db = Store.db;
      const p = D.player(id);
      if (!p) return UI.empty({ icon: 'user', title: 'Giocatore non trovato', text: 'Potrebbe essere stato eliminato o convertito.', action: '<a class="btn btn-primary" href="#/giocatori">Torna ai giocatori</a>' });

      const scope = q.season && D.season(q.season) ? q.season : '';
      const all = S.chrono(db.matches);
      const ms = scope ? all.filter(m => m.seasonId === scope) : all;
      const s = S.playerTable(db, ms).get(id);
      const hist = S.history(db, id, ms);
      const streak = S.streaks(db, ms).get(id) || { bestWin: 0, bestUnb: 0, bestSc: 0 };
      const h2h = S.h2h(db, id, ms);

      // posizione tra i marcatori
      const table = [...S.playerTable(db, ms).values()].filter(r => r.apps > 0).sort((a, b) => b.goals - a.goals);
      const rank = s.apps ? table.findIndex(r => r.goals === s.goals) + 1 : 0;

      const seasonSel = `<select class="select" id="pp-scope" style="width:auto">
        <option value="">Tutta la carriera</option>
        ${D.seasonsSorted().map(x => `<option value="${x.id}" ${scope === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
      </select>`;

      const header = `
        <a class="back-link" href="#/giocatori">${UI.icon('back')} Giocatori</a>
        <div class="profile-head">
          ${UI.futCard(p, s, { link: false, size: 'fut-lg' })}
          <div class="profile-info">
            <div class="kicker">${UI.ROLE_LABEL[p.role]}${p.number != null ? ' · #' + p.number : ''}</div>
            <h1>${esc(D.full(p))}</h1>
            ${p.nickname ? `<div class="nick">“${esc(p.nickname)}”</div>` : ''}
            <div class="profile-meta">
              ${UI.roleBadge(p.role)}
              ${p.rating != null ? `<span class="meta-chip">${UI.icon('star')} Valutazione <b>${p.rating}</b></span>` : ''}
              ${rank && s.goals ? `<span class="meta-chip">${UI.icon('ball')} <b>${rank}°</b> nei marcatori</span>` : ''}
              ${hist.length ? `<span class="meta-chip">${UI.icon('clock')} Ultima: <b>${U.fmtDate(hist[hist.length - 1].m.date)}</b></span>` : ''}
              ${p.demo ? '<span class="tag tag-demo">Demo</span>' : ''}
            </div>
            <div class="profile-actions">
              ${seasonSel}
              <button class="btn btn-sm admin-only" data-action="edit-player" data-id="${p.id}">${UI.icon('edit')} Modifica</button>
              <button class="btn btn-sm admin-only" data-action="award-new" data-player="${p.id}">${UI.icon('medal')} Assegna premio</button>
              <button class="btn btn-sm btn-danger admin-only" data-action="delete-player" data-id="${p.id}">${UI.icon('trash')} Elimina</button>
            </div>
          </div>
        </div>`;

      if (!hist.length) {
        return header + UI.card({ body: UI.empty({ icon: 'pitch', title: scope ? 'Nessuna presenza in questa stagione' : 'Nessuna presenza ancora', text: 'Le statistiche compariranno appena giocherà una partita registrata.', action: '<a class="btn btn-primary admin-only" href="#/nuova-partita">' + UI.icon('plus') + ' Registra partita</a>' }) });
      }

      const statsGrid = `<div class="stats-grid">
        ${UI.stat({ label: 'Gol totali', value: s.goals, accent: true })}
        ${UI.stat({ label: 'Presenze', value: s.apps })}
        ${UI.stat({ label: 'Vittorie', value: s.w })}
        ${UI.stat({ label: 'Pareggi', value: s.d })}
        ${UI.stat({ label: 'Sconfitte', value: s.l })}
        ${UI.stat({ label: 'Gol fatti squadra', value: s.gf, sub: U.num(s.gf / s.apps, 1) + ' a partita' })}
        ${UI.stat({ label: 'Gol subiti squadra', value: s.ga, sub: U.num(s.ga / s.apps, 1) + ' a partita' })}
        ${UI.stat({ label: 'Media gol', value: U.num(s.avg), sub: 'gol a partita' })}
        ${UI.stat({ label: 'Win rate', value: U.pct(s.winRate), sub: 'vittorie / presenze' })}
      </div>`;

      let cum = 0;
      const cumVals = hist.map(h => (cum += h.goals));
      const labels = hist.map(h => U.dayMonth(h.m.date).day + ' ' + U.dayMonth(h.m.date).mon);
      const lastN = hist.slice(-20);
      const charts = `
        <div class="grid g-main mt">
          ${UI.card({ title: 'Andamento gol', icon: 'trending', actions: '<span class="muted" style="font-size:12px">gol cumulativi</span>', body: UI.lineChart({ values: cumVals, labels, height: 210 }) })}
          ${UI.card({ title: 'Risultati', icon: 'pitch', body: `
            <div class="donut-wrap">${UI.donut(s)}
              <div class="legend">
                <div><i style="background:var(--win)"></i>Vittorie<b>${s.w}</b></div>
                <div><i style="background:#4c585d"></i>Pareggi<b>${s.d}</b></div>
                <div><i style="background:var(--loss)"></i>Sconfitte<b>${s.l}</b></div>
              </div>
            </div>
            <div style="margin-top:16px"><div class="stat-label" style="margin-bottom:8px">Forma · ultime ${Math.min(10, hist.length)}</div>${UI.formStrip(hist.slice(-10).map(h => h.res))}</div>` })}
        </div>
        <div class="mt">${UI.card({ title: 'Gol per partita', icon: 'chart', actions: '<span class="muted" style="font-size:12px">ultime ' + lastN.length + ' · colore = esito</span>', body: UI.barChart({ items: lastN.map(h => ({ v: h.goals, cls: h.res, label: U.dayMonth(h.m.date).day + '/' + h.m.date.slice(5, 7), title: U.fmtDate(h.m.date) + ' · ' + h.goals + ' gol · ' + UI.RES_FULL[h.res] })), height: 170 }) })}</div>`;

      // Record personali
      const maxH = hist.reduce((a, h) => (h.goals > (a ? a.goals : 0) ? h : a), null);
      const wins = hist.filter(h => h.res === 'W');
      const bigWin = wins.reduce((a, h) => (!a || h.gf - h.ga > a.gf - a.ga ? h : a), null);
      const months = {};
      hist.forEach(h => { const k = h.m.date.slice(0, 7); months[k] = (months[k] || 0) + h.goals; });
      const bestMonth = Object.entries(months).sort((a, b) => b[1] - a[1])[0];
      const prec = (icon, label, val, sub) => `<div class="prec"><div class="prec-label">${UI.icon(icon)}${label}</div><div class="prec-val">${val}</div><div class="prec-sub">${sub}</div></div>`;
      const records = `<div class="prec-list">
        ${prec('fire', 'Più gol in una partita', maxH && maxH.goals ? maxH.goals : '—', maxH && maxH.goals ? `<a href="#/partita/${maxH.m.id}">${U.fmtDate(maxH.m.date)} · ${maxH.gf}–${maxH.ga}</a>` : 'nessun gol ancora')}
        ${prec('target', 'Vittoria più larga', bigWin ? bigWin.gf + '–' + bigWin.ga : '—', bigWin ? `<a href="#/partita/${bigWin.m.id}">${U.fmtDate(bigWin.m.date)}</a>` : 'nessuna vittoria ancora')}
        ${prec('trending', 'Vittorie consecutive', streak.bestWin, 'miglior serie')}
        ${prec('shield', 'Imbattibilità', streak.bestUnb, 'partite senza sconfitte')}
        ${prec('ball', 'A segno di fila', streak.bestSc, 'partite consecutive con gol')}
        ${prec('calendar', 'Miglior mese', bestMonth && bestMonth[1] ? bestMonth[1] + ' gol' : '—', bestMonth && bestMonth[1] ? U.monthLabel(bestMonth[0]) : '—')}
      </div>`;

      const aw = awardsFor(id);
      const awardsHtml = aw.length
        ? `<div class="award-list">${aw.map(a => `<div class="award-pill ${a.auto ? '' : 'manual'}">${UI.icon(a.icon)}<div><b>${a.title}</b><span>${a.sub}</span></div></div>`).join('')}</div>`
        : `<p class="muted">Nessun premio ancora. I premi automatici si assegnano per stagione (min. ${db.settings.minApps} presenze per medie e win rate); quelli manuali dalla sezione Premi.</p>`;

      const h2hHtml = h2h.length ? `<div class="table-wrap"><table class="table table-compact">
        <thead><tr><th class="sticky-col">Avversario</th><th class="n">Sfide</th><th class="n">V</th><th class="n">P</th><th class="n">S</th><th class="n">Suoi gol</th><th class="n">Gol avv.</th><th class="n">Win %</th></tr></thead>
        <tbody>${h2h.map(r => {
          const o = D.player(r.id);
          return `<tr><td class="sticky-col"><a class="pcell" href="#/giocatore/${o.id}">${UI.avatar(o, 'sm')}<span class="pc-name">${esc(D.short(o))}</span></a></td>
          <td class="n">${r.n}</td><td class="n" style="color:var(--win)">${r.w}</td><td class="n">${r.d}</td><td class="n" style="color:var(--loss)">${r.l}</td><td class="n">${r.my}</td><td class="n">${r.their}</td><td class="n">${U.pct((r.w / r.n) * 100)}</td></tr>`;
        }).join('')}</tbody></table></div>
        <p class="hint mt">Conteggiate solo le partite in cui ${esc(D.short(p))} e l'avversario erano in squadre opposte.</p>`
        : '<p class="muted">Ancora nessuno scontro diretto con giocatori ufficiali.</p>';

      const histRows = hist.slice().reverse().map(h => {
        const mates = h.team.players.filter(e => !(e.kind === 'p' && e.id === id)).map(e => esc(D.entryName(e))).join(', ');
        const lus = S.lineupsForTeam(db, h.team).map(l => '<span class="tag tag-accent">' + esc(l.name) + '</span>').join(' ');
        return `<tr>
          <td class="nowrap"><a class="plink" href="#/partita/${h.m.id}">${U.fmtDate(h.m.date)}</a><div class="pc-sub muted" style="font-size:11.5px">${esc(h.m.name || '')}</div></td>
          <td><b>${esc(h.team.name)}</b> ${lus}<div class="team-mates">con ${mates || '—'}</div></td>
          <td class="n">${h.gf}–${h.ga}</td>
          <td style="text-align:center">${UI.resBadge(h.res)}</td>
          <td class="n">${h.goals ? '<span class="accent">' + h.goals + '</span>' : '0'}</td>
        </tr>`;
      }).join('');

      return header + statsGrid + charts + `
        <div class="grid g-2 mt">
          ${UI.card({ title: 'Record personali', icon: 'fire', body: records })}
          ${UI.card({ title: 'Premi e riconoscimenti', icon: 'medal', body: awardsHtml })}
        </div>
        <div class="mt">${UI.card({ title: 'Scontri diretti', icon: 'swap', body: h2hHtml })}</div>
        <div class="mt">${UI.card({ title: 'Storico partite', icon: 'list', actions: '<span class="muted" style="font-size:12px">' + hist.length + ' ' + U.plural(hist.length, 'partita', 'partite') + '</span>', body: `
          <div class="table-wrap"><table class="table table-compact">
            <thead><tr><th>Data</th><th>Formazione</th><th class="n">Risultato</th><th style="text-align:center">Esito</th><th class="n">Gol</th></tr></thead>
            <tbody>${histRows}</tbody>
          </table></div>` })}</div>`;
    },
    mount(root, { id }) {
      const sel = U.$('#pp-scope', root);
      if (sel) sel.addEventListener('change', () => BS.App.go('#/giocatore/' + id + (sel.value ? '?season=' + sel.value : '')));
    }
  };
})();
