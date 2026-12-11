/* BELVESTATS — Dati & Backup */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, D = BS.D, S = BS.S, Store = BS.Store;
  const esc = U.esc;
  BS.Views = BS.Views || {};

  async function handleImport(file) {
    let parsed;
    try {
      parsed = Store.parseImport(await U.readFileText(file));
    } catch (e) {
      UI.toast('Importazione non riuscita: ' + esc(e.message), 'err', 7000);
      return;
    }
    const { info, warnings, db } = parsed;
    const has = Store.mode === 'admin' && Store.hasData();
    const ok = await UI.confirm({
      title: 'Importare il backup?',
      message: `
        <dl class="kv">
          <dt>File</dt><dd>${esc(file.name)}</dd>
          <dt>Esportato il</dt><dd>${info.exportedAt ? U.fmtDateTime(info.exportedAt) : 'non indicato'}</dd>
          <dt>Versione schema</dt><dd>v${info.fromVersion}${info.fromVersion < Store.SCHEMA_VERSION ? ' → migrato a v' + Store.SCHEMA_VERSION : ''}</dd>
          <dt>Contenuto</dt><dd>${info.players} giocatori · ${info.matches} partite · ${info.seasons} stagioni · ${info.lineups} formazioni · ${info.awards} premi</dd>
        </dl>
        ${warnings.length ? `<div class="form-error mt">${warnings.length} ${U.plural(warnings.length, 'elemento', 'elementi')} da correggere o scartati:<br>${warnings.slice(0, 5).map(esc).join('<br>')}${warnings.length > 5 ? '<br>…' : ''}</div>` : ''}
        ${has ? `<p class="mt"><b>I dati attuali (${Store.db.players.length} giocatori, ${Store.db.matches.length} partite) verranno sostituiti.</b> Prima dell'importazione viene creato automaticamente un backup locale ripristinabile.</p>` : ''}`,
      confirmText: has ? 'Sovrascrivi e importa' : 'Importa',
      danger: has
    });
    if (!ok) return;
    if (Store.replace(db, 'Prima dell\'importazione di ' + file.name)) {
      UI.toast('Backup importato correttamente.', 'ok');
      BS.App.refreshChrome();
      BS.App.refresh();
    }
  }

  BS.Views.settings = {
    title: 'Dati & Backup',
    render() {
      const db = Store.db;
      const viewer = Store.mode === 'viewer';
      const u = Store.usage();
      const pct = Math.min(100, (u.total / u.quota) * 100);
      const snaps = Store.snapshots();
      const demoCount = db.players.filter(p => p.demo).length + db.matches.filter(m => m.demo).length;
      const lastExp = db.meta.lastExportAt;

      return UI.pageHead({
        kicker: 'Sistema',
        title: 'Dati & Backup',
        sub: 'I dati vivono nel browser di questo dispositivo, separati dal codice del sito: aggiornare i file su GitHub non li cancella. Scarica regolarmente un backup.'
      }) + `
        ${viewer ? `<div class="callout" style="margin-bottom:18px">${UI.icon('eye')}<div><b>Modalità consultazione.</b> Stai vedendo i dati pubblicati dall'amministratore. Puoi scaricarli, ma non modificarli da qui. <button class="btn btn-sm mt" data-action="activate-admin">Gestisci da questo dispositivo</button></div></div>` : ''}

        <div class="grid g-2">
          ${UI.card({ title: 'Backup completo (JSON)', icon: 'download', body: `
            <p class="muted">Contiene tutto: giocatori con foto, partite, stagioni, formazioni, premi e impostazioni. È il file da conservare (Drive, e-mail, chiavetta).</p>
            <dl class="kv mt"><dt>Ultimo backup</dt><dd>${lastExp ? U.fmtDateTime(lastExp) + ' (' + U.daysSince(lastExp) + ' gg fa)' : '<span style="color:var(--warn)">mai scaricato</span>'}</dd>
            <dt>Ultima modifica</dt><dd>${U.fmtDateTime(db.meta.updatedAt)}</dd></dl>
            <div class="form-actions" style="justify-content:flex-start"><button class="btn btn-primary" id="st-export">${UI.icon('download')} Scarica backup JSON</button></div>` })}

          ${UI.card({ title: 'Ripristina da backup', icon: 'upload', cls: 'admin-only', body: `
            <p class="muted">Carica un file <b>.json</b> esportato da Belvestats. Vedrai un riepilogo e dovrai confermare prima che i dati attuali vengano sostituiti. Backup di versioni precedenti vengono migrati automaticamente.</p>
            <div class="form-actions" style="justify-content:flex-start">
              <label class="btn">${UI.icon('upload')} Scegli file JSON<input type="file" id="st-import" accept="application/json,.json" hidden></label>
            </div>` })}
        </div>

        <div class="grid g-2 mt">
          ${UI.card({ title: 'Pubblica per gli altri', icon: 'eye', cls: 'admin-only', body: `
            <p class="muted">Gli amici che aprono il sito dal loro telefono vedono i dati del file <code>data/belvestats.json</code> nel repository (in sola lettura). Scaricalo qui e caricalo su GitHub nella cartella <code>data/</code> ogni volta che vuoi aggiornare la versione pubblica.</p>
            <label class="check mt"><input type="checkbox" id="st-pub-photos"> Includi le foto (il file sarà pubblico su Internet)</label>
            <div class="form-actions" style="justify-content:flex-start"><button class="btn" id="st-publish">${UI.icon('download')} Scarica belvestats.json</button></div>` })}

          ${UI.card({ title: 'Esportazioni CSV', icon: 'file', body: `
            <p class="muted">Per Excel o Google Fogli (separatore punto e virgola).</p>
            <div class="form-actions" style="justify-content:flex-start">
              <button class="btn" id="st-csv-rank" ${db.matches.length ? '' : 'disabled'}>${UI.icon('chart')} Classifica generale</button>
              <button class="btn" id="st-csv-matches" ${db.matches.length ? '' : 'disabled'}>${UI.icon('list')} Storico partite</button>
            </div>
            <p class="hint">Per classifiche di una stagione o di un mese usa il pulsante CSV nella sezione Classifiche.</p>` })}
        </div>

        <div class="grid g-2 mt admin-only">
          ${UI.card({ title: 'Backup automatici locali', icon: 'restore', body: `
            <p class="muted">Copie salvate in questo browser una volta al giorno e prima di ogni operazione rischiosa (import, reset, rimozione demo). Ne vengono tenute ${snaps.length ? 'le ultime ' + snaps.length : 'fino a 5'}. <b>Non sostituiscono</b> il backup JSON: se cancelli i dati del browser spariscono anche loro.</p>
            ${snaps.length ? `<div class="item-list mt">${snaps.map((s, i) => `<div class="item" style="padding:10px 12px"><div class="item-main"><div class="item-title" style="font-size:14px">${U.fmtDateTime(s.at)}</div><div class="item-sub">${esc(s.reason)} · ${s.players} giocatori · ${s.matches} partite</div></div><button class="btn btn-sm" data-restore="${i}">${UI.icon('restore')} Ripristina</button></div>`).join('')}</div>` : '<p class="hint mt">Nessun backup locale ancora.</p>'}
            ${Store.hasCorruptCopy() ? `<div class="form-actions" style="justify-content:flex-start"><button class="btn btn-sm" id="st-corrupt">${UI.icon('download')} Scarica copia dei dati danneggiati</button></div>` : ''}` })}

          ${UI.card({ title: 'Impostazioni', icon: 'database', body: `
            <div class="form-grid">
              <label class="field"><span>Presenze minime per medie e win rate</span><input class="input" type="number" id="st-min" min="0" max="50" value="${db.settings.minApps}"></label>
              <label class="field"><span>Promemoria backup ogni (giorni, 0 = mai)</span><input class="input" type="number" id="st-rem" min="0" max="365" value="${db.settings.backupReminderDays}"></label>
              <div class="field span-2"><span>Formato predefinito delle nuove partite</span>
                <div class="seg" id="st-format">${Store.FORMATS.map(n => `<button type="button" class="${db.settings.defaultFormat === n ? 'on' : ''}" data-f="${n}">Calcio a ${n}</button>`).join('')}</div></div>
            </div>
            <div class="form-actions" style="justify-content:flex-start"><button class="btn btn-primary" id="st-save">${UI.icon('check')} Salva impostazioni</button></div>` })}
        </div>

        <div class="grid g-2 mt">
          ${UI.card({ title: 'Spazio e sistema', icon: 'info', body: `
            <div class="storage-bar"><i style="width:${Math.max(1, pct)}%"></i></div>
            <p class="hint" style="margin:0 0 12px">${U.bytes(u.total)} usati su circa ${U.bytes(u.quota)} disponibili (${U.num(pct, 1)}%)</p>
            <dl class="kv">
              <dt>Dati principali</dt><dd>${U.bytes(u.main)}</dd>
              <dt>di cui foto</dt><dd>${U.bytes(u.photos)} (${db.players.filter(p => p.photo).length} foto)</dd>
              <dt>Backup locali</dt><dd>${U.bytes(u.snaps)}</dd>
              <dt>Versione schema dati</dt><dd>v${Store.SCHEMA_VERSION}</dd>
              <dt>Modalità</dt><dd>${viewer ? 'Consultazione (dati pubblicati)' : 'Amministratore (dati locali)'}</dd>
              <dt>Creato il</dt><dd>${U.fmtDateTime(db.meta.createdAt)}</dd>
            </dl>` })}

          ${UI.card({ title: 'Dati dimostrativi e reset', icon: 'alert', cls: 'danger-zone admin-only', body: `
            <p class="muted">I dati demo sono marcati e separati da quelli reali: puoi rimuoverli in qualsiasi momento senza toccare le tue partite.</p>
            <div class="form-actions" style="justify-content:flex-start">
              ${demoCount ? `<button class="btn" id="st-demo-rm">${UI.icon('trash')} Rimuovi dati demo (${demoCount})</button>` : `<button class="btn" data-action="load-demo">${UI.icon('eye')} Carica dati demo</button>`}
            </div>
            <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
            <p class="muted">Cancella <b>tutti</b> i dati da questo browser. Prima viene creato un backup locale, ma scarica comunque un JSON.</p>
            <div class="form-actions" style="justify-content:flex-start"><button class="btn btn-danger" id="st-reset">${UI.icon('trash')} Cancella tutti i dati</button></div>` })}
        </div>`;
    },
    mount(root) {
      const on = (sel, fn, ev = 'click') => { const el = U.$(sel, root); if (el) el.addEventListener(ev, fn); };
      on('#st-export', () => { Store.exportFile(); UI.toast('Backup scaricato.', 'ok'); BS.App.refreshChrome(); BS.App.refresh(); });
      on('#st-import', e => { const f = e.target.files[0]; e.target.value = ''; if (f) handleImport(f); }, 'change');
      on('#st-publish', () => {
        const photos = U.$('#st-pub-photos', root).checked;
        Store.exportFile({ includePhotos: photos, filename: 'belvestats.json' });
        UI.toast('File <b>belvestats.json</b> scaricato: caricalo nella cartella data/ del repository.', 'ok', 6000);
      });
      on('#st-csv-rank', () => {
        const db = Store.db;
        const t = S.playerTable(db, db.matches);
        const list = db.players.map(p => Object.assign({ p }, t.get(p.id))).filter(r => r.apps > 0).sort((a, b) => b.goals - a.goals || b.apps - a.apps);
        const rows = [['Posizione', 'Giocatore', 'Soprannome', 'Ruolo', 'Gol', 'Presenze', 'Vittorie', 'Pareggi', 'Sconfitte', 'Gol fatti squadra', 'Gol subiti squadra', 'Media gol', 'Win rate %']];
        list.forEach((r, i) => rows.push([i + 1, D.full(r.p), r.p.nickname, UI.ROLE_LABEL[r.p.role], r.goals, r.apps, r.w, r.d, r.l, r.gf, r.ga, r.avg.toFixed(2).replace('.', ','), r.winRate.toFixed(1).replace('.', ',')]));
        U.download('belvestats-classifica-generale.csv', U.toCSV(rows), 'text/csv;charset=utf-8');
      });
      on('#st-csv-matches', () => { BS.App.go('#/partite'); setTimeout(() => { const b = document.getElementById('mt-csv'); if (b) b.click(); }, 60); });
      on('#st-corrupt', () => Store.downloadCorruptCopy());
      let fmt = Store.db.settings.defaultFormat;
      U.$$('#st-format [data-f]', root).forEach(b => b.addEventListener('click', () => {
        fmt = +b.dataset.f;
        U.$$('#st-format [data-f]', root).forEach(x => x.classList.toggle('on', x === b));
      }));
      on('#st-save', () => {
        const minApps = Math.max(0, Math.min(50, U.int(U.$('#st-min', root).value, 3)));
        const rem = Math.max(0, Math.min(365, U.int(U.$('#st-rem', root).value, 14)));
        if (D.commit(db => { db.settings.minApps = minApps; db.settings.backupReminderDays = rem; db.settings.defaultFormat = fmt; })) {
          UI.toast('Impostazioni salvate.', 'ok');
          BS.App.refreshChrome();
          BS.App.refresh();
        }
      });
      root.addEventListener('click', async e => {
        const r = e.target.closest('[data-restore]');
        if (!r) return;
        const s = Store.snapshots()[+r.dataset.restore];
        const ok = await UI.confirm({ title: 'Ripristinare questo backup?', message: `<p>I dati torneranno allo stato del <b>${U.fmtDateTime(s.at)}</b> (${s.players} giocatori, ${s.matches} partite).</p><p>Lo stato attuale viene salvato come nuovo backup locale prima del ripristino.</p>`, confirmText: 'Ripristina', danger: true });
        if (!ok) return;
        try {
          Store.restoreSnapshot(+r.dataset.restore);
          UI.toast('Backup locale ripristinato.', 'ok');
          BS.App.refreshChrome();
          BS.App.refresh();
        } catch (ex) { UI.toast('Ripristino non riuscito: ' + esc(ex.message), 'err'); }
      });
      on('#st-demo-rm', () => BS.Demo.confirmRemove());
      on('#st-reset', async () => {
        const ok = await UI.confirm({ title: 'Cancellare tutti i dati?', message: '<p>Giocatori, partite, stagioni, formazioni e premi verranno eliminati da questo browser.</p><p>Verrà creato un backup locale ripristinabile, ma ti consigliamo di <b>scaricare prima un backup JSON</b>.</p>', confirmText: 'Cancella tutto', danger: true, requireText: 'CANCELLA' });
        if (!ok) return;
        if (Store.resetAll()) { UI.toast('Tutti i dati sono stati cancellati.', 'ok'); BS.App.refreshChrome(); BS.App.go('#/'); }
      });
    }
  };
})();
