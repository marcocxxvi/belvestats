/* =========================================================
   BELVESTATS — utils.js
   Funzioni di supporto generiche (nessuna dipendenza).
   ========================================================= */
(function () {
  'use strict';
  const BS = (window.BS = window.BS || {});

  const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const MONTHS_SHORT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  const U = {
    MONTHS,
    MONTHS_SHORT,

    uid(prefix = 'id') {
      return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    },

    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
    },

    $(sel, root = document) { return root.querySelector(sel); },
    $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); },

    todayISO() {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },

    isISODate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); },

    fmtDate(iso) {
      if (!U.isISODate(iso)) return '—';
      const [y, m, d] = iso.split('-').map(Number);
      return d + ' ' + MONTHS_SHORT[m - 1] + ' ' + y;
    },

    fmtDateLong(iso) {
      if (!U.isISODate(iso)) return '—';
      const s = new Date(iso + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      return U.cap(s);
    },

    fmtDateTime(ts) {
      if (!ts) return '—';
      const d = new Date(ts);
      if (isNaN(d)) return '—';
      return d.toLocaleString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    },

    dayMonth(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      return { day: d, mon: MONTHS_SHORT[m - 1], year: y };
    },

    monthLabel(ym) {
      if (!ym) return '—';
      const [y, m] = ym.split('-');
      return U.cap(MONTHS[+m - 1]) + ' ' + y;
    },

    cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; },

    num(n, dec = 2) {
      return Number.isFinite(n) ? n.toLocaleString('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : '—';
    },

    pct(n) {
      return Number.isFinite(n) ? n.toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%' : '—';
    },

    int(v, def = 0) {
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? n : def;
    },

    normName(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); },

    initials(...parts) {
      const out = parts.filter(Boolean).map(s => String(s).trim().charAt(0)).join('').slice(0, 2).toUpperCase();
      return out || '?';
    },

    hue(str) {
      let h = 0;
      const s = String(str || '');
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return h % 360;
    },

    clone(o) { return JSON.parse(JSON.stringify(o)); },

    debounce(fn, ms = 200) {
      let t;
      return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
    },

    daysSince(ts) {
      if (!ts) return Infinity;
      return Math.floor((Date.now() - Date.parse(ts)) / 86400000);
    },

    bytes(n) {
      if (n < 1024) return n + ' B';
      if (n < 1048576) return (n / 1024).toFixed(1).replace('.', ',') + ' KB';
      return (n / 1048576).toFixed(2).replace('.', ',') + ' MB';
    },

    download(filename, content, mime = 'application/octet-stream') {
      const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 800);
    },

    /* CSV con separatore ";" e BOM: si apre correttamente in Excel italiano */
    toCSV(rows) {
      return '﻿' + rows.map(r => r.map(v => {
        const s = v == null ? '' : String(v);
        return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(';')).join('\r\n');
    },

    readFileText(file) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(r.error || new Error('Lettura del file non riuscita'));
        r.readAsText(file);
      });
    },

    /* Ritaglia al centro, ridimensiona e comprime una foto in JPEG.
       Risultato tipico: 10–25 KB, così localStorage non si satura. */
    resizeImage(file, size = 240, quality = 0.78) {
      return new Promise((resolve, reject) => {
        if (!file || !/^image\//.test(file.type)) return reject(new Error('Il file selezionato non è un\'immagine.'));
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          try {
            const s = Math.min(img.naturalWidth, img.naturalHeight);
            const sx = (img.naturalWidth - s) / 2;
            const sy = (img.naturalHeight - s) / 2;
            const c = document.createElement('canvas');
            c.width = c.height = size;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, size, size);
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
            let data = c.toDataURL('image/jpeg', quality);
            if (data.length > 45000) data = c.toDataURL('image/jpeg', 0.6);
            if (data.length > 45000) data = c.toDataURL('image/jpeg', 0.45);
            URL.revokeObjectURL(url);
            resolve(data);
          } catch (e) { URL.revokeObjectURL(url); reject(e); }
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Impossibile leggere l\'immagine.')); };
        img.src = url;
      });
    },

    parseQuery(qs) {
      const o = {};
      new URLSearchParams(qs || '').forEach((v, k) => { o[k] = v; });
      return o;
    },

    plural(n, one, many) { return n === 1 ? one : many; }
  };

  BS.U = U;
})();
