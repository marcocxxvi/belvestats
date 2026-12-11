/* =========================================================
   BELVESTATS — ui.js
   Icone, componenti, modali, notifiche e grafici SVG.
   ========================================================= */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U;
  const esc = U.esc;

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.8c2 .7 3.2 2.5 3.5 5.2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5"/>',
    userPlus: '<circle cx="10" cy="8" r="4"/><path d="M2.5 21c.8-4.2 3.6-6.5 7.5-6.5 1.8 0 3.3.5 4.5 1.3"/><path d="M19 14v6M16 17h6"/>',
    guest: '<circle cx="12" cy="8" r="4" stroke-dasharray="3 2.4"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5" stroke-dasharray="3 2.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="m12 7.2 3.9 2.8-1.5 4.6H9.6L8.1 10z"/><path d="M12 7.2V3.2M15.9 10l3.8-1.3M14.4 14.6l2.3 3.4M9.6 14.6l-2.3 3.4M8.1 10 4.3 8.7"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4"/><path d="M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-7M21.5 20h-19"/>',
    list: '<path d="M8.5 6H21M8.5 12H21M8.5 18H21"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="M9 12h6M12 9v6"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10 5.5 3h4l2.5 5 2.5-5h4l-3 7"/><path d="M12 12.5v5M10 14l2-1.5"/>',
    database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5M7 9.5l5-5 5 5M4 20h16"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    fire: '<path d="M12 21c-4 0-7-2.8-7-6.6 0-3.4 2.4-5.4 3.8-7.4.4 2 1.6 3 2.6 3.4C11.2 7 12.6 4.6 15 3c-.3 3 1.3 4.8 2.6 6.6.9 1.3 1.4 2.8 1.4 4.6C19 18.2 16 21 12 21z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
    alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.3v.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.01"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    pitch: '<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/><path d="M2.5 9.5h3v5h-3M21.5 9.5h-3v5h3"/>',
    zap: '<path d="M13 2.5 4.5 14h7l-1 7.5 8.5-11.5h-7z"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2M9 9.5v.01M15 9.5v.01"/>',
    trending: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    restore: '<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5"/><path d="M4 4v4.5h4.5"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    file: '<path d="M6 2.5h8l4.5 4.5v14.5H6z"/><path d="M14 2.5V7h4.5M9 13h6M9 17h6"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    whistle: '<circle cx="9" cy="14" r="5"/><path d="M12.5 10.5 21 6v4.5l-6.5 2.5"/><path d="M9 14h.01"/>'
  };

  const UI = {};
  UI.ICONS = ICONS;
  UI.icon = (name, cls = '') => '<svg class="svg-i ' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';

  UI.ROLE_LABEL = { POR: 'Portiere', DIF: 'Difensore', CEN: 'Centrocampista', ATT: 'Attaccante' };
  UI.RES_LABEL = { W: 'V', D: 'P', L: 'S' };
  UI.RES_FULL = { W: 'Vittoria', D: 'Pareggio', L: 'Sconfitta' };

  UI.logo = (small = false) => `
    <span class="logo ${small ? 'logo-sm' : ''}">
      <svg class="logo-mark" viewBox="0 0 40 44" aria-hidden="true">
        <defs><linearGradient id="lgm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16201c"/><stop offset="1" stop-color="#070a09"/></linearGradient></defs>
        <path d="M20 2 37 8.5V22c0 10-7.4 17-17 20C10.4 39 3 32 3 22V8.5z" fill="url(#lgm)" stroke="#2bff88" stroke-width="2"/>
        <path d="M8 31.5h24" stroke="#2bff88" stroke-opacity=".35" stroke-width="1.2"/>
        <rect x="11" y="21" width="4.4" height="9" rx="1" fill="#2bff88" opacity=".45"/>
        <rect x="17.8" y="15.5" width="4.4" height="14.5" rx="1" fill="#2bff88" opacity=".72"/>
        <rect x="24.6" y="10" width="4.4" height="20" rx="1" fill="#2bff88"/>
      </svg>
      <span class="logo-text"><b>BELVE</b><i>STATS</i></span>
    </span>`;

  /* ---------- avatar e badge ---------- */
  UI.avatar = (p, size = 'md') => {
    if (!p) return '<span class="avatar avatar-' + size + ' avatar-guest">?</span>';
    if (p.photo) return '<span class="avatar avatar-' + size + ' has-photo"><img src="' + p.photo + '" alt="" loading="lazy"></span>';
    return '<span class="avatar avatar-' + size + '" style="--h:' + U.hue(p.id) + '">' + esc(U.initials(p.firstName, p.lastName || p.nickname)) + '</span>';
  };
  UI.guestAvatar = (name, size = 'md') => {
    const parts = String(name || '?').split(/\s+/);
    return '<span class="avatar avatar-' + size + ' avatar-guest" title="Ospite">' + esc(U.initials(parts[0], parts[1])) + '</span>';
  };
  UI.entryAvatar = (e, size = 'md') => (e.kind === 'p' ? UI.avatar(BS.D.player(e.id), size) : UI.guestAvatar(e.name, size));
  UI.roleBadge = r => '<span class="role role-' + r + '" title="' + UI.ROLE_LABEL[r] + '">' + r + '</span>';
  UI.resBadge = r => '<span class="res res-' + r + '" title="' + UI.RES_FULL[r] + '">' + UI.RES_LABEL[r] + '</span>';
  UI.guestTag = () => '<span class="tag tag-guest">Ospite</span>';
  UI.playerLink = (p, cls = '') => p ? '<a class="plink ' + cls + '" href="#/giocatore/' + p.id + '">' + esc(BS.D.short(p)) + '</a>' : '—';
  UI.entryLabel = e => e.kind === 'p' ? UI.playerLink(BS.D.player(e.id)) : '<span class="guest-name">' + esc(e.name) + '</span>';

  UI.pageHead = ({ kicker = '', title, sub = '', actions = '', back = '' }) => `
    <header class="page-head">
      <div class="page-head-main">
        ${back ? `<a class="back-link" href="${back}">${UI.icon('back')} Indietro</a>` : ''}
        ${kicker ? `<div class="kicker">${kicker}</div>` : ''}
        <h1>${title}</h1>
        ${sub ? `<p class="sub">${sub}</p>` : ''}
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </header>`;

  UI.card = ({ title = '', icon = '', actions = '', body = '', cls = '', id = '' }) => `
    <section class="card ${cls}" ${id ? `id="${id}"` : ''}>
      ${title ? `<div class="card-head"><h2>${icon ? UI.icon(icon) : ''}${title}</h2>${actions ? `<div class="card-actions">${actions}</div>` : ''}</div>` : ''}
      <div class="card-body">${body}</div>
    </section>`;

  UI.stat = ({ label, value, sub = '', icon = '', accent = false }) => `
    <div class="stat ${accent ? 'stat-accent' : ''}">
      <div class="stat-top"><span class="stat-label">${label}</span>${icon ? UI.icon(icon) : ''}</div>
      <div class="stat-value">${value}</div>
      ${sub ? `<div class="stat-sub">${sub}</div>` : ''}
    </div>`;

  UI.empty = ({ icon = 'info', title, text = '', action = '' }) => `
    <div class="empty">
      <div class="empty-icon">${UI.icon(icon)}</div>
      <h3>${title}</h3>
      ${text ? `<p>${text}</p>` : ''}
      ${action ? `<div class="empty-actions">${action}</div>` : ''}
    </div>`;

  /* ---------- notifiche ---------- */
  UI.toast = (msg, type = 'ok', ms = 3400) => {
    const root = document.getElementById('toast-root');
    if (!root) { alert(msg); return; }
    const icon = { ok: 'check', err: 'alert', warn: 'alert', info: 'info' }[type] || 'info';
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.setAttribute('role', type === 'err' ? 'alert' : 'status');
    el.innerHTML = UI.icon(icon) + '<span>' + msg + '</span><button class="toast-x" aria-label="Chiudi">' + UI.icon('x') + '</button>';
    root.appendChild(el);
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
    el.querySelector('.toast-x').addEventListener('click', kill);
    setTimeout(kill, ms);
  };

  /* ---------- modali ---------- */
  UI.openModal = ({ title, body, footer = '', size = 'md', onMount, dismissable = true }) => {
    const root = document.getElementById('modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal modal-${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head"><h3>${title}</h3><button type="button" class="icon-btn" data-close aria-label="Chiudi">${UI.icon('x')}</button></div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
      </div>`;
    root.appendChild(wrap);
    document.body.classList.add('modal-open');
    const api = { el: wrap.querySelector('.modal'), onClose: null, closed: false };
    const onKey = e => { if (e.key === 'Escape' && dismissable && wrap === root.lastElementChild) api.close(); };
    api.close = () => {
      if (api.closed) return;
      api.closed = true;
      document.removeEventListener('keydown', onKey);
      wrap.classList.add('closing');
      setTimeout(() => {
        wrap.remove();
        if (!root.children.length) document.body.classList.remove('modal-open');
      }, 170);
      if (api.onClose) api.onClose();
    };
    document.addEventListener('keydown', onKey);
    wrap.querySelector('.modal-backdrop').addEventListener('click', () => { if (dismissable) api.close(); });
    wrap.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', api.close));
    if (onMount) onMount(api.el, api);
    setTimeout(() => { const f = api.el.querySelector('[autofocus]'); if (f && window.matchMedia('(pointer:fine)').matches) f.focus(); }, 60);
    return api;
  };

  UI.confirm = ({ title = 'Conferma', message, confirmText = 'Conferma', cancelText = 'Annulla', danger = false, requireText = null }) => new Promise(resolve => {
    let done = false;
    UI.openModal({
      title,
      size: 'sm',
      body: `<div class="confirm-msg">${message}</div>${requireText ? `<label class="field"><span>Per confermare scrivi <b>${requireText}</b></span><input class="input" data-req autocomplete="off" autocapitalize="characters"></label>` : ''}`,
      footer: `<button type="button" class="btn btn-ghost" data-close>${cancelText}</button><button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok ${requireText ? 'disabled' : ''}>${confirmText}</button>`,
      onMount(el, api) {
        api.onClose = () => { if (!done) resolve(false); };
        const ok = el.querySelector('[data-ok]');
        ok.addEventListener('click', () => { done = true; resolve(true); api.close(); });
        if (requireText) {
          el.querySelector('[data-req]').addEventListener('input', e => { ok.disabled = e.target.value.trim().toUpperCase() !== requireText; });
        }
      }
    });
  });

  UI.prompt = ({ title, label, value = '', placeholder = '', confirmText = 'Salva', hint = '' }) => new Promise(resolve => {
    let done = false;
    UI.openModal({
      title,
      size: 'sm',
      body: `<label class="field"><span>${label}</span><input class="input" data-val value="${esc(value)}" placeholder="${esc(placeholder)}" maxlength="40" autofocus></label>${hint ? `<p class="hint">${hint}</p>` : ''}`,
      footer: `<button type="button" class="btn btn-ghost" data-close>Annulla</button><button type="button" class="btn btn-primary" data-ok>${confirmText}</button>`,
      onMount(el, api) {
        api.onClose = () => { if (!done) resolve(null); };
        const input = el.querySelector('[data-val]');
        const go = () => {
          const v = input.value.trim();
          if (!v) { input.classList.add('invalid'); input.focus(); return; }
          done = true; resolve(v); api.close();
        };
        el.querySelector('[data-ok]').addEventListener('click', go);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      }
    });
  });

  /* ---------- grafici SVG ---------- */
  UI.lineChart = ({ values, labels = [], height = 200, fmt = v => v, color = '#2bff88' }) => {
    if (!values.length) return '';
    const W = 640, H = height, pl = 36, pr = 14, pt = 16, pb = 26;
    const max = Math.max(1, ...values);
    const n = values.length;
    const x = i => pl + (n === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (n - 1));
    const y = v => pt + (H - pt - pb) * (1 - v / max);
    const id = U.uid('g');
    const pts = values.map((v, i) => [x(i), y(v)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = d + ' L' + x(n - 1).toFixed(1) + ' ' + (H - pb) + ' L' + x(0).toFixed(1) + ' ' + (H - pb) + ' Z';
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const v = (max * i) / 4;
      const yy = y(v);
      grid += `<line x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}" class="ch-grid"/><text x="${pl - 8}" y="${yy + 4}" class="ch-ax" text-anchor="end">${fmt(Math.round(v * 10) / 10)}</text>`;
    }
    let xl = '';
    const idx = n <= 6 ? values.map((_, i) => i) : [0, Math.floor((n - 1) / 3), Math.floor((2 * (n - 1)) / 3), n - 1];
    [...new Set(idx)].forEach(i => { if (labels[i] != null) xl += `<text x="${x(i)}" y="${H - 6}" class="ch-ax" text-anchor="middle">${esc(labels[i])}</text>`; });
    const last = pts[pts.length - 1];
    const dots = n <= 30 ? pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" class="ch-dot"/>`).join('') : '';
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      ${grid}${xl}
      <path d="${area}" fill="url(#${id})"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
      <circle cx="${last[0]}" cy="${last[1]}" r="5.5" fill="${color}" class="ch-last"/>
    </svg>`;
  };

  /* items: [{v, cls, label, title}] */
  UI.barChart = ({ items, height = 180 }) => {
    if (!items.length) return '';
    const W = 640, H = height, pl = 30, pr = 8, pt = 14, pb = 24;
    const max = Math.max(1, ...items.map(i => i.v));
    const n = items.length;
    const slot = (W - pl - pr) / n;
    const bw = Math.min(28, slot * 0.66);
    const y = v => pt + (H - pt - pb) * (1 - v / max);
    let grid = '';
    const steps = Math.min(max, 4);
    for (let i = 0; i <= steps; i++) {
      const v = Math.round((max * i) / steps);
      grid += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="ch-grid"/><text x="${pl - 7}" y="${y(v) + 4}" class="ch-ax" text-anchor="end">${v}</text>`;
    }
    const bars = items.map((it, i) => {
      const cx = pl + slot * i + slot / 2;
      const h = Math.max(it.v > 0 ? 3 : 1.5, H - pb - y(it.v));
      return `<g><title>${esc(it.title || '')}</title><rect x="${cx - bw / 2}" y="${H - pb - h}" width="${bw}" height="${h}" rx="3" class="ch-bar ${it.cls || ''}"/>${n <= 16 && it.label != null ? `<text x="${cx}" y="${H - 7}" class="ch-ax" text-anchor="middle">${esc(it.label)}</text>` : ''}</g>`;
    }).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${grid}${bars}</svg>`;
  };

  UI.donut = ({ w, d, l }) => {
    const tot = w + d + l;
    const r = 42, c = 2 * Math.PI * r;
    if (!tot) return `<svg class="donut" viewBox="0 0 110 110"><circle cx="55" cy="55" r="${r}" class="dn-bg"/></svg>`;
    let off = 0;
    const seg = (v, cls) => {
      const len = (v / tot) * c;
      const s = `<circle cx="55" cy="55" r="${r}" class="dn ${cls}" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}"/>`;
      off += len;
      return v ? s : '';
    };
    return `<svg class="donut" viewBox="0 0 110 110"><circle cx="55" cy="55" r="${r}" class="dn-bg"/><g transform="rotate(-90 55 55)">${seg(w, 'dn-w')}${seg(d, 'dn-d')}${seg(l, 'dn-l')}</g>
      <text x="55" y="53" text-anchor="middle" class="dn-val">${Math.round((w / tot) * 100)}%</text><text x="55" y="69" text-anchor="middle" class="dn-lab">vittorie</text></svg>`;
  };

  UI.formStrip = results => '<div class="form-strip">' + results.map(r => UI.resBadge(r)).join('') + '</div>';

  /* ---------- riga partita ---------- */
  UI.scorersText = (m, limit = 6) => {
    const D = BS.D;
    const list = [...m.teamA.players, ...m.teamB.players].filter(e => e.goals > 0).sort((a, b) => b.goals - a.goals);
    const txt = list.slice(0, limit).map(e => `<span class="${e.kind === 'g' ? 'guest-name' : ''}">${esc(D.entryName(e))}${e.goals > 1 ? ' ×' + e.goals : ''}</span>`).join(', ');
    return txt + (list.length > limit ? ' …' : '');
  };

  UI.matchRow = m => {
    const D = BS.D;
    const { day, mon, year } = U.dayMonth(m.date);
    const season = m.seasonId ? D.season(m.seasonId) : null;
    const a = m.scoreA, b = m.scoreB;
    const sc = UI.scorersText(m);
    return `<a class="mrow" href="#/partita/${m.id}">
      <div class="mrow-date"><b>${day}</b><span>${mon} ${String(year).slice(2)}</span></div>
      <div class="mrow-body">
        <div class="mrow-meta">${esc(m.name || 'Partita')} · C${m.format}${season ? ' · ' + esc(season.name) : ''}</div>
        <div class="mrow-score">
          <span class="t ${a > b ? 'w' : ''}">${esc(D.teamName(m, 'A'))}</span>
          <span class="sc">${a}<i>:</i>${b}</span>
          <span class="t r ${b > a ? 'w' : ''}">${esc(D.teamName(m, 'B'))}</span>
        </div>
        ${sc ? `<div class="mrow-scorers">${UI.icon('ball')}<span>${sc}</span></div>` : ''}
      </div>
      <span class="mrow-go">${UI.icon('chevron')}</span>
    </a>`;
  };

  /* ---------- campo con le formazioni ---------- */
  UI.pitch = m => {
    const D = BS.D;
    const ROLE_X = { POR: 6.5, DIF: 18, CEN: 30, ATT: 42 };
    const side = (team, isB) => {
      const groups = { POR: [], DIF: [], CEN: [], ATT: [] };
      team.players.forEach(e => {
        const p = e.kind === 'p' ? D.player(e.id) : null;
        groups[p ? p.role : 'CEN'].push({ e, p });
      });
      // Se manca il portiere e un reparto è troppo affollato, riequilibra
      let html = '';
      for (const r of ['POR', 'DIF', 'CEN', 'ATT']) {
        const g = groups[r];
        const cols = [];
        for (let i = 0; i < g.length; i += 3) cols.push(g.slice(i, i + 3));
        cols.forEach((col, ci) => {
          const baseX = ROLE_X[r] + (ci - (cols.length - 1) / 2) * 6.5;
          col.forEach((o, i) => {
            const xp = isB ? 100 - baseX : baseX;
            const yp = ((i + 1) * 100) / (col.length + 1);
            const label = o.p ? (o.p.number != null ? o.p.number : U.initials(o.p.firstName, o.p.lastName)) : U.initials(...o.e.name.split(' '));
            html += `<div class="pp ${isB ? 'pp-b' : 'pp-a'} ${o.p ? '' : 'pp-guest'}" style="left:${xp}%;top:${yp}%">
              <span class="pp-dot">${esc(label)}</span>
              <span class="pp-name">${esc(D.entryName(o.e))}</span>
              ${o.e.goals ? `<span class="pp-goals">${UI.icon('ball')}${o.e.goals > 1 ? o.e.goals : ''}</span>` : ''}
            </div>`;
          });
        });
      }
      return html;
    };
    return `<div class="pitch">
      <div class="pitch-lines"><span class="pl-mid"></span><span class="pl-circle"></span><span class="pl-box pl-box-l"></span><span class="pl-box pl-box-r"></span><span class="pl-spot"></span></div>
      <div class="pitch-label pitch-label-a">${esc(D.teamName(m, 'A'))}</div>
      <div class="pitch-label pitch-label-b">${esc(D.teamName(m, 'B'))}</div>
      ${side(m.teamA, false)}${side(m.teamB, true)}
    </div>`;
  };

  /* ---------- card giocatore stile FC ---------- */
  UI.futCard = (p, s, { link = true, size = '' } = {}) => {
    const tag = link ? 'a' : 'div';
    const href = link ? ` href="#/giocatore/${p.id}"` : '';
    const st = s || { goals: 0, apps: 0, w: 0, avg: 0, winRate: 0, d: 0 };
    return `<${tag} class="fut ${size}"${href}>
      <div class="fut-shine"></div>
      <div class="fut-top">
        <div class="fut-rating">${p.rating != null ? p.rating : '–'}</div>
        <div class="fut-role">${p.role}</div>
        ${p.number != null ? `<div class="fut-num">#${p.number}</div>` : ''}
      </div>
      <div class="fut-photo">${UI.avatar(p, 'fut')}</div>
      <div class="fut-name">${esc(BS.D.short(p))}</div>
      <div class="fut-stats">
        <div><b>${st.goals}</b><span>GOL</span></div>
        <div><b>${st.apps}</b><span>PRE</span></div>
        <div><b>${st.w}</b><span>VIT</span></div>
        <div><b>${U.num(st.avg, 2)}</b><span>MED</span></div>
        <div><b>${Math.round(st.winRate)}%</b><span>WIN</span></div>
        <div><b>${st.d}</b><span>PAR</span></div>
      </div>
    </${tag}>`;
  };

  UI.holders = (ids, size = 'sm') => {
    const D = BS.D;
    const ps = ids.map(id => D.player(id)).filter(Boolean);
    if (!ps.length) return '—';
    return ps.slice(0, 3).map(p => `<a class="holder" href="#/giocatore/${p.id}">${UI.avatar(p, size)}<span>${esc(D.short(p))}</span></a>`).join('') +
      (ps.length > 3 ? `<span class="holder-more">+${ps.length - 3} a pari merito</span>` : '');
  };

  BS.UI = UI;
})();
