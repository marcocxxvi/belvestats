/* BELVESTATS — Premi e riconoscimenti */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  let scope = null; // null = stagione attuale (se esiste), '' = all-time

  BS.AwardForm = {
    open({ playerId = '', matchId = '', id = '' } = {}) {
      if (Store.mode !== 'admin') return;
      const a = id ? Store.db.awards.find(x => x.id === id) : null;
      const players = D.playersSorted();
      if (!players.length) { UI.toast('Registra prima almeno un giocatore.', 'warn'); return; }
      const m0 = matchId ? D.match(matchId) : null;
      const type = a ? a.type : 'mvp';
      const matches = S.chrono(Store.db.matches).reverse().slice(0, 80);
      UI.openModal({
        title: a ? 'Modifica premio' : 'Assegna premio',
        size: 'md',
        body: `<form id="af" class="form-grid" novalidate>
          <div class="field span-2"><span>Tipo di premio</span>
            <div class="seg">${Object.entries(D.AWARD_TYPES).map(([k, v]) => `<label class="seg-opt"><input type="radio" name="type" value="${k}" ${type === k ? 'checked' : ''}><span>${k === 'custom' ? 'Personalizzato' : v.title}</span></label>`).join('')}</div>
          </div>
          <label class="field span-2" id="af-title-wrap" ${type === 'custom' ? '' : 'hidden'}><span>Nome del riconoscimento *</span><input class="input" name="title" maxlength="50" value="${a && a.type === 'custom' ? esc(a.title) : ''}" placeholder="Es. Parata dell'anno"></label>
          <label class="field"><span>Giocatore *</span><select class="select" name="playerId">
            <option value="">Seleziona…</option>
            ${players.map(p => `<option value="${p.id}" ${(a ? a.playerId : playerId) === p.id ? 'selected' : ''}>${esc(D.full(p))}${p.nickname ? ' (' + esc(p.nickname) + ')' : ''}</option>`).join('')}
          </select></label>
          <label class="field"><span>Data *</span><input class="input" type="date" name="date" value="${a ? a.date : m0 ? m0.date : U.todayISO()}"></label>
          <label class="field span-2"><span>Partita collegata (facoltativa)</span><select class="select" name="matchId">
            <option value="">Nessuna</option>
            ${matches.map(m => `<option value="${m.id}" ${(a ? a.matchId : matchId) === m.id ? 'selected' : ''}>${U.fmtDate(m.date)} · ${esc(D.teamName(m, 'A'))} ${m.scoreA}–${m.scoreB} ${esc(D.teamName(m, 'B'))}</option>`).join('')}
          </select></label>
          <label class="field span-2"><span>Motivazione (facoltativa)</span><input class="input" name="note" maxlength="200" value="${a ? esc(a.note) : ''}" placeholder="Es. tripletta e assist decisivo"></label>
          <div class="form-error span-2" id="af-err" hidden></div>
        </form>`,
        footer: `<button type="button" class="btn btn-ghost" data-close>Annulla</button><button type="button" class="btn btn-primary" id="af-save">${UI.icon('medal')} ${a ? 'Salva' : 'Assegna'}</button>`,
        onMount(el, api) {
          const form = U.$('#af', el), err = U.$('#af-err', el);
          form.addEventListener('change', e => {
            if (e.target.name === 'type') U.$('#af-title-wrap', el).hidden = e.target.value !== 'custom';
            if (e.target.name === 'matchId' && e.target.value) form.elements.date.value = D.match(e.target.value).date;
          });
          U.$('#af-save', el).addEventListener('click', () => {
            const fd = new FormData(form);
            const t = fd.get('type');
            const fail = m => { err.textContent = m; err.hidden = false; };
            const title = t === 'custom' ? String(fd.get('title') || '').trim() : D.AWARD_TYPES[t].title;
            if (!title) return fail('Indica il nome del riconoscimento.');
            if (!fd.get('playerId')) return fail('Seleziona il giocatore premiato.');
            if (!U.isISODate(fd.get('date'))) return fail('Indica la data.');
            const saved = D.saveAward({ id: a ? a.id : undefined, type: t, title, playerId: fd.get('playerId'), date: fd.get('date'), matchId: fd.get('matchId') || null, note: String(fd.get('note') || '').trim() });
            if (!saved) return;
            api.close();
            UI.toast('<b>' + esc(title) + '</b> assegnato a ' + esc(D.short(D.player(saved.playerId))) + '.', 'ok');
            BS.App.refresh();
          });
        }
      });
    }
  };

  BS.Views.awards = {
    title: 'Premi',
    render(params, query) {
      const db = Store.db;
      if (query.season !== undefined) scope = D.season(query.season) ? query.season : '';
      if (scope === null) scope = (D.currentSeason() || {}).id || '';
      if (scope && !D.season(scope)) scope = '';
      const season = scope ? D.season(scope) : null;
      const ms = scope ? db.matches.filter(m => m.seasonId === scope) : db.matches;
      const minApps = db.settings.minApps;

      const head = UI.pageHead({
        kicker: 'Bacheca',
        title: 'Premi e riconoscimenti',
        sub: 'Premi automatici calcolati dalle statistiche e premi assegnati dal gruppo.',
        actions: `<button class="btn btn-primary admin-only" data-action="award-new">${UI.icon('medal')} Assegna premio</button>`
      });

      const autos = S.autoAwards(db, ms, minApps);
      const autoHtml = ms.length ? `<div class="aw-grid">${autos.map(a => `
        <div class="aw-card">
          <div class="aw-ico">${UI.icon(a.icon)}</div>
          <h3>${a.title}</h3>
          ${a.leaders ? `<div>${UI.holders(a.leaders.ids, 'md')}</div><div class="aw-val">${a.fmt(a.leaders.value)}</div>` : '<div class="muted">Non assegnato</div>'}
          ${a.min ? `<div class="aw-min">min. ${minApps} presenze</div>` : ''}
        </div>`).join('')}</div>` : UI.empty({ icon: 'medal', title: 'Nessuna partita nel periodo', text: 'I premi automatici si calcolano dalle partite registrate.' });

      const manual = db.awards.filter(a => !scope || (a.date >= season.startDate && (!season.endDate || a.date <= season.endDate)))
        .sort((a, b) => b.date.localeCompare(a.date));
      const manualHtml = manual.length ? `<div class="item-list">${manual.map(a => {
        const p = D.player(a.playerId);
        const m = a.matchId ? D.match(a.matchId) : null;
        return `<div class="aw-row">
          <div class="aw-ico-s">${UI.icon((D.AWARD_TYPES[a.type] || D.AWARD_TYPES.custom).icon)}</div>
          <div style="min-width:0"><h4>${esc(a.title)} · <a class="plink" href="#/giocatore/${p.id}">${esc(D.short(p))}</a></h4>
            <p>${U.fmtDate(a.date)}${m ? ' · <a class="plink" href="#/partita/' + m.id + '">' + esc(D.teamName(m, 'A')) + ' ' + m.scoreA + '–' + m.scoreB + ' ' + esc(D.teamName(m, 'B')) + '</a>' : ''}${a.note ? ' · ' + esc(a.note) : ''}${a.demo ? ' <span class="tag tag-demo">Demo</span>' : ''}</p></div>
          <div class="item-actions admin-only">
            <button class="icon-btn" data-edit="${a.id}" aria-label="Modifica">${UI.icon('edit')}</button>
            <button class="icon-btn danger" data-del="${a.id}" aria-label="Elimina">${UI.icon('trash')}</button>
          </div>
        </div>`;
      }).join('')}</div>` : UI.empty({ icon: 'star', title: 'Nessun premio manuale', text: 'MVP della serata, giocatore più spettacolare, premio simpatia o riconoscimenti personalizzati.', action: `<button class="btn btn-primary admin-only" data-action="award-new">${UI.icon('medal')} Assegna il primo premio</button>` });

      // Albo d'oro: conteggio premi manuali per giocatore
      const counts = {};
      db.awards.forEach(a => { counts[a.playerId] = (counts[a.playerId] || 0) + 1; });
      const albo = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);

      return head + `
        <div class="toolbar">
          <select class="select" id="aw-scope">
            <option value="">All-time</option>
            ${D.seasonsSorted().map(s => `<option value="${s.id}" ${scope === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
          </select>
          <span class="muted" style="font-size:13px">${season ? (season.endDate && season.endDate < U.todayISO() ? 'Stagione conclusa: premi definitivi.' : 'Stagione in corso: i premi possono ancora cambiare.') : 'Primati su tutte le partite registrate.'}</span>
        </div>
        ${UI.card({ title: 'Premi automatici · ' + (season ? esc(season.name) : 'all-time'), icon: 'trophy', body: autoHtml })}
        <div class="grid g-main mt">
          ${UI.card({ title: 'Premi assegnati', icon: 'star', body: manualHtml })}
          ${UI.card({ title: 'Albo d\'oro', icon: 'crown', body: albo.length ? `<div class="rank-list">${albo.map(([pid, n], i) => { const p = D.player(pid); return `<a class="rank-row" href="#/giocatore/${pid}"><span class="rank-pos">${i + 1}</span>${UI.avatar(p, 'sm')}<div class="rank-name">${esc(D.short(p))}</div><div class="rank-val"><b>${n}</b><span>${U.plural(n, 'premio', 'premi')}</span></div></a>`; }).join('')}</div>` : '<p class="muted">Il conteggio dei premi manuali comparirà qui.</p>' })}
        </div>`;
    },
    mount(root) {
      const sel = U.$('#aw-scope', root);
      if (sel) sel.addEventListener('change', () => { scope = sel.value; BS.App.refresh(); });
      if (location.hash.includes('?')) history.replaceState(null, '', '#/premi');
      root.addEventListener('click', async e => {
        const ed = e.target.closest('[data-edit]');
        if (ed) return BS.AwardForm.open({ id: ed.dataset.edit });
        const del = e.target.closest('[data-del]');
        if (del) {
          const a = Store.db.awards.find(x => x.id === del.dataset.del);
          const ok = await UI.confirm({ title: 'Eliminare il premio?', message: `<p><b>${esc(a.title)}</b> a ${esc(D.short(D.player(a.playerId)))} (${U.fmtDate(a.date)}) verrà rimosso.</p>`, confirmText: 'Elimina', danger: true });
          if (ok && D.deleteAward(a.id)) { UI.toast('Premio eliminato.', 'ok'); BS.App.refresh(); }
        }
      });
    }
  };
})();
