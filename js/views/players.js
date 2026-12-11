/* BELVESTATS — Giocatori (elenco + modulo) */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  const state = { q: '', role: '', sort: 'name' };
  const SORTS = {
    name: { label: 'Nome', fn: (a, b) => D.full(a.p).localeCompare(D.full(b.p), 'it') },
    goals: { label: 'Gol', fn: (a, b) => b.s.goals - a.s.goals || b.s.apps - a.s.apps },
    apps: { label: 'Presenze', fn: (a, b) => b.s.apps - a.s.apps || b.s.goals - a.s.goals },
    w: { label: 'Vittorie', fn: (a, b) => b.s.w - a.s.w || b.s.winRate - a.s.winRate },
    avg: { label: 'Media gol', fn: (a, b) => b.s.avg - a.s.avg || b.s.apps - a.s.apps },
    winRate: { label: 'Win rate', fn: (a, b) => b.s.winRate - a.s.winRate || b.s.apps - a.s.apps },
    rating: { label: 'Valutazione', fn: (a, b) => (b.p.rating || 0) - (a.p.rating || 0) },
    number: { label: 'Numero di maglia', fn: (a, b) => (a.p.number ?? 999) - (b.p.number ?? 999) }
  };

  function gridHtml() {
    const db = Store.db;
    const table = S.playerTable(db, db.matches);
    const q = U.normName(state.q);
    let rows = db.players.map(p => ({ p, s: table.get(p.id) }));
    if (q) rows = rows.filter(({ p }) => U.normName([p.firstName, p.lastName, p.nickname].join(' ')).includes(q));
    if (state.role) rows = rows.filter(({ p }) => p.role === state.role);
    rows.sort(SORTS[state.sort].fn);
    if (!rows.length) {
      return UI.empty({ icon: 'search', title: 'Nessun risultato', text: 'Nessun giocatore corrisponde alla ricerca o al filtro selezionato.' });
    }
    return `<div class="fut-grid">${rows.map(r => UI.futCard(r.p, r.s)).join('')}</div>
      <p class="hint mt">${rows.length} ${U.plural(rows.length, 'giocatore', 'giocatori')} · statistiche all-time</p>`;
  }

  BS.Views.players = {
    title: 'Giocatori',
    render() {
      const db = Store.db;
      const head = UI.pageHead({
        kicker: 'La rosa',
        title: 'Giocatori',
        sub: 'Tutti i giocatori ufficiali del Belvedere. Clicca una card per aprire il profilo completo.',
        actions: `<button class="btn btn-primary admin-only" data-action="new-player">${UI.icon('userPlus')} Nuovo giocatore</button>`
      });
      if (!db.players.length) {
        return head + UI.card({ body: UI.empty({ icon: 'users', title: 'La rosa è vuota', text: 'Registra i giocatori del gruppo: servono nome, ruolo e, se vuoi, numero, soprannome e foto.', action: `<button class="btn btn-primary admin-only" data-action="new-player">${UI.icon('userPlus')} Registra il primo giocatore</button>` }) });
      }
      return head + `
        <div class="toolbar">
          <label class="search-box">${UI.icon('search')}<input class="input" id="pl-q" type="search" placeholder="Cerca per nome, cognome o soprannome…" value="${esc(state.q)}" autocomplete="off"></label>
          <select class="select" id="pl-sort" aria-label="Ordina per">
            ${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${state.sort === k ? 'selected' : ''}>Ordina: ${v.label}</option>`).join('')}
          </select>
        </div>
        <div class="chips" style="margin:-6px 0 20px">
          <button class="chip ${!state.role ? 'on' : ''}" data-role="">Tutti</button>
          ${Store.ROLES.map(r => `<button class="chip ${state.role === r ? 'on' : ''}" data-role="${r}">${UI.ROLE_LABEL[r]}</button>`).join('')}
        </div>
        <div id="pl-grid">${gridHtml()}</div>`;
    },
    mount(root) {
      const grid = U.$('#pl-grid', root);
      if (!grid) return;
      const q = U.$('#pl-q', root);
      q.addEventListener('input', U.debounce(() => { state.q = q.value; grid.innerHTML = gridHtml(); }, 120));
      U.$('#pl-sort', root).addEventListener('change', e => { state.sort = e.target.value; grid.innerHTML = gridHtml(); });
      U.$$('[data-role]', root).forEach(b => b.addEventListener('click', () => {
        state.role = b.dataset.role;
        U.$$('[data-role]', root).forEach(x => x.classList.toggle('on', x === b));
        grid.innerHTML = gridHtml();
      }));
    }
  };

  /* ---------- Modulo giocatore ---------- */
  BS.PlayerForm = {
    open(id) {
      const p = id ? D.player(id) : null;
      if (id && !p) { UI.toast('Giocatore non trovato.', 'err'); return; }
      let photo = p ? p.photo : null;
      const v = (k, d = '') => (p && p[k] != null ? esc(p[k]) : d);
      const role = p ? p.role : 'CEN';

      UI.openModal({
        title: p ? 'Modifica giocatore' : 'Nuovo giocatore',
        size: 'md',
        body: `
          <form id="pf" class="form-grid" novalidate autocomplete="off">
            <div class="photo-field">
              <div id="pf-prev"></div>
              <div>
                <div class="photo-btns">
                  <label class="btn btn-sm">${UI.icon('image')} ${photo ? 'Cambia foto' : 'Carica foto'}<input type="file" accept="image/*" id="pf-photo" hidden></label>
                  <button type="button" class="btn btn-sm btn-ghost" id="pf-rm" ${photo ? '' : 'hidden'}>Rimuovi</button>
                </div>
                <p class="hint">Facoltativa. Viene ritagliata e compressa (≈15 KB). Senza foto compare un avatar con le iniziali.</p>
              </div>
            </div>
            <label class="field"><span>Nome *</span><input class="input" name="firstName" maxlength="40" value="${v('firstName')}" required autofocus></label>
            <label class="field"><span>Cognome</span><input class="input" name="lastName" maxlength="40" value="${v('lastName')}"></label>
            <label class="field"><span>Soprannome</span><input class="input" name="nickname" maxlength="30" value="${v('nickname')}" placeholder="Es. Ciccio"></label>
            <label class="field"><span>Numero di maglia</span><input class="input" name="number" type="number" inputmode="numeric" min="0" max="99" value="${v('number')}" placeholder="0–99"></label>
            <div class="field span-2"><span>Ruolo</span>
              <div class="seg" role="radiogroup">
                ${Store.ROLES.map(r => `<label class="seg-opt"><input type="radio" name="role" value="${r}" ${role === r ? 'checked' : ''}><span>${UI.ROLE_LABEL[r]}</span></label>`).join('')}
              </div>
            </div>
            <label class="field"><span>Valutazione complessiva (facoltativa)</span><input class="input" name="rating" type="number" inputmode="numeric" min="1" max="99" value="${v('rating')}" placeholder="1–99"></label>
            <div class="form-error span-2" id="pf-err" hidden></div>
          </form>`,
        footer: `<button type="button" class="btn btn-ghost" data-close>Annulla</button><button type="button" class="btn btn-primary" id="pf-save">${UI.icon('check')} ${p ? 'Salva modifiche' : 'Registra giocatore'}</button>`,
        onMount(el, api) {
          const form = U.$('#pf', el);
          const prev = U.$('#pf-prev', el);
          const err = U.$('#pf-err', el);
          const rm = U.$('#pf-rm', el);
          const drawPrev = () => {
            const fd = new FormData(form);
            prev.innerHTML = UI.avatar({ id: p ? p.id : 'new', firstName: fd.get('firstName') || '?', lastName: fd.get('lastName'), nickname: fd.get('nickname'), photo }, 'xl');
            rm.hidden = !photo;
          };
          drawPrev();
          form.addEventListener('input', e => { if (['firstName', 'lastName'].includes(e.target.name) && !photo) drawPrev(); });
          U.$('#pf-photo', el).addEventListener('change', async e => {
            const f = e.target.files[0];
            if (!f) return;
            try {
              photo = await U.resizeImage(f);
              drawPrev();
            } catch (ex) { UI.toast(ex.message, 'err'); }
            e.target.value = '';
          });
          rm.addEventListener('click', () => { photo = null; drawPrev(); });
          form.addEventListener('submit', e => { e.preventDefault(); save(); });
          form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); save(); } });
          U.$('#pf-save', el).addEventListener('click', save);

          function fail(msg, field) {
            err.textContent = msg;
            err.hidden = false;
            if (field) { const f = form.elements[field]; f.classList.add('invalid'); f.focus(); }
          }

          function save() {
            U.$$('.invalid', form).forEach(x => x.classList.remove('invalid'));
            err.hidden = true;
            const fd = new FormData(form);
            const firstName = String(fd.get('firstName') || '').trim();
            const lastName = String(fd.get('lastName') || '').trim();
            const nickname = String(fd.get('nickname') || '').trim();
            const numberRaw = String(fd.get('number') || '').trim();
            const ratingRaw = String(fd.get('rating') || '').trim();
            if (!firstName) return fail('Il nome è obbligatorio.', 'firstName');
            let number = null, rating = null;
            if (numberRaw !== '') {
              number = Number(numberRaw);
              if (!Number.isInteger(number) || number < 0 || number > 99) return fail('Il numero di maglia deve essere tra 0 e 99.', 'number');
            }
            if (ratingRaw !== '') {
              rating = Number(ratingRaw);
              if (!Number.isInteger(rating) || rating < 1 || rating > 99) return fail('La valutazione deve essere un numero intero tra 1 e 99.', 'rating');
            }
            const key = U.normName(firstName + ' ' + lastName + ' ' + nickname);
            const dup = Store.db.players.find(x => x.id !== (p && p.id) && U.normName(x.firstName + ' ' + x.lastName + ' ' + x.nickname) === key);
            if (dup) return fail('Esiste già un giocatore con lo stesso nome, cognome e soprannome.', 'firstName');
            const sameNum = number != null && Store.db.players.find(x => x.id !== (p && p.id) && x.number === number);

            const saved = D.savePlayer({ id: p ? p.id : undefined, firstName, lastName, nickname, number, role: fd.get('role') || 'CEN', rating, photo });
            if (!saved) return;
            api.close();
            UI.toast(p ? 'Profilo aggiornato.' : '<b>' + esc(D.short(saved)) + '</b> è entrato in rosa.', 'ok');
            if (sameNum) UI.toast('Nota: anche ' + esc(D.short(sameNum)) + ' usa il numero ' + number + '.', 'warn', 5000);
            BS.App.refreshChrome();
            BS.App.refresh();
          }
        }
      });
    },

    async remove(id) {
      const p = D.player(id);
      if (!p) return;
      const apps = S.history(Store.db, id, Store.db.matches).length;
      const ok = await UI.confirm({
        title: 'Eliminare il giocatore?',
        message: `<p>Stai per eliminare <b>${esc(D.full(p))}</b> dalla rosa.</p>` +
          (apps ? `<p>Ha ${apps} ${U.plural(apps, 'presenza', 'presenze')}: nelle partite resterà come <b>ospite</b> con il suo nome, così risultati e marcatori restano corretti. Potrai riconvertirlo dalla sezione Ospiti.</p>` : '') +
          '<p>Verranno rimossi anche i suoi premi manuali e le formazioni salvate in cui compare (se restano con meno di 2 giocatori).</p>',
        confirmText: 'Elimina giocatore',
        danger: true
      });
      if (!ok) return;
      if (D.deletePlayer(id)) {
        UI.toast('Giocatore eliminato.', 'ok');
        BS.App.refreshChrome();
        BS.App.go('#/giocatori');
      }
    }
  };
})();
