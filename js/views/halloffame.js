/* BELVESTATS — Hall of Fame e record */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  let scope = '';

  function recCard(title, icon, rec, unit, holderFn, subFn) {
    return `<div class="rec-card">
      <div class="rec-head"><div class="rec-icon">${UI.icon(icon)}</div><div class="rec-title">${title}</div></div>
      ${rec ? `<div class="rec-value">${typeof rec.display === 'string' ? rec.display : rec.value}<small>${unit}</small></div>
        <div class="rec-holder">${holderFn(rec)}</div>${subFn ? `<div class="rec-sub">${subFn(rec)}</div>` : ''}`
        : '<div class="rec-value dim">—</div><div class="rec-empty">Record non ancora stabilito.</div>'}
    </div>`;
  }

  const matchLinks = ids => ids.slice(0, 3).map(id => {
    const m = D.match(id);
    return `<a href="#/partita/${id}">${esc(D.teamName(m, 'A'))} ${m.scoreA}–${m.scoreB} ${esc(D.teamName(m, 'B'))} · ${U.fmtDate(m.date)}</a>`;
  }).join('<br>') + (ids.length > 3 ? '<br>+' + (ids.length - 3) + ' a pari merito' : '');

  BS.Views.halloffame = {
    title: 'Hall of Fame',
    render(params, query) {
      const db = Store.db;
      if (query.season !== undefined) scope = D.season(query.season) ? query.season : '';
      if (scope && !D.season(scope)) scope = '';
      const ms = scope ? db.matches.filter(m => m.seasonId === scope) : db.matches;
      const minApps = db.settings.minApps;
      const season = scope ? D.season(scope) : null;

      const head = UI.pageHead({
        kicker: 'Leggende del Belvedere',
        title: 'Hall of Fame',
        sub: 'I record si aggiornano da soli a ogni partita registrata, modificata o eliminata.',
        actions: `<select class="select" id="hof-scope" style="width:auto">
          <option value="">Record all-time</option>
          ${D.seasonsSorted().map(s => `<option value="${s.id}" ${scope === s.id ? 'selected' : ''}>Record ${esc(s.name)}</option>`).join('')}
        </select>`
      });

      if (!ms.length) return head + UI.card({ body: UI.empty({ icon: 'crown', title: 'Nessun record ancora', text: scope ? 'Questa stagione non ha ancora partite.' : 'I record nasceranno con la prima partita.' }) });

      const r = S.records(db, ms, minApps);
      const tot = S.totals(ms);
      const kingIds = r.goals ? r.goals.ids : [];
      const king = kingIds.length ? D.player(kingIds[0]) : null;
      const rows = S.playerTable(db, ms);

      const hero = king ? `
        <section class="hof-hero">
          ${UI.futCard(king, rows.get(king.id), { size: 'fut-lg' })}
          <div>
            <div class="kicker" style="color:var(--gold)">${UI.icon('crown', 'hof-crown')} Capocannoniere ${season ? esc(season.name) : 'all-time'}</div>
            <h2>${kingIds.map(id => esc(D.full(D.player(id)))).join(' & ')}</h2>
            <div class="hof-val">${r.goals.value}<small>GOL</small></div>
            <p class="muted" style="margin-top:10px">${tot.n} partite · ${tot.goals} gol complessivi nel periodo${kingIds.length > 1 ? ' · a pari merito' : ''}</p>
          </div>
        </section>` : '';

      const pAvg = rec => rec;
      return head + hero + `
        <div class="rec-grid">
          ${recCard('Più gol', 'ball', r.goals, 'gol', x => UI.holders(x.ids))}
          ${recCard('Più presenze', 'calendar', r.apps, 'presenze', x => UI.holders(x.ids))}
          ${recCard('Miglior media gol', 'trending', r.avg && Object.assign({ display: U.num(r.avg.value) }, r.avg), 'gol/partita', x => UI.holders(x.ids), () => 'minimo ' + minApps + ' presenze')}
          ${recCard('Più vittorie', 'trophy', r.wins, 'vittorie', x => UI.holders(x.ids))}
          ${recCard('Miglior win rate', 'percent', r.winRate && Object.assign({ display: U.num(r.winRate.value, 1) }, r.winRate), '%', x => UI.holders(x.ids), () => 'minimo ' + minApps + ' presenze')}
          ${recCard('Più gol in una partita', 'fire', r.single, 'gol', x => UI.holders([...new Set(x.items.map(i => i.id))]), x => matchLinks([...new Set(x.items.map(i => i.matchId))]))}
          ${recCard('Partita con più gol', 'zap', r.topMatch, 'gol totali', x => matchLinks(x.ids))}
          ${recCard('Vittoria con più scarto', 'target', r.margin && Object.assign({ display: '+' + r.margin.value }, r.margin), 'gol di scarto', x => matchLinks(x.ids))}
          ${recCard('Serie di vittorie', 'flag', r.winStreak, 'di fila', x => UI.holders(x.ids), () => 'vittorie consecutive nelle proprie presenze')}
          ${recCard('Imbattibilità', 'shield', r.unbeaten, 'partite', x => UI.holders(x.ids), () => 'presenze consecutive senza sconfitte')}
          ${recCard('A segno di fila', 'star', r.scoringStreak, 'partite', x => UI.holders(x.ids), () => 'presenze consecutive con almeno un gol')}
        </div>
        <p class="hint mt">Record individuali calcolati solo sui giocatori ufficiali. In caso di parità sono mostrati tutti i detentori.</p>`;
    },
    mount(root) {
      const sel = U.$('#hof-scope', root);
      if (sel) sel.addEventListener('change', () => { scope = sel.value; history.replaceState(null, '', '#/record'); BS.App.refresh(); });
      if (location.hash.includes('?')) history.replaceState(null, '', '#/record');
    }
  };
})();
