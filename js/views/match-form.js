/* BELVESTATS — Registrazione / modifica partita
   Un'unica schermata in 5 sezioni: Info · Formazioni · Risultato · Marcatori · Riepilogo */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  let F = null;        // stato del modulo
  let root = null;
  let fromDraft = false;

  const other = t => (t === 'A' ? 'B' : 'A');
  const teamLabel = t => (F.teams[t].name || 'Squadra ' + t);
  const sumGoals = t => F.teams[t].players.reduce((a, e) => a + e.goals, 0) + F.teams[t].ownGoals;
  const inMatch = pid => ['A', 'B'].find(t => F.teams[t].players.some(e => e.kind === 'p' && e.id === pid)) || null;

  function blankForm() {
    const date = U.todayISO();
    const s = D.seasonForDate(date);
    return {
      id: null, createdAt: null, date, name: '', notes: '',
      seasonId: s ? s.id : '', seasonTouched: false,
      format: Store.db.settings.defaultFormat || 5,
      score: { A: 0, B: 0 },
      teams: { A: { name: 'Squadra A', ownGoals: 0, players: [] }, B: { name: 'Squadra B', ownGoals: 0, players: [] } }
    };
  }

  function fromMatch(m) {
    return {
      id: m.id, createdAt: m.createdAt, date: m.date, name: m.name, notes: m.notes,
      seasonId: m.seasonId || '', seasonTouched: true, format: m.format,
      score: { A: m.scoreA, B: m.scoreB },
      teams: { A: U.clone(m.teamA), B: U.clone(m.teamB) }
    };
  }

  function persistDraft() { if (!F.id) Store.draft.set(F); }

  function loadLineup(lid, t) {
    const l = D.lineup(lid);
    if (!l) return;
    let added = 0, skipped = [];
    for (const pid of l.playerIds) {
      const where = inMatch(pid);
      if (where === t) continue;
      if (where) { skipped.push(D.short(D.player(pid))); continue; }
      F.teams[t].players.push({ kind: 'p', id: pid, goals: 0 });
      added++;
    }
    UI.toast(`Formazione <b>${esc(l.name)}</b>: ${added} ${U.plural(added, 'giocatore aggiunto', 'giocatori aggiunti')} a ${esc(teamLabel(t))}.` + (skipped.length ? ' Già nell\'altra squadra: ' + esc(skipped.join(', ')) + '.' : ''), skipped.length ? 'warn' : 'ok', 5000);
  }

  /* ---------- validazione ---------- */
  function validate() {
    const errs = [], warns = [];
    if (!U.isISODate(F.date)) errs.push('Inserisci la data della partita.');
    for (const t of ['A', 'B']) {
      if (!F.teams[t].players.length) errs.push(`${esc(teamLabel(t))}: aggiungi almeno un giocatore.`);
      const sum = sumGoals(t);
      if (sum !== F.score[t]) {
        const diff = F.score[t] - sum;
        errs.push(`${esc(teamLabel(t))}: i gol dei marcatori (${sum}) non coincidono con il risultato (${F.score[t]}) — ${diff > 0 ? 'mancano ' + diff : 'ce ne sono ' + -diff + ' in più'}.`);
      }
      if (F.teams[t].players.length > F.format + 3) warns.push(`${esc(teamLabel(t))} ha ${F.teams[t].players.length} giocatori per una partita a ${F.format}: controlla le formazioni.`);
    }
    if (U.normName(F.teams.A.name) && U.normName(F.teams.A.name) === U.normName(F.teams.B.name)) warns.push('Le due squadre hanno lo stesso nome.');
    const official = new Set(Store.db.players.map(p => U.normName(D.full(p))));
    ['A', 'B'].forEach(t => F.teams[t].players.forEach(e => {
      if (e.kind === 'g' && official.has(U.normName(e.name))) warns.push(`L'ospite "${esc(e.name)}" ha lo stesso nome di un giocatore registrato: se è lui, selezionalo dalla rosa.`);
    }));
    if (F.date > U.todayISO()) warns.push('La data è nel futuro.');
    return { errs, warns };
  }

  /* ---------- rendering ---------- */
  function entryRow(e, t, i) {
    const p = e.kind === 'p' ? D.player(e.id) : null;
    return `<div class="team-entry">
      ${UI.entryAvatar(e, 'sm')}
      <span class="te-name">${esc(D.entryName(e))}</span>
      ${p ? UI.roleBadge(p.role) : UI.guestTag()}
      <button type="button" class="icon-btn danger" data-act="remove" data-team="${t}" data-idx="${i}" aria-label="Rimuovi">${UI.icon('x')}</button>
    </div>`;
  }

  function teamPanel(t) {
    const team = F.teams[t];
    const lus = Store.db.lineups;
    const guestNames = [...new Set(S.guestGroups(Store.db).map(g => g.name))];
    return `<div class="team-panel ${t.toLowerCase()}">
      <div class="team-panel-head">
        <span class="team-dot ${t.toLowerCase()}"></span>
        <input class="input" data-field="teamName" data-team="${t}" value="${esc(team.name)}" maxlength="30" aria-label="Nome squadra ${t}">
        <span class="team-count">${team.players.length} ${U.plural(team.players.length, 'giocatore', 'giocatori')}</span>
      </div>
      <div class="picker">
        <label class="search-box">${UI.icon('search')}<input class="input" data-search="${t}" placeholder="Aggiungi dalla rosa…" autocomplete="off"></label>
        <div class="picker-results" id="res-${t}" hidden></div>
      </div>
      <div class="picker-tools">
        <form class="guest-add" data-guest-form="${t}">
          <input class="input" data-guest="${t}" placeholder="Ospite occasionale (nome)" maxlength="40" list="guest-names" autocomplete="off">
          <button type="submit" class="btn btn-sm">${UI.icon('plus')} Ospite</button>
        </form>
        ${lus.length ? `<select class="select" data-lineup="${t}" aria-label="Carica formazione" style="width:auto;max-width:150px">
          <option value="">Formazione…</option>${lus.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}
        </select>` : ''}
      </div>
      <datalist id="guest-names">${guestNames.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="team-list">
        ${team.players.length ? team.players.map((e, i) => entryRow(e, t, i)).join('') : '<div class="team-empty">Nessun giocatore: cerca nella rosa o aggiungi un ospite.</div>'}
      </div>
      <div class="team-foot">
        <span class="hint" style="margin:0">${team.players.filter(e => e.kind === 'g').length ? team.players.filter(e => e.kind === 'g').length + ' ospiti (non entrano nelle classifiche)' : ''}</span>
        <button type="button" class="btn btn-sm btn-ghost" data-act="save-lineup" data-team="${t}" ${team.players.filter(e => e.kind === 'p').length < 2 ? 'disabled' : ''}>${UI.icon('save')} Salva come formazione</button>
      </div>
    </div>`;
  }

  function stepper(value, act, team, extra = '', size = '') {
    return `<div class="stepper ${size}">
      <button type="button" data-act="${act}-" data-team="${team}" ${extra} aria-label="Diminuisci">${UI.icon('minus')}</button>
      <input type="number" inputmode="numeric" min="0" max="99" value="${value}" data-num="${act}" data-team="${team}" ${extra} aria-label="Valore">
      <button type="button" data-act="${act}+" data-team="${team}" ${extra} aria-label="Aumenta">${UI.icon('plus')}</button>
    </div>`;
  }

  function scorersCol(t) {
    const team = F.teams[t];
    const sum = sumGoals(t);
    const ok = sum === F.score[t];
    const rows = team.players.map((e, i) => `<div class="scorer-row">
        ${UI.entryAvatar(e, 'xs')}
        <span class="sr-name">${esc(D.entryName(e))}${e.kind === 'g' ? ' <span class="tag tag-guest">osp.</span>' : ''}</span>
        ${stepper(e.goals, 'goal', t, `data-idx="${i}"`, 'stepper-sm')}
      </div>`).join('');
    return `<div class="scorer-col">
      <h3><span class="team-dot ${t.toLowerCase()}"></span>${esc(teamLabel(t))} <span class="muted" style="margin-left:auto;font-size:14px">${F.score[t]} gol</span></h3>
      ${team.players.length ? rows : '<div class="team-empty">Aggiungi prima la formazione.</div>'}
      <div class="scorer-row og"><span class="avatar avatar-xs avatar-guest">AG</span><span class="sr-name">Autogol a favore</span>${stepper(team.ownGoals, 'og', t, '', 'stepper-sm')}</div>
      <div class="sum-bar ${ok ? 'sum-ok' : 'sum-bad'}" data-sum="${t}">${UI.icon(ok ? 'check' : 'alert')}
        ${ok ? 'Marcatori e risultato coincidono' : `Marcatori ${sum} · risultato ${F.score[t]} — ${sum < F.score[t] ? 'mancano ' + (F.score[t] - sum) + ' gol' : (sum - F.score[t]) + ' gol in più'}`}</div>
    </div>`;
  }

  function summaryInner(big) {
    const { errs, warns } = validate();
    const list = t => F.teams[t].players.map(e => `<li><span>${esc(D.entryName(e))}${e.kind === 'g' ? ' <i class="dim">(ospite)</i>' : ''}</span><span>${e.goals ? e.goals + ' gol' : ''}</span></li>`).join('') +
      (F.teams[t].ownGoals ? `<li><span class="dim">Autogol a favore</span><span>${F.teams[t].ownGoals}</span></li>` : '');
    const season = F.seasonId ? D.season(F.seasonId) : null;
    return `
      <div class="profile-meta" style="margin:0 0 16px">
        <span class="meta-chip">${UI.icon('calendar')}<b>${U.isISODate(F.date) ? U.fmtDateLong(F.date) : 'Data mancante'}</b></span>
        <span class="meta-chip">${UI.icon('pitch')} Calcio a <b>${F.format}</b></span>
        <span class="meta-chip">${UI.icon('layers')} <b>${season ? esc(season.name) : 'Nessuna stagione'}</b></span>
        ${F.name ? `<span class="meta-chip">${UI.icon('flag')} <b>${esc(F.name)}</b></span>` : ''}
      </div>
      <div class="summary-grid">
        <div class="summary-team"><h4><span class="team-dot a"></span> ${esc(teamLabel('A'))}</h4><ul>${list('A') || '<li class="dim">—</li>'}</ul></div>
        <div class="summary-score">${F.score.A}<span class="dim"> – </span>${F.score.B}</div>
        <div class="summary-team b"><h4><span class="team-dot b"></span> ${esc(teamLabel('B'))}</h4><ul>${list('B') || '<li class="dim">—</li>'}</ul></div>
      </div>
      ${F.notes && big ? `<p class="notes mt">${esc(F.notes)}</p>` : ''}
      ${errs.length || warns.length ? `<ul class="err-list mt">${errs.map(e => `<li>${UI.icon('alert')}<span>${e}</span></li>`).join('')}${warns.map(w => `<li class="warn">${UI.icon('info')}<span>${w}</span></li>`).join('')}</ul>` : `<div class="sum-bar sum-ok mt">${UI.icon('check')} Tutto pronto per il salvataggio.</div>`}`;
  }

  function formHtml() {
    const seasons = D.seasonsSorted();
    const editing = !!F.id;
    return `
      ${fromDraft && !editing ? `<div class="draft-note">${UI.icon('restore')}<span>Bozza ripristinata: stavi registrando questa partita. I dati inseriti sono stati recuperati.</span><button type="button" class="btn btn-sm" data-act="discard">Ricomincia da zero</button></div>` : ''}

      <section class="card mf-section">
        <div class="card-head"><h2><span class="mf-step">1</span>Informazioni generali</h2></div>
        <div class="card-body form-grid">
          <label class="field"><span>Data della partita *</span><input class="input" type="date" data-field="date" value="${esc(F.date)}" max="2100-12-31"></label>
          <label class="field"><span>Stagione</span>
            <select class="select" data-field="seasonId">
              <option value="">Nessuna stagione</option>
              ${seasons.map(s => `<option value="${s.id}" ${F.seasonId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </label>
          <label class="field"><span>Nome della partita (facoltativo)</span><input class="input" data-field="name" value="${esc(F.name)}" maxlength="60" placeholder="Es. Rivincita del giovedì"></label>
          <div class="field"><span>Formato</span>
            <div class="seg">${Store.FORMATS.map(n => `<button type="button" class="${F.format === n ? 'on' : ''}" data-act="format" data-v="${n}">Calcio a ${n}</button>`).join('')}</div>
          </div>
          <label class="field span-2"><span>Note</span><textarea class="textarea" data-field="notes" maxlength="1000" placeholder="Meteo, episodi, infortuni, curiosità…">${esc(F.notes)}</textarea></label>
          ${!seasons.length ? `<p class="hint span-2">Nessuna stagione creata: puoi crearle nella sezione <a class="accent" href="#/stagioni">Stagioni</a> e assegnare le partite anche in seguito.</p>` : ''}
        </div>
      </section>

      <section class="card mf-section">
        <div class="card-head"><h2><span class="mf-step">2</span>Formazioni</h2></div>
        <div class="card-body"><div class="mf-teams">${teamPanel('A')}${teamPanel('B')}</div></div>
      </section>

      <section class="card mf-section">
        <div class="card-head"><h2><span class="mf-step">3</span>Risultato finale</h2></div>
        <div class="card-body">
          <div class="score-board">
            <div class="score-team a">${esc(teamLabel('A'))}</div>
            ${stepper(F.score.A, 'score', 'A', '', 'stepper-xl')}
            <div class="score-sep">:</div>
            ${stepper(F.score.B, 'score', 'B', '', 'stepper-xl')}
            <div class="score-team b">${esc(teamLabel('B'))}</div>
          </div>
        </div>
      </section>

      <section class="card mf-section">
        <div class="card-head"><h2><span class="mf-step">4</span>Marcatori</h2>
          <button type="button" class="btn btn-sm btn-ghost" data-act="sync-score">${UI.icon('restore')} Usa la somma come risultato</button></div>
        <div class="card-body">
          <div class="scorer-cols">${scorersCol('A')}${scorersCol('B')}</div>
          <p class="hint mt">La somma dei gol di ogni squadra (marcatori + autogol a favore) deve coincidere con il risultato: in caso contrario il salvataggio è bloccato.</p>
        </div>
      </section>

      <section class="card mf-section" id="mf-summary">
        <div class="card-head"><h2><span class="mf-step">5</span>Riepilogo</h2></div>
        <div class="card-body"><div id="mf-summary-body">${summaryInner(false)}</div></div>
      </section>

      <div class="form-actions sticky-actions">
        <button type="button" class="btn" data-act="cancel">Annulla</button>
        <button type="button" class="btn btn-primary btn-lg" data-act="review" id="mf-review">${UI.icon('check')} ${editing ? 'Rivedi e salva modifiche' : 'Rivedi e salva partita'}</button>
      </div>`;
  }

  function draw(focusSel) {
    const host = U.$('#mf', root);
    if (!host) return;
    host.innerHTML = formHtml();
    persistDraft();
    if (focusSel && window.matchMedia('(pointer:fine)').matches) { const f = U.$(focusSel, host); if (f) f.focus(); }
  }

  function updateScoreLabels() {
    const h = U.$$('.scorer-col h3 .muted', root);
    ['A', 'B'].forEach((t, i) => { if (h[i]) h[i].textContent = F.score[t] + ' gol'; });
  }

  function refreshLive() {
    persistDraft();
    const body = U.$('#mf-summary-body', root);
    if (body) body.innerHTML = summaryInner(false);
    ['A', 'B'].forEach(t => {
      const bar = U.$(`[data-sum="${t}"]`, root);
      if (!bar) return;
      const sum = sumGoals(t), ok = sum === F.score[t];
      bar.className = 'sum-bar ' + (ok ? 'sum-ok' : 'sum-bad');
      bar.innerHTML = UI.icon(ok ? 'check' : 'alert') + (ok ? 'Marcatori e risultato coincidono' : `Marcatori ${sum} · risultato ${F.score[t]} — ${sum < F.score[t] ? 'mancano ' + (F.score[t] - sum) + ' gol' : (sum - F.score[t]) + ' gol in più'}`);
    });
  }

  function pickerResults(t, query) {
    const q = U.normName(query);
    const avail = D.playersSorted().filter(p => !inMatch(p.id))
      .filter(p => !q || U.normName([p.firstName, p.lastName, p.nickname, p.number].join(' ')).includes(q));
    if (!Store.db.players.length) return '<div class="picker-empty">La rosa è vuota. <a class="accent" href="#" data-act="new-player-inline">Registra un giocatore</a> o aggiungi un ospite.</div>';
    if (!avail.length) return '<div class="picker-empty">Nessun giocatore disponibile' + (q ? ' per "' + esc(query) + '"' : '') + '.</div>';
    return avail.slice(0, 40).map(p => `<button type="button" class="picker-item" data-act="add" data-team="${t}" data-id="${p.id}">
      ${UI.avatar(p, 'sm')}<span class="pi-name">${esc(D.full(p))}${p.nickname ? ' <span class="muted">“' + esc(p.nickname) + '”</span>' : ''}</span>${UI.roleBadge(p.role)}</button>`).join('');
  }

  async function review() {
    const { errs } = validate();
    if (errs.length) {
      UI.toast('Correggi gli errori evidenziati nel riepilogo prima di salvare.', 'err');
      U.$('#mf-summary', root).scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    UI.openModal({
      title: F.id ? 'Conferma modifiche' : 'Conferma partita',
      size: 'lg',
      body: summaryInner(true),
      footer: `<button type="button" class="btn" data-close>${UI.icon('back')} Torna a correggere</button><button type="button" class="btn btn-primary" id="mf-confirm">${UI.icon('check')} Conferma e salva</button>`,
      onMount(el, api) {
        U.$('#mf-confirm', el).addEventListener('click', () => {
          const now = new Date().toISOString();
          const match = {
            id: F.id || U.uid('m'),
            date: F.date,
            name: F.name.trim(),
            notes: F.notes.trim(),
            seasonId: F.seasonId || null,
            format: F.format,
            scoreA: F.score.A,
            scoreB: F.score.B,
            teamA: { name: F.teams.A.name.trim() || 'Squadra A', ownGoals: F.teams.A.ownGoals, players: F.teams.A.players },
            teamB: { name: F.teams.B.name.trim() || 'Squadra B', ownGoals: F.teams.B.ownGoals, players: F.teams.B.players },
            createdAt: F.createdAt || now,
            updatedAt: now,
            demo: F.id ? !!(D.match(F.id) || {}).demo : false
          };
          if (!D.saveMatch(match)) return;
          const wasEdit = !!F.id;
          if (!wasEdit) Store.draft.clear();
          F = null;
          api.close();
          UI.toast(wasEdit ? 'Partita aggiornata: statistiche ricalcolate.' : 'Partita registrata! Statistiche aggiornate.', 'ok');
          BS.App.refreshChrome();
          BS.App.go('#/partita/' + match.id);
        });
      }
    });
  }

  BS.Views.matchForm = {
    adminOnly: true,
    title: p => (p.id ? 'Modifica partita' : 'Nuova partita'),
    render(params, query) {
      fromDraft = false;
      if (params.id) {
        const m = D.match(params.id);
        if (!m) return UI.empty({ icon: 'alert', title: 'Partita non trovata', action: '<a class="btn btn-primary" href="#/partite">Storico partite</a>' });
        if (!F || F.id !== m.id) F = fromMatch(m);
      } else {
        if (!F || F.id) {
          const draft = Store.draft.get();
          if (draft && draft.teams && !draft.id) { F = draft; fromDraft = (draft.teams.A.players.length + draft.teams.B.players.length) > 0; }
          else F = blankForm();
        }
        if (query.lineup) {
          loadLineup(query.lineup, query.team === 'B' ? 'B' : 'A');
          history.replaceState(null, '', '#/nuova-partita');
        }
      }
      return UI.pageHead({
        kicker: params.id ? 'Modifica' : 'Matchday',
        title: params.id ? 'Modifica partita' : 'Nuova partita',
        sub: params.id ? 'Al salvataggio tutte le statistiche verranno ricalcolate.' : 'Compila le sezioni nell\'ordine: la bozza viene salvata automaticamente.',
        back: params.id ? '#/partita/' + params.id : ''
      }) + '<div id="mf"></div>';
    },
    mount(r, params) {
      root = r;
      if (params.id && !D.match(params.id)) return;
      draw();

      root.addEventListener('click', async e => {
        const b = e.target.closest('[data-act]');
        if (!b || !root.contains(b)) return;
        const act = b.dataset.act, t = b.dataset.team, i = +b.dataset.idx;
        const clamp = v => Math.max(0, Math.min(99, v));
        switch (act) {
          case 'add':
            F.teams[t].players.push({ kind: 'p', id: b.dataset.id, goals: 0 });
            draw(`[data-search="${t}"]`);
            return;
          case 'remove':
            F.teams[t].players.splice(i, 1);
            draw();
            return;
          case 'goal+': case 'goal-':
            F.teams[t].players[i].goals = clamp(F.teams[t].players[i].goals + (act === 'goal+' ? 1 : -1));
            break;
          case 'og+': case 'og-':
            F.teams[t].ownGoals = clamp(F.teams[t].ownGoals + (act === 'og+' ? 1 : -1));
            break;
          case 'score+': case 'score-':
            F.score[t] = clamp(F.score[t] + (act === 'score+' ? 1 : -1));
            break;
          case 'format':
            F.format = +b.dataset.v;
            draw();
            return;
          case 'sync-score':
            F.score.A = sumGoals('A');
            F.score.B = sumGoals('B');
            draw();
            UI.toast('Risultato impostato dalla somma dei marcatori: ' + F.score.A + '–' + F.score.B + '.', 'info');
            return;
          case 'save-lineup': {
            const ids = F.teams[t].players.filter(x => x.kind === 'p').map(x => x.id);
            const hasGuests = F.teams[t].players.some(x => x.kind === 'g');
            const name = await UI.prompt({ title: 'Salva formazione ricorrente', label: 'Nome della formazione', placeholder: 'Es. I soliti del giovedì', hint: ids.length + ' giocatori della rosa.' + (hasGuests ? ' Gli ospiti non vengono salvati nelle formazioni.' : '') });
            if (!name) return;
            const dup = Store.db.lineups.find(l => U.normName(l.name) === U.normName(name));
            if (dup) { UI.toast('Esiste già una formazione chiamata "' + esc(name) + '".', 'err'); return; }
            if (D.saveLineup({ name, playerIds: ids })) { UI.toast('Formazione <b>' + esc(name) + '</b> salvata.', 'ok'); draw(); }
            return;
          }
          case 'review':
            review();
            return;
          case 'cancel': {
            if (F.id) { BS.App.go('#/partita/' + F.id); F = null; return; }
            const has = F.teams.A.players.length + F.teams.B.players.length > 0;
            if (has) {
              const ok = await UI.confirm({ title: 'Annullare la registrazione?', message: 'La bozza della partita verrà eliminata.', confirmText: 'Elimina bozza', danger: true });
              if (!ok) return;
            }
            Store.draft.clear();
            F = null;
            BS.App.go('#/');
            return;
          }
          case 'discard':
            Store.draft.clear();
            F = blankForm();
            fromDraft = false;
            draw();
            return;
          case 'new-player-inline':
            e.preventDefault();
            BS.PlayerForm.open();
            return;
          default:
            return;
        }
        // aggiornamento dei contatori senza ridisegnare tutto
        const input = b.parentElement.querySelector('input');
        if (input) input.value = act.startsWith('goal') ? F.teams[t].players[i].goals : act.startsWith('og') ? F.teams[t].ownGoals : F.score[t];
        updateScoreLabels();
        refreshLive();
      });

      root.addEventListener('input', e => {
        const el = e.target;
        if (el.dataset.field) {
          const f = el.dataset.field;
          if (f === 'teamName') {
            F.teams[el.dataset.team].name = el.value;
            U.$$(`.score-team.${el.dataset.team.toLowerCase()}`, root).forEach(x => { x.textContent = el.value || 'Squadra ' + el.dataset.team; });
          } else if (f === 'date') {
            F.date = el.value;
            if (!F.seasonTouched && U.isISODate(F.date)) {
              const s = D.seasonForDate(F.date);
              F.seasonId = s ? s.id : '';
              const sel = U.$('[data-field="seasonId"]', root);
              if (sel) sel.value = F.seasonId;
            }
          } else if (f === 'seasonId') {
            F.seasonId = el.value;
            F.seasonTouched = true;
          } else {
            F[f] = el.value;
          }
          refreshLive();
        } else if (el.dataset.num) {
          const v = Math.max(0, Math.min(99, U.int(el.value, 0)));
          const t = el.dataset.team;
          if (el.dataset.num === 'goal') F.teams[t].players[+el.dataset.idx].goals = v;
          else if (el.dataset.num === 'og') F.teams[t].ownGoals = v;
          else F.score[t] = v;
          updateScoreLabels();
          refreshLive();
        } else if (el.dataset.search) {
          const t = el.dataset.search;
          const res = U.$('#res-' + t, root);
          res.innerHTML = pickerResults(t, el.value);
          res.hidden = false;
        }
      });

      root.addEventListener('change', e => {
        const el = e.target;
        if (el.dataset.lineup && el.value) {
          loadLineup(el.value, el.dataset.lineup);
          draw();
        } else if (el.dataset.num) {
          el.value = Math.max(0, Math.min(99, U.int(el.value, 0)));
        }
      });

      root.addEventListener('focusin', e => {
        const el = e.target;
        U.$$('.picker-results', root).forEach(r => { if (!r.parentElement.contains(el)) r.hidden = true; });
        if (el.dataset && el.dataset.search) {
          const res = U.$('#res-' + el.dataset.search, root);
          res.innerHTML = pickerResults(el.dataset.search, el.value);
          res.hidden = false;
        }
        if (el.dataset && el.dataset.num) el.select();
      });

      root.addEventListener('keydown', e => {
        const el = e.target;
        if (el.dataset && el.dataset.search && e.key === 'Enter') {
          e.preventDefault();
          const first = U.$('#res-' + el.dataset.search + ' .picker-item', root);
          if (first) first.click();
        }
        if (el.dataset && el.dataset.search && e.key === 'Escape') U.$('#res-' + el.dataset.search, root).hidden = true;
      });

      root.addEventListener('submit', e => {
        const form = e.target.closest('[data-guest-form]');
        if (!form) return;
        e.preventDefault();
        const t = form.dataset.guestForm;
        const input = form.querySelector('input');
        const name = input.value.trim().replace(/\s+/g, ' ');
        if (!name) { input.classList.add('invalid'); input.focus(); return; }
        const dupe = ['A', 'B'].some(x => F.teams[x].players.some(g => g.kind === 'g' && U.normName(g.name) === U.normName(name)));
        if (dupe) { UI.toast('L\'ospite "' + esc(name) + '" è già in formazione.', 'err'); return; }
        F.teams[t].players.push({ kind: 'g', gid: U.uid('g'), name, goals: 0 });
        draw(`[data-guest="${t}"]`);
      });

      this._outside = e => {
        if (!root) return;
        U.$$('.picker-results', root).forEach(r => {
          if (!r.hidden && !r.parentElement.contains(e.target)) r.hidden = true;
        });
      };
      document.addEventListener('mousedown', this._outside);
      document.addEventListener('touchstart', this._outside, { passive: true });
    },
    unmount() {
      if (this._outside) {
        document.removeEventListener('mousedown', this._outside);
        document.removeEventListener('touchstart', this._outside);
      }
      // Una modifica abbandonata non resta in memoria
      if (F && F.id) F = null;
      root = null;
    }
  };
})();
