/* BELVESTATS — Ospiti occasionali e conversione in giocatori ufficiali */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  function openConvert(key) {
    const g = S.guestGroups(Store.db).find(x => x.key === key);
    if (!g) return;
    const parts = g.name.split(' ');
    const players = D.playersSorted();
    UI.openModal({
      title: 'Converti in giocatore ufficiale',
      size: 'md',
      body: `
        <p class="confirm-msg">Le presenze selezionate di <b>${esc(g.name)}</b> verranno <b>spostate</b> (non copiate) sul profilo scelto: gol, risultati e presenze contano una volta sola.</p>
        <div class="seg mt" id="cv-mode">
          <button type="button" class="on" data-mode="new">Nuovo giocatore</button>
          <button type="button" data-mode="existing" ${players.length ? '' : 'disabled'}>Giocatore esistente</button>
        </div>
        <div id="cv-new" class="form-grid mt">
          <label class="field"><span>Nome *</span><input class="input" id="cv-first" value="${esc(parts[0] || '')}" maxlength="40"></label>
          <label class="field"><span>Cognome</span><input class="input" id="cv-last" value="${esc(parts.slice(1).join(' '))}" maxlength="40"></label>
          <div class="field span-2"><span>Ruolo</span><div class="seg">${Store.ROLES.map(r => `<label class="seg-opt"><input type="radio" name="cv-role" value="${r}" ${r === 'CEN' ? 'checked' : ''}><span>${UI.ROLE_LABEL[r]}</span></label>`).join('')}</div></div>
          <p class="hint span-2">Numero, soprannome e foto potrai aggiungerli dal profilo.</p>
        </div>
        <div id="cv-existing" class="mt" hidden>
          <label class="field"><span>Giocatore della rosa</span><select class="select" id="cv-player"><option value="">Seleziona…</option>${players.map(p => `<option value="${p.id}">${esc(D.full(p))}${p.nickname ? ' (' + esc(p.nickname) + ')' : ''}</option>`).join('')}</select></label>
        </div>
        <div class="field mt"><span>Partite da trasferire</span>
          <div class="check-list" id="cv-list">
            ${g.entries.map((e, i) => {
              const m = D.match(e.matchId);
              return `<label class="check-item" data-i="${i}"><input type="checkbox" checked value="${i}"><span class="ci-name">${U.fmtDate(e.date)} · ${esc(D.teamName(m, e.side))} <small>${m.scoreA}–${m.scoreB} · ${e.goals} gol</small></span>${UI.resBadge(e.res)}</label>`;
            }).join('')}
          </div>
          <p class="hint" id="cv-conflict" hidden></p>
        </div>
        <div class="form-error mt" id="cv-err" hidden></div>`,
      footer: `<button type="button" class="btn btn-ghost" data-close>Annulla</button><button type="button" class="btn btn-primary" id="cv-go">${UI.icon('swap')} Converti</button>`,
      onMount(el, api) {
        let mode = 'new';
        const err = U.$('#cv-err', el);
        const refreshConflicts = () => {
          const pid = mode === 'existing' ? U.$('#cv-player', el).value : '';
          const conflicts = new Set(D.guestConflicts(g.entries, pid));
          let n = 0;
          U.$$('#cv-list .check-item', el).forEach(item => {
            const e = g.entries[+item.dataset.i];
            const box = item.querySelector('input');
            const bad = conflicts.has(e.matchId);
            item.classList.toggle('disabled', bad);
            box.disabled = bad;
            if (bad) { box.checked = false; n++; }
          });
          const c = U.$('#cv-conflict', el);
          c.hidden = !n;
          c.textContent = n ? n + ' partite escluse: il giocatore scelto era già in campo in quelle partite (evita duplicazioni).' : '';
        };
        U.$$('#cv-mode [data-mode]', el).forEach(b => b.addEventListener('click', () => {
          mode = b.dataset.mode;
          U.$$('#cv-mode [data-mode]', el).forEach(x => x.classList.toggle('on', x === b));
          U.$('#cv-new', el).hidden = mode !== 'new';
          U.$('#cv-existing', el).hidden = mode !== 'existing';
          U.$$('#cv-list input', el).forEach(x => { x.disabled = false; });
          refreshConflicts();
        }));
        U.$('#cv-player', el).addEventListener('change', refreshConflicts);

        U.$('#cv-go', el).addEventListener('click', () => {
          const fail = m => { err.textContent = m; err.hidden = false; };
          const chosen = U.$$('#cv-list input:checked', el).map(x => g.entries[+x.value]);
          if (!chosen.length) return fail('Seleziona almeno una partita da trasferire.');
          let pid;
          if (mode === 'new') {
            const firstName = U.$('#cv-first', el).value.trim();
            const lastName = U.$('#cv-last', el).value.trim();
            if (!firstName) return fail('Il nome è obbligatorio.');
            if (Store.db.players.some(p => U.normName(D.full(p)) === U.normName(firstName + ' ' + lastName) && !p.nickname)) return fail('Esiste già un giocatore con questo nome: scegli "Giocatore esistente".');
            const role = (U.$('input[name="cv-role"]:checked', el) || {}).value || 'CEN';
            const p = D.savePlayer({ firstName, lastName, nickname: '', number: null, role, rating: null, photo: null });
            if (!p) return;
            pid = p.id;
          } else {
            pid = U.$('#cv-player', el).value;
            if (!pid) return fail('Seleziona il giocatore di destinazione.');
          }
          const n = D.convertGuests(chosen.map(e => ({ matchId: e.matchId, gid: e.gid })), pid);
          if (n < 0) return;
          api.close();
          UI.toast(`<b>${esc(g.name)}</b> convertito: ${n} ${U.plural(n, 'presenza trasferita', 'presenze trasferite')} a ${esc(D.short(D.player(pid)))}.`, 'ok', 5000);
          BS.App.refreshChrome();
          BS.App.go('#/giocatore/' + pid);
        });
      }
    });
  }

  BS.Views.guests = {
    title: 'Ospiti',
    render() {
      const groups = S.guestGroups(Store.db);
      const head = UI.pageHead({
        kicker: 'Fuori rosa',
        title: 'Ospiti occasionali',
        sub: 'Chi ha giocato senza essere in rosa. Nome e gol restano nelle partite, ma non entrano nelle classifiche finché non vengono convertiti in giocatori ufficiali.'
      });
      if (!groups.length) return head + UI.card({ body: UI.empty({ icon: 'guest', title: 'Nessun ospite', text: 'Quando registri una partita puoi aggiungere ospiti occasionali in ogni squadra: compariranno qui.' }) });
      return head + `
        <div class="callout" style="margin-bottom:18px">${UI.icon('info')}<div>Gli ospiti sono raggruppati per nome (maiuscole e spazi non contano). Per unire grafie diverse dello stesso amico, convertile tutte nello <b>stesso</b> giocatore.</div></div>
        <div class="item-list">${groups.map(g => `
          <div class="item">
            ${UI.guestAvatar(g.name, 'lg')}
            <div class="item-main">
              <div class="item-title">${esc(g.name)} ${UI.guestTag()}</div>
              <div class="item-sub">Ultima presenza: ${U.fmtDate(g.entries[g.entries.length - 1].date)}</div>
              <div style="margin-top:8px">${UI.formStrip(g.entries.slice(-8).map(e => e.res))}</div>
            </div>
            <div class="item-stats">
              <div class="mini-stat"><b>${g.entries.length}</b><span>Pres.</span></div>
              <div class="mini-stat"><b>${g.goals}</b><span>Gol</span></div>
              <div class="mini-stat"><b style="color:var(--win)">${g.w}</b><span>V</span></div>
              <div class="mini-stat"><b>${g.d}</b><span>P</span></div>
              <div class="mini-stat"><b style="color:var(--loss)">${g.l}</b><span>S</span></div>
            </div>
            <button class="btn btn-sm btn-primary admin-only" data-convert="${esc(g.key)}">${UI.icon('swap')} Converti</button>
          </div>`).join('')}</div>`;
    },
    mount(root) {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-convert]');
        if (b) openConvert(b.dataset.convert);
      });
    }
  };
})();
