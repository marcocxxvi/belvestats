/* =========================================================
   BELVESTATS — app.js
   Router (hash), navigazione, banner, azioni globali, avvio.
   ========================================================= */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, UI = BS.UI, Store = BS.Store, D = BS.D;
  const V = BS.Views;

  const NAV = [
    { section: 'Panoramica' },
    { view: 'dashboard', href: '#/', label: 'Dashboard', icon: 'home' },
    { view: 'matches', href: '#/partite', label: 'Storico partite', icon: 'list' },
    { view: 'rankings', href: '#/classifiche', label: 'Classifiche', icon: 'chart' },
    { view: 'halloffame', href: '#/record', label: 'Hall of Fame', icon: 'crown' },
    { section: 'Gruppo' },
    { view: 'players', href: '#/giocatori', label: 'Giocatori', icon: 'users' },
    { view: 'guests', href: '#/ospiti', label: 'Ospiti', icon: 'guest' },
    { view: 'lineups', href: '#/formazioni', label: 'Formazioni', icon: 'shield' },
    { view: 'awards', href: '#/premi', label: 'Premi', icon: 'medal' },
    { view: 'seasons', href: '#/stagioni', label: 'Stagioni', icon: 'layers' },
    { section: 'Sistema' },
    { view: 'settings', href: '#/dati', label: 'Dati & Backup', icon: 'database' }
  ];

  const ROUTES = [
    { re: /^\/?$/, view: 'dashboard' },
    { re: /^\/giocatori$/, view: 'players' },
    { re: /^\/giocatore\/([\w-]+)$/, view: 'player', keys: ['id'] },
    { re: /^\/partite$/, view: 'matches' },
    { re: /^\/partita\/([\w-]+)$/, view: 'match', keys: ['id'] },
    { re: /^\/nuova-partita$/, view: 'matchForm' },
    { re: /^\/modifica-partita\/([\w-]+)$/, view: 'matchForm', keys: ['id'] },
    { re: /^\/classifiche$/, view: 'rankings' },
    { re: /^\/stagioni$/, view: 'seasons' },
    { re: /^\/record$/, view: 'halloffame' },
    { re: /^\/formazioni$/, view: 'lineups' },
    { re: /^\/premi$/, view: 'awards' },
    { re: /^\/ospiti$/, view: 'guests' },
    { re: /^\/dati$/, view: 'settings' }
  ];

  const NAV_PARENT = { player: 'players', match: 'matches', matchForm: 'new' };

  let current = { path: null, view: null };

  function parseHash() {
    const h = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
    const [path, qs] = h.split('?');
    for (const r of ROUTES) {
      const m = path.match(r.re);
      if (m) {
        const params = {};
        (r.keys || []).forEach((k, i) => { params[k] = m[i + 1]; });
        return { path, view: r.view, params, query: U.parseQuery(qs) };
      }
    }
    return { path, view: null, params: {}, query: {} };
  }

  function navHtml() {
    return NAV.map(n => n.section
      ? `<div class="nav-section">${n.section}</div>`
      : `<a class="nav-link" data-nav="${n.view}" href="${n.href}">${UI.icon(n.icon)}<span>${n.label}</span></a>`).join('');
  }

  function renderChrome() {
    const sidebar = document.getElementById('sidebar');
    sidebar.innerHTML = `
      <a href="#/">${UI.logo()}</a>
      <div class="logo-tag">Belvedere · Football data</div>
      <a class="btn btn-primary btn-block side-cta admin-only" href="#/nuova-partita">${UI.icon('plus')} Nuova partita</a>
      <nav>${navHtml()}</nav>
      <div class="side-foot">
        <div class="mode-pill ${Store.mode === 'viewer' ? 'viewer' : ''}">${UI.icon(Store.mode === 'viewer' ? 'eye' : 'lock')}${Store.mode === 'viewer' ? 'Consultazione' : 'Amministratore'}</div>
        <div>Schema dati v${Store.SCHEMA_VERSION} · ${Store.db.matches.length} partite</div>
      </div>`;

    document.getElementById('topbar').innerHTML = `
      <a href="#/">${UI.logo(true)}</a>
      <div style="display:flex;gap:6px;align-items:center">
        <a class="icon-btn admin-only" href="#/giocatori" aria-label="Giocatori">${UI.icon('users')}</a>
        <button class="icon-btn" data-action="open-drawer" aria-label="Menu">${UI.icon('menu')}</button>
      </div>`;

    const isViewer = Store.mode === 'viewer';
    document.getElementById('bottom-nav').innerHTML = `
      <a class="bn-item" data-nav="dashboard" href="#/">${UI.icon('home')}<span>Home</span></a>
      <a class="bn-item" data-nav="matches" href="#/partite">${UI.icon('list')}<span>Partite</span></a>
      ${isViewer
        ? `<a class="bn-item" data-nav="players" href="#/giocatori">${UI.icon('users')}<span>Giocatori</span></a>`
        : `<a class="bn-item bn-plus" data-nav="new" href="#/nuova-partita" aria-label="Nuova partita"><span class="bn-fab">${UI.icon('plus')}</span></a>`}
      <a class="bn-item" data-nav="rankings" href="#/classifiche">${UI.icon('chart')}<span>Classifiche</span></a>
      <button class="bn-item" data-action="open-drawer">${UI.icon('menu')}<span>Altro</span></button>`;

    document.getElementById('drawer-grid').innerHTML = NAV.filter(n => !n.section).map(n =>
      `<a class="drawer-item" data-nav="${n.view}" href="${n.href}">${UI.icon(n.icon)}<span>${n.label}</span></a>`).join('') +
      `<a class="drawer-item admin-only" href="#/nuova-partita">${UI.icon('plus')}<span>Nuova partita</span></a>
       <button class="drawer-item admin-only" data-action="new-player">${UI.icon('userPlus')}<span>Nuovo giocatore</span></button>`;

    document.body.classList.toggle('is-viewer', isViewer);
  }

  function renderBanners() {
    const root = document.getElementById('banner-root');
    const out = [];
    if (!Store.storageAvailable) {
      out.push(`<div class="banner banner-err">${UI.icon('alert')}<div class="banner-text"><b>Salvataggio non disponibile.</b> Il browser blocca l'archiviazione locale (es. navigazione privata): le modifiche non verranno conservate.</div></div>`);
    }
    if (Store.loadError) {
      out.push(`<div class="banner banner-err">${UI.icon('alert')}<div class="banner-text">${U.esc(Store.loadError)}</div><a class="btn btn-sm" href="#/dati">Dati & Backup</a><button class="btn btn-sm btn-ghost" data-action="dismiss-error">Chiudi</button></div>`);
    }
    const pub = Store.newerPublished;
    if (pub && Store.mode === 'admin' && Store.prefs.get('dismissedPublished', '') !== pub.exportedAt) {
      out.push(`<div class="banner banner-viewer">${UI.icon('download')}<div class="banner-text"><b>C'è una versione più recente dei dati.</b> Su GitHub sono stati pubblicati dati del ${U.fmtDateTime(pub.exportedAt)} (${pub.db.players.length} giocatori, ${pub.db.matches.length} partite), diversi da quelli salvati in questo browser.</div><button class="btn btn-sm btn-primary" data-action="load-published">Aggiorna questo dispositivo</button><button class="btn btn-sm btn-ghost" data-action="dismiss-published">Ignora</button></div>`);
    }
    if (Store.mode === 'viewer') {
      out.push(`<div class="banner banner-viewer">${UI.icon('eye')}<div class="banner-text"><b>Modalità consultazione.</b> Stai vedendo i dati pubblicati${Store.publishedAt ? ' il ' + U.fmtDateTime(Store.publishedAt) : ''}. Sei l'amministratore?</div><button class="btn btn-sm" data-action="activate-admin">Gestisci da questo dispositivo</button></div>`);
    } else if (Store.db.matches.length > 0 && Store.db.settings.backupReminderDays > 0) {
      const days = U.daysSince(Store.db.meta.lastExportAt);
      const changedAfter = !Store.db.meta.lastExportAt || Date.parse(Store.db.meta.updatedAt) > Date.parse(Store.db.meta.lastExportAt);
      const snoozed = Store.prefs.get('backupSnoozeUntil', 0) > Date.now();
      if (days >= Store.db.settings.backupReminderDays && changedAfter && !snoozed) {
        const txt = Store.db.meta.lastExportAt ? 'L\'ultimo backup scaricato risale a ' + days + ' giorni fa.' : 'Non hai ancora scaricato nessun backup.';
        out.push(`<div class="banner">${UI.icon('alert')}<div class="banner-text"><b>Backup consigliato.</b> ${txt} I dati vivono solo in questo browser: scarica una copia di sicurezza.</div><button class="btn btn-sm btn-primary" data-action="backup-now">${UI.icon('download')} Scarica backup</button><button class="btn btn-sm btn-ghost" data-action="snooze-backup">Più tardi</button></div>`);
      }
    }
    root.innerHTML = out.join('');
  }

  function setActiveNav(viewName) {
    const key = NAV_PARENT[viewName] || viewName;
    U.$$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === key));
  }

  function render(resetScroll) {
    const r = parseHash();
    const root = document.getElementById('view');
    const view = r.view && V[r.view];
    closeDrawer();

    if (current.view && V[current.view] && V[current.view].unmount) {
      try { V[current.view].unmount(); } catch (e) { /* ignore */ }
    }

    if (!view) {
      root.innerHTML = UI.empty({ icon: 'alert', title: 'Pagina non trovata', text: 'Il collegamento non esiste o è stato modificato.', action: '<a class="btn btn-primary" href="#/">Torna alla dashboard</a>' });
    } else if (view.adminOnly && Store.mode !== 'admin') {
      root.innerHTML = UI.empty({ icon: 'lock', title: 'Solo per l\'amministratore', text: 'Questa sezione modifica i dati: su questo dispositivo è attiva la modalità consultazione.', action: '<a class="btn btn-primary" href="#/">Torna alla dashboard</a>' });
    } else {
      try {
        // Contenitore nuovo a ogni render: gli event listener della vista precedente spariscono con lui
        const host = document.createElement('div');
        host.className = 'view-host';
        host.innerHTML = view.render(r.params, r.query);
        root.innerHTML = '';
        root.appendChild(host);
        if (view.mount) view.mount(host, r.params, r.query);
      } catch (err) {
        console.error(err);
        root.innerHTML = UI.empty({ icon: 'alert', title: 'Qualcosa è andato storto', text: U.esc(err.message) + '<br>Prova a ricaricare la pagina. I tuoi dati non sono stati toccati.', action: '<a class="btn btn-primary" href="#/">Dashboard</a> <a class="btn" href="#/dati">Dati & Backup</a>' });
      }
    }

    document.title = (view && view.title ? (typeof view.title === 'function' ? view.title(r.params) : view.title) + ' · ' : '') + 'Belvestats';
    setActiveNav(r.view);
    if (resetScroll) window.scrollTo(0, 0);
    current = { path: r.path, view: r.view };
  }

  function openDrawer() {
    const d = document.getElementById('drawer');
    d.classList.add('open');
    d.setAttribute('aria-hidden', 'false');
  }
  function closeDrawer() {
    const d = document.getElementById('drawer');
    d.classList.remove('open');
    d.setAttribute('aria-hidden', 'true');
  }

  /* ---------- azioni globali (data-action) ---------- */
  const ACTIONS = {
    'open-drawer': openDrawer,
    'close-drawer': closeDrawer,
    'new-player': () => { closeDrawer(); BS.PlayerForm.open(); },
    'edit-player': el => BS.PlayerForm.open(el.dataset.id),
    'delete-player': el => BS.PlayerForm.remove(el.dataset.id),
    'backup-now': () => { Store.exportFile(); UI.toast('Backup scaricato. Conservalo in un posto sicuro (es. Google Drive).', 'ok'); App.refreshChrome(); },
    'snooze-backup': () => { Store.prefs.set('backupSnoozeUntil', Date.now() + 3 * 86400000); renderBanners(); },
    'dismiss-error': () => { Store.loadError = null; renderBanners(); },
    'load-demo': () => BS.Demo.confirmLoad(),
    'activate-admin': async () => {
      const ok = await UI.confirm({
        title: 'Gestisci da questo dispositivo',
        message: '<p>I dati pubblicati verranno copiati nella memoria di <b>questo browser</b> e potrai modificarli.</p><p>Fallo solo sul dispositivo che usi come amministratore: le modifiche resteranno qui finché non le esporti e le ripubblichi.</p>',
        confirmText: 'Attiva modalità amministratore'
      });
      if (!ok) return;
      if (Store.activateAdmin()) { UI.toast('Modalità amministratore attiva su questo dispositivo.', 'ok'); App.refreshChrome(); App.refresh(); }
    },
    'load-published': async () => {
      const pub = Store.newerPublished;
      if (!pub) return;
      const ok = await UI.confirm({
        title: 'Aggiornare con i dati pubblicati?',
        message: `<p>I dati di questo browser (${Store.db.players.length} giocatori, ${Store.db.matches.length} partite) verranno sostituiti con quelli pubblicati (${pub.db.players.length} giocatori, ${pub.db.matches.length} partite).</p><p>Prima viene salvato un backup locale ripristinabile da <b>Dati & Backup</b>.</p>`,
        confirmText: 'Aggiorna'
      });
      if (!ok) return;
      if (Store.replace(pub.db, 'Prima dell\'aggiornamento dai dati pubblicati')) {
        Store.newerPublished = null;
        UI.toast('Dati aggiornati alla versione pubblicata.', 'ok');
        App.refreshChrome();
        App.refresh();
      }
    },
    'dismiss-published': () => { if (Store.newerPublished) Store.prefs.set('dismissedPublished', Store.newerPublished.exportedAt); renderBanners(); },
    'award-new': el => BS.AwardForm.open({ playerId: el.dataset.player || '', matchId: el.dataset.match || '' })
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = ACTIONS[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el); }
  });

  const App = {
    go(hash) { if (location.hash === hash) render(true); else location.hash = hash; },
    refresh() { render(false); },
    refreshChrome() { renderChrome(); renderBanners(); setActiveNav(current.view); },
    current: () => current
  };
  BS.App = App;

  window.addEventListener('hashchange', () => {
    const r = parseHash();
    render(r.path !== current.path);
  });

  window.addEventListener('storage', e => {
    // Un'altra scheda ha modificato i dati: ricarica per evitare sovrascritture
    if (e.key === 'belvestats.db' && Store.mode === 'admin') {
      UI.toast('I dati sono stati modificati in un\'altra scheda: ricarico.', 'info');
      setTimeout(() => location.reload(), 900);
    }
  });

  (async function boot() {
    await Store.init();
    renderChrome();
    renderBanners();
    render(true);
    Store.checkPublished().then(pub => { if (pub) { Store.newerPublished = pub; renderBanners(); } });
    if (Store.warnings.length) {
      console.warn('[Belvestats] avvisi di validazione:', Store.warnings);
    }
  })();
})();
