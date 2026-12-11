/* BELVESTATS — Dashboard */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  function onboarding() {
    const viewer = Store.mode === 'viewer';
    return `
      <section class="hero">
        <div class="hero-grid">
          <div>
            <div class="kicker">Benvenuto al Belvedere</div>
            <h1>L'archivio <em>ufficiale</em><br>delle nostre partite</h1>
            <p>Registra giocatori e partite: gol, presenze, vittorie, classifiche e record si calcolano da soli. Nessun numero inventato, solo il campo.</p>
            <div class="hero-actions admin-only">
              <button class="btn btn-primary btn-lg" data-action="new-player">${UI.icon('userPlus')} Registra il primo giocatore</button>
              <button class="btn btn-lg" data-action="load-demo">${UI.icon('eye')} Prova con dati demo</button>
              <a class="btn btn-lg btn-ghost" href="#/dati">${UI.icon('upload')} Importa un backup</a>
            </div>
          </div>
        </div>
        <div class="steps">
          <div class="step-card"><b>01</b><h3>Crea la rosa</h3><p>Nome, soprannome, numero, ruolo e foto. Gli ospiti occasionali non servono in rosa.</p></div>
          <div class="step-card"><b>02</b><h3>Registra le partite</h3><p>Formazioni, risultato e marcatori in un'unica schermata, con controllo automatico dei gol.</p></div>
          <div class="step-card"><b>03</b><h3>Goditi le statistiche</h3><p>Classifiche per stagione e mese, Hall of Fame, premi, scontri diretti e molto altro.</p></div>
        </div>
      </section>
      ${viewer ? UI.empty({ icon: 'info', title: 'Nessun dato pubblicato', text: 'L\'amministratore non ha ancora pubblicato le statistiche.' }) : ''}`;
  }

  BS.Views.dashboard = {
    title: 'Dashboard',
    render() {
      const db = Store.db;
      if (!db.players.length && !db.matches.length) return onboarding();

      const ms = S.chrono(db.matches);
      const tot = S.totals(ms);
      const table = [...S.playerTable(db, ms).values()];
      const top = table.filter(s => s.goals > 0).sort((a, b) => b.goals - a.goals || a.apps - b.apps).slice(0, 5);
      const recent = ms.slice(-5).reverse();
      const last = recent[0];
      const rec = S.records(db, ms, db.settings.minApps);
      const cur = D.currentSeason();
      const curMs = cur ? ms.filter(m => m.seasonId === cur.id) : [];

      let lastHtml = '';
      if (last) {
        const best = [...last.teamA.players, ...last.teamB.players].filter(e => e.goals > 0).sort((a, b) => b.goals - a.goals)[0];
        lastHtml = `
          <a class="last-match" href="#/partita/${last.id}">
            <div class="lm-head"><span>Ultima partita</span><span>${U.fmtDate(last.date)}</span></div>
            <div class="lm-score">
              <div class="lm-team ${last.scoreA > last.scoreB ? 'w' : ''}">${esc(D.teamName(last, 'A'))}</div>
              <div class="lm-nums">${last.scoreA}<i>:</i>${last.scoreB}</div>
              <div class="lm-team r ${last.scoreB > last.scoreA ? 'w' : ''}">${esc(D.teamName(last, 'B'))}</div>
            </div>
            <div class="lm-foot">${best ? UI.icon('star') + ' Top: <b>' + esc(D.entryName(best)) + '</b> · ' + best.goals + ' gol' : UI.icon('info') + ' Nessun marcatore registrato'}</div>
          </a>`;
      }

      const maxG = top.length ? top[0].goals : 1;
      const topHtml = top.length ? `<div class="rank-list">${top.map((s, i) => {
        const p = D.player(s.id);
        return `<a class="rank-row" href="#/giocatore/${p.id}">
          <span class="rank-pos">${i + 1}</span>${UI.avatar(p, 'md')}
          <div style="min-width:0"><div class="rank-name">${esc(D.short(p))} ${UI.roleBadge(p.role)}</div><div class="rank-bar"><i style="width:${(s.goals / maxG) * 100}%"></i></div></div>
          <div class="rank-val"><b>${s.goals}</b><span>${s.apps} pres. · ${U.num(s.avg)}</span></div>
        </a>`;
      }).join('')}</div>` : UI.empty({ icon: 'ball', title: 'Ancora nessun gol', text: 'I marcatori compariranno dopo la prima partita registrata.' });

      const recentHtml = recent.length ? `<div class="mlist">${recent.map(UI.matchRow).join('')}</div>` : UI.empty({ icon: 'pitch', title: 'Nessuna partita', text: 'Registra la prima partita del Belvedere.', action: '<a class="btn btn-primary admin-only" href="#/nuova-partita">' + UI.icon('plus') + ' Nuova partita</a>' });

      const recMini = (title, icon, val, unit, who) => `
        <a class="rec-card" href="#/record">
          <div class="rec-head"><div class="rec-icon">${UI.icon(icon)}</div><div class="rec-title">${title}</div></div>
          <div class="rec-value">${val}<small>${unit}</small></div>
          <div class="rec-sub">${who}</div>
        </a>`;
      const names = ids => ids.map(id => esc(D.short(D.player(id)))).slice(0, 2).join(', ') + (ids.length > 2 ? ' +' + (ids.length - 2) : '');
      const recCards = [];
      if (rec.goals) recCards.push(recMini('Capocannoniere', 'ball', rec.goals.value, 'gol', names(rec.goals.ids)));
      if (rec.apps) recCards.push(recMini('Più presenze', 'calendar', rec.apps.value, 'pres.', names(rec.apps.ids)));
      if (rec.single) recCards.push(recMini('Gol in una partita', 'fire', rec.single.value, 'gol', names([...new Set(rec.single.items.map(i => i.id))])));
      if (rec.topMatch) { const m = D.match(rec.topMatch.ids[0]); recCards.push(recMini('Partita con più gol', 'zap', rec.topMatch.value, 'gol', m.scoreA + '–' + m.scoreB + ' · ' + U.fmtDate(m.date))); }
      if (rec.margin) { const m = D.match(rec.margin.ids[0]); recCards.push(recMini('Vittoria più larga', 'target', '+' + rec.margin.value, '', m.scoreA + '–' + m.scoreB + ' · ' + U.fmtDate(m.date))); }
      if (rec.winStreak) recCards.push(recMini('Serie di vittorie', 'trending', rec.winStreak.value, 'di fila', names(rec.winStreak.ids)));

      const trendMs = ms.slice(-20);
      const trend = trendMs.length >= 2 ? UI.barChart({ items: trendMs.map(m => ({ v: m.scoreA + m.scoreB, label: U.dayMonth(m.date).day + '/' + m.date.slice(5, 7), title: U.fmtDate(m.date) + ': ' + m.scoreA + '–' + m.scoreB })), height: 190 }) : '';

      return `
        <section class="hero">
          <div class="hero-grid">
            <div>
              <div class="kicker">${cur ? esc(cur.name) + ' · ' + curMs.length + ' ' + U.plural(curMs.length, 'partita', 'partite') : 'Belvedere · Football data'}</div>
              <h1>Il Belvedere<br><em>in numeri</em></h1>
              <p>${tot.n} ${U.plural(tot.n, 'partita giocata', 'partite giocate')}, ${tot.goals} gol e ${db.players.length} giocatori in rosa. Ogni statistica è calcolata dalle partite registrate.</p>
              <div class="hero-actions admin-only">
                <a class="btn btn-primary" href="#/nuova-partita">${UI.icon('plus')} Registra partita</a>
                <button class="btn" data-action="new-player">${UI.icon('userPlus')} Nuovo giocatore</button>
              </div>
            </div>
            ${lastHtml}
          </div>
        </section>

        <div class="grid g-4">
          ${UI.stat({ label: 'Partite disputate', value: tot.n, icon: 'pitch', sub: cur ? curMs.length + ' in ' + esc(cur.name) : '' })}
          ${UI.stat({ label: 'Giocatori registrati', value: db.players.length, icon: 'users', sub: S.guestGroups(db).length + ' ospiti occasionali' })}
          ${UI.stat({ label: 'Gol complessivi', value: tot.goals, icon: 'ball', accent: true })}
          ${UI.stat({ label: 'Media gol / partita', value: U.num(tot.avg, 1), icon: 'trending' })}
        </div>

        <div class="grid g-main mt">
          ${UI.card({ title: 'Ultimi risultati', icon: 'list', actions: '<a class="card-link" href="#/partite">Tutte ' + UI.icon('chevron') + '</a>', body: recentHtml })}
          ${UI.card({ title: 'Top 5 marcatori', icon: 'ball', actions: '<a class="card-link" href="#/classifiche">Classifica ' + UI.icon('chevron') + '</a>', body: topHtml })}
        </div>

        ${recCards.length ? `
        <div class="card-head" style="padding:28px 0 14px"><h2>${UI.icon('crown')}Record principali</h2><a class="card-link" href="#/record">Hall of Fame ${UI.icon('chevron')}</a></div>
        <div class="rec-grid">${recCards.join('')}</div>` : ''}

        ${trend ? `<div class="mt-l">${UI.card({ title: 'Gol per partita', icon: 'chart', actions: '<span class="muted" style="font-size:12px">ultime ' + trendMs.length + '</span>', body: trend })}</div>` : ''}`;
    }
  };
})();
