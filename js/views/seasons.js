/* BELVESTATS — Stagioni */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  function openForm(id) {
    const s = id ? D.season(id) : null;
    const y = new Date().getFullYear();
    UI.openModal({
      title: s ? 'Modifica stagione' : 'Nuova stagione',
      size: 'sm',
      body: `<form id="sf" class="form-grid" novalidate>
        <label class="field span-2"><span>Nome *</span><input class="input" name="name" maxlength="60" value="${s ? esc(s.name) : ''}" placeholder="Es. Stagione ${y}/${String(y + 1).slice(2)}" autofocus></label>
        <label class="field"><span>Inizio *</span><input class="input" type="date" name="startDate" value="${s ? s.startDate : U.todayISO()}"></label>
        <label class="field"><span>Fine (facoltativa)</span><input class="input" type="date" name="endDate" value="${s && s.endDate ? s.endDate : ''}"></label>
        <p class="hint span-2">Le nuove partite vengono assegnate automaticamente alla stagione che contiene la loro data. Senza data di fine la stagione è considerata in corso.</p>
        <div class="form-error span-2" id="sf-err" hidden></div>
      </form>`,
      footer: `<button type="button" class="btn btn-ghost" data-close>Annulla</button><button type="button" class="btn btn-primary" id="sf-save">${UI.icon('check')} Salva</button>`,
      onMount(el, api) {
        const form = U.$('#sf', el), err = U.$('#sf-err', el);
        const save = () => {
          const fd = new FormData(form);
          const name = String(fd.get('name') || '').trim();
          const startDate = String(fd.get('startDate') || '');
          const endDate = String(fd.get('endDate') || '') || null;
          const fail = m => { err.textContent = m; err.hidden = false; };
          if (!name) return fail('Il nome è obbligatorio.');
          if (!U.isISODate(startDate)) return fail('Indica la data di inizio.');
          if (endDate && endDate < startDate) return fail('La data di fine deve essere successiva all\'inizio.');
          if (Store.db.seasons.some(x => x.id !== (s && s.id) && U.normName(x.name) === U.normName(name))) return fail('Esiste già una stagione con questo nome.');
          const overlap = Store.db.seasons.find(x => x.id !== (s && s.id) && x.startDate <= (endDate || '9999-12-31') && startDate <= (x.endDate || '9999-12-31'));
          const saved = D.saveSeason({ id: s ? s.id : undefined, name, startDate, endDate });
          if (!saved) return;
          api.close();
          UI.toast('Stagione salvata.', 'ok');
          if (overlap) UI.toast('Attenzione: si sovrappone a "' + esc(overlap.name) + '". In caso di dubbio vale la stagione iniziata più di recente.', 'warn', 6000);
          const unassigned = Store.db.matches.filter(m => !m.seasonId && m.date >= startDate && (!endDate || m.date <= endDate)).length;
          if (unassigned) UI.toast(unassigned + ' partite senza stagione rientrano in queste date: usa "Assegna per data".', 'info', 6000);
          BS.App.refresh();
        };
        U.$('#sf-save', el).addEventListener('click', save);
        form.addEventListener('submit', e => { e.preventDefault(); save(); });
      }
    });
  }

  BS.Views.seasons = {
    title: 'Stagioni',
    render() {
      const db = Store.db;
      const all = S.chrono(db.matches);
      const unassigned = all.filter(m => !m.seasonId);
      const cur = D.seasonForDate(U.todayISO());
      const head = UI.pageHead({
        kicker: 'Archivio',
        title: 'Stagioni',
        sub: 'Organizza le partite in stagioni per avere classifiche, record e premi separati. Le statistiche all-time comprendono sempre tutto.',
        actions: `<button class="btn btn-primary admin-only" id="ss-new">${UI.icon('plus')} Nuova stagione</button>`
      });

      const career = (() => {
        const tot = S.totals(all);
        const rec = S.records(db, all, db.settings.minApps);
        const name = r => (r ? r.ids.map(id => esc(D.short(D.player(id)))).slice(0, 2).join(', ') : '—');
        return UI.card({
          title: 'Carriera · tutte le stagioni', icon: 'crown',
          actions: '<a class="card-link" href="#/classifiche">Classifica all-time ' + UI.icon('chevron') + '</a>',
          body: `<div class="season-stats" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">
            <div class="mini-stat"><b>${tot.n}</b><span>Partite</span></div>
            <div class="mini-stat"><b>${tot.goals}</b><span>Gol</span></div>
            <div class="mini-stat"><b>${U.num(tot.avg, 1)}</b><span>Media</span></div>
            <div class="mini-stat"><b>${db.seasons.length}</b><span>Stagioni</span></div>
          </div>
          <p class="hint mt">Capocannoniere all-time: <b class="accent">${name(rec.goals)}</b>${rec.goals ? ' (' + rec.goals.value + ' gol)' : ''} · Più presenze: <b>${name(rec.apps)}</b>${rec.apps ? ' (' + rec.apps.value + ')' : ''}</p>`
        });
      })();

      const cards = D.seasonsSorted().map(s => {
        const ms = all.filter(m => m.seasonId === s.id);
        const tot = S.totals(ms);
        const rows = [...S.playerTable(db, ms).values()];
        const top = S.leaders(rows, 'goals');
        const ongoing = !s.endDate || s.endDate >= U.todayISO();
        return `<div class="season-card ${cur && cur.id === s.id ? 'current' : ''}">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
            <div><h3>${esc(s.name)}</h3><div class="season-dates">${U.fmtDate(s.startDate)} – ${s.endDate ? U.fmtDate(s.endDate) : 'in corso'}</div></div>
            <div style="display:flex;gap:6px;align-items:center">
              ${cur && cur.id === s.id ? '<span class="tag tag-accent">Attuale</span>' : ongoing ? '<span class="tag">Aperta</span>' : '<span class="tag">Conclusa</span>'}
              ${s.demo ? '<span class="tag tag-demo">Demo</span>' : ''}
            </div>
          </div>
          <div class="season-stats">
            <div class="mini-stat"><b>${tot.n}</b><span>Partite</span></div>
            <div class="mini-stat"><b>${tot.goals}</b><span>Gol</span></div>
            <div class="mini-stat"><b>${U.num(tot.avg, 1)}</b><span>Media</span></div>
          </div>
          <div class="muted" style="font-size:13px">${top ? UI.icon('ball').replace('svg-i', 'svg-i accent') + ' Capocannoniere: <b style="color:var(--text)">' + top.ids.map(id => esc(D.short(D.player(id)))).join(', ') + '</b> · ' + top.value + ' gol' : 'Nessun gol registrato'}</div>
          <div class="season-foot">
            <a class="btn btn-sm" href="#/classifiche?season=${s.id}">${UI.icon('chart')} Classifica</a>
            <a class="btn btn-sm" href="#/record?season=${s.id}">${UI.icon('crown')} Record</a>
            <a class="btn btn-sm" href="#/premi?season=${s.id}">${UI.icon('medal')} Premi</a>
            <span style="margin-left:auto" class="admin-only">
              <button class="icon-btn" data-edit="${s.id}" aria-label="Modifica">${UI.icon('edit')}</button>
              <button class="icon-btn danger" data-del="${s.id}" aria-label="Elimina">${UI.icon('trash')}</button>
            </span>
          </div>
        </div>`;
      }).join('');

      return head + career + `
        ${unassigned.length && db.seasons.length ? `<div class="callout mt admin-only">${UI.icon('info')}<div style="flex:1"><b>${unassigned.length} ${U.plural(unassigned.length, 'partita senza stagione', 'partite senza stagione')}.</b> Puoi assegnarle automaticamente in base alla data, oppure singolarmente modificando la partita.</div><button class="btn btn-sm" id="ss-assign">Assegna per data</button></div>` : ''}
        <div class="mt">${db.seasons.length ? `<div class="grid g-3">${cards}</div>` : UI.card({ body: UI.empty({ icon: 'layers', title: 'Nessuna stagione', text: 'Crea la prima stagione (es. "2026/27") con le sue date: le partite verranno assegnate da sole.', action: `<button class="btn btn-primary admin-only" data-new>${UI.icon('plus')} Crea stagione</button>` }) })}</div>`;
    },
    mount(root) {
      root.addEventListener('click', async e => {
        if (e.target.closest('#ss-new, [data-new]')) return openForm();
        const ed = e.target.closest('[data-edit]');
        if (ed) return openForm(ed.dataset.edit);
        if (e.target.closest('#ss-assign')) {
          const n = D.assignSeasonsByDate();
          if (n >= 0) { UI.toast(n ? n + ' partite assegnate.' : 'Nessuna partita rientra nelle date delle stagioni.', n ? 'ok' : 'info'); BS.App.refresh(); }
          return;
        }
        const del = e.target.closest('[data-del]');
        if (del) {
          const s = D.season(del.dataset.del);
          const n = Store.db.matches.filter(m => m.seasonId === s.id).length;
          const ok = await UI.confirm({ title: 'Eliminare la stagione?', message: `<p>La stagione <b>${esc(s.name)}</b> verrà eliminata.</p><p>Le sue ${n} partite <b>non</b> verranno cancellate: resteranno nello storico senza stagione e continueranno a contare nelle statistiche all-time.</p>`, confirmText: 'Elimina stagione', danger: true });
          if (ok && D.deleteSeason(s.id)) { UI.toast('Stagione eliminata.', 'ok'); BS.App.refresh(); }
        }
      });
    }
  };
})();
