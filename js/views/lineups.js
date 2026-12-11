/* BELVESTATS — Formazioni ricorrenti */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  function openForm(id) {
    const l = id ? D.lineup(id) : null;
    const sel = new Set(l ? l.playerIds : []);
    const players = D.playersSorted();
    if (players.length < 2) { UI.toast('Servono almeno 2 giocatori in rosa per creare una formazione.', 'warn'); return; }
    UI.openModal({
      title: l ? 'Modifica formazione' : 'Nuova formazione',
      size: 'md',
      body: `
        <label class="field"><span>Nome della formazione *</span><input class="input" id="lf-name" maxlength="40" value="${l ? esc(l.name) : ''}" placeholder="Es. I soliti del giovedì" autofocus></label>
        <div class="field mt"><span>Giocatori (<b id="lf-count">${sel.size}</b> selezionati · minimo 2)</span>
          <label class="search-box" style="margin-bottom:8px">${UI.icon('search')}<input class="input" id="lf-q" placeholder="Filtra…" autocomplete="off"></label>
          <div class="check-list" id="lf-list">
            ${players.map(p => `<label class="check-item" data-name="${esc(U.normName(D.full(p) + ' ' + p.nickname))}"><input type="checkbox" value="${p.id}" ${sel.has(p.id) ? 'checked' : ''}>${UI.avatar(p, 'sm')}<span class="ci-name">${esc(D.full(p))}${p.nickname ? ' <small>“' + esc(p.nickname) + '”</small>' : ''}</span>${UI.roleBadge(p.role)}</label>`).join('')}
          </div>
        </div>
        <p class="hint">Le statistiche della formazione contano le partite in cui <b>tutti</b> questi giocatori erano nella stessa squadra (anche con altri compagni).</p>
        <div class="form-error mt" id="lf-err" hidden></div>`,
      footer: `<button type="button" class="btn btn-ghost" data-close>Annulla</button><button type="button" class="btn btn-primary" id="lf-save">${UI.icon('check')} Salva formazione</button>`,
      onMount(el, api) {
        const err = U.$('#lf-err', el);
        U.$('#lf-list', el).addEventListener('change', e => {
          if (e.target.checked) sel.add(e.target.value); else sel.delete(e.target.value);
          U.$('#lf-count', el).textContent = sel.size;
        });
        U.$('#lf-q', el).addEventListener('input', e => {
          const q = U.normName(e.target.value);
          U.$$('.check-item', el).forEach(i => { i.hidden = q && !i.dataset.name.includes(q); });
        });
        U.$('#lf-save', el).addEventListener('click', () => {
          const name = U.$('#lf-name', el).value.trim();
          const fail = m => { err.textContent = m; err.hidden = false; };
          if (!name) return fail('Il nome è obbligatorio.');
          if (sel.size < 2) return fail('Seleziona almeno 2 giocatori.');
          if (Store.db.lineups.some(x => x.id !== (l && l.id) && U.normName(x.name) === U.normName(name))) return fail('Esiste già una formazione con questo nome.');
          if (D.saveLineup({ id: l ? l.id : undefined, name, playerIds: [...sel] })) {
            api.close();
            UI.toast('Formazione salvata.', 'ok');
            BS.App.refresh();
          }
        });
      }
    });
  }

  BS.Views.lineups = {
    title: 'Formazioni',
    render() {
      const db = Store.db;
      const head = UI.pageHead({
        kicker: 'Il gruppo',
        title: 'Formazioni ricorrenti',
        sub: 'Salva le squadre che si ripetono per richiamarle al volo e seguirne il rendimento. Le combinazioni non salvate non generano statistiche collettive.',
        actions: `<button class="btn btn-primary admin-only" id="lf-new">${UI.icon('plus')} Nuova formazione</button>`
      });
      if (!db.lineups.length) {
        return head + UI.card({ body: UI.empty({ icon: 'shield', title: 'Nessuna formazione salvata', text: 'Creane una qui oppure, mentre registri una partita, usa "Salva come formazione" sotto una squadra.', action: `<button class="btn btn-primary admin-only" id="lf-new2">${UI.icon('plus')} Crea formazione</button>` }) });
      }
      const ms = db.matches;
      const items = db.lineups.slice().sort((a, b) => a.name.localeCompare(b.name, 'it')).map(l => {
        const st = S.lineupStats(db, l, ms);
        const last = st.list.slice(-5).map(x => x.res);
        return `<div class="item">
          <div class="avatars">${l.playerIds.slice(0, 6).map(id => UI.avatar(D.player(id), 'md')).join('')}${l.playerIds.length > 6 ? `<span class="avatar avatar-md avatar-guest">+${l.playerIds.length - 6}</span>` : ''}</div>
          <div class="item-main">
            <div class="item-title">${esc(l.name)} ${l.demo ? '<span class="tag tag-demo">Demo</span>' : ''}</div>
            <div class="item-sub">${l.playerIds.map(id => '<a class="plink" href="#/giocatore/' + id + '">' + esc(D.short(D.player(id))) + '</a>').join(', ')}</div>
            ${last.length ? `<div style="margin-top:8px">${UI.formStrip(last)}</div>` : ''}
          </div>
          <div class="item-stats">
            <div class="mini-stat"><b>${st.n}</b><span>Insieme</span></div>
            <div class="mini-stat"><b style="color:var(--win)">${st.w}</b><span>V</span></div>
            <div class="mini-stat"><b>${st.d}</b><span>P</span></div>
            <div class="mini-stat"><b style="color:var(--loss)">${st.l}</b><span>S</span></div>
            <div class="mini-stat"><b>${st.gf}</b><span>GF</span></div>
            <div class="mini-stat"><b>${st.ga}</b><span>GS</span></div>
            <div class="mini-stat"><b>${st.n ? U.pct((st.w / st.n) * 100) : '—'}</b><span>Win</span></div>
          </div>
          <div class="item-actions admin-only">
            <a class="btn btn-sm" href="#/nuova-partita?lineup=${l.id}&team=A" title="Usa in una nuova partita">${UI.icon('plus')} Usa</a>
            <button class="icon-btn" data-edit="${l.id}" aria-label="Modifica">${UI.icon('edit')}</button>
            <button class="icon-btn danger" data-del="${l.id}" aria-label="Elimina">${UI.icon('trash')}</button>
          </div>
        </div>`;
      }).join('');
      return head + `<div class="item-list">${items}</div>`;
    },
    mount(root) {
      root.addEventListener('click', async e => {
        if (e.target.closest('#lf-new, #lf-new2')) return openForm();
        const ed = e.target.closest('[data-edit]');
        if (ed) return openForm(ed.dataset.edit);
        const del = e.target.closest('[data-del]');
        if (del) {
          const l = D.lineup(del.dataset.del);
          const ok = await UI.confirm({ title: 'Eliminare la formazione?', message: `<p>La formazione <b>${esc(l.name)}</b> verrà eliminata. Partite e statistiche individuali non cambiano.</p>`, confirmText: 'Elimina', danger: true });
          if (ok && D.deleteLineup(l.id)) { UI.toast('Formazione eliminata.', 'ok'); BS.App.refresh(); }
        }
      });
    }
  };
})();
