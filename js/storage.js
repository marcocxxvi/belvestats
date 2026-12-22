/* =========================================================
   BELVESTATS — storage.js
   Persistenza su localStorage, versione dello schema,
   migrazioni, backup locali, import/export JSON.

   I DATI NON STANNO MAI NEI FILE DEL SITO: vivono nel browser
   sotto la chiave "belvestats.db". Aggiornare i file su GitHub
   non tocca questa chiave.
   ========================================================= */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U;

  const KEY = 'belvestats.db';
  const SNAP_KEY = 'belvestats.snapshots';
  const DRAFT_KEY = 'belvestats.draft';
  const CORRUPT_KEY = 'belvestats.corrupt';
  const PREFS_KEY = 'belvestats.prefs';
  const SCHEMA_VERSION = 1;
  const MAX_SNAPSHOTS = 5;
  const PUBLISHED_URL = 'data/belvestats.json';
  const ROLES = ['POR', 'DIF', 'CEN', 'ATT'];
  const FORMATS = [5, 6, 7];

  const nowISO = () => new Date().toISOString();
  const str = (v, max = 200) => (v == null ? '' : String(v)).trim().slice(0, max);
  const clampInt = (v, lo, hi) => {
    if (v === '' || v == null) return null;
    const n = parseInt(v, 10);
    if (!Number.isFinite(n)) return null;
    return Math.min(hi, Math.max(lo, n));
  };
  const nonNeg = v => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? Math.min(n, 99) : 0;
  };

  function emptyDB() {
    const now = nowISO();
    return {
      app: 'belvestats',
      schemaVersion: SCHEMA_VERSION,
      meta: { createdAt: now, updatedAt: now, lastExportAt: null },
      settings: { minApps: 3, backupReminderDays: 14, defaultFormat: 5 },
      players: [],
      seasons: [],
      matches: [],
      lineups: [],
      awards: []
    };
  }

  /* ---------- MIGRAZIONI ----------
     Ogni funzione porta i dati dalla versione N alla N+1.
     Per una futura v2: aggiungere  1: db => { ...; db.schemaVersion = 2; return db; }
     e portare SCHEMA_VERSION a 2. */
  const MIGRATIONS = {
    0: db => {
      // Dati senza versione (bozze o file creati a mano): si normalizzano in sanitize()
      db = db && typeof db === 'object' ? db : {};
      db.schemaVersion = 1;
      return db;
    }
  };

  function migrate(db) {
    if (!db || typeof db !== 'object' || Array.isArray(db)) throw new Error('formato dei dati non valido');
    let v = Number.isInteger(db.schemaVersion) ? db.schemaVersion : 0;
    if (v > SCHEMA_VERSION) {
      throw new Error('i dati usano lo schema v' + v + ', più recente di questa versione del sito (v' + SCHEMA_VERSION + '). Aggiorna i file del sito.');
    }
    while (v < SCHEMA_VERSION) {
      const fn = MIGRATIONS[v];
      if (!fn) throw new Error('migrazione mancante dalla versione ' + v);
      db = fn(db);
      v = db.schemaVersion;
    }
    return db;
  }

  /* ---------- VALIDAZIONE / PULIZIA ----------
     Ricostruisce un database pulito da qualunque input,
     scartando ciò che non è valido e annotando gli avvisi. */
  function sanitize(input) {
    const warnings = [];
    const db = emptyDB();
    const now = nowISO();
    const arr = k => {
      if (Array.isArray(input[k])) return input[k];
      if (input[k] != null) warnings.push('Sezione "' + k + '" non valida: ignorata.');
      return [];
    };

    db.meta = Object.assign(db.meta, typeof input.meta === 'object' && input.meta ? input.meta : {});
    const st = typeof input.settings === 'object' && input.settings ? input.settings : {};
    db.settings.minApps = clampInt(st.minApps, 0, 50) ?? 3;
    db.settings.backupReminderDays = clampInt(st.backupReminderDays, 0, 365) ?? 14;
    db.settings.defaultFormat = FORMATS.includes(+st.defaultFormat) ? +st.defaultFormat : 5;

    // Giocatori
    const pids = new Set();
    for (const p of arr('players')) {
      if (!p || !p.id || pids.has(String(p.id)) || !(str(p.firstName) || str(p.nickname))) {
        warnings.push('Un giocatore non valido è stato scartato.');
        continue;
      }
      pids.add(String(p.id));
      db.players.push({
        id: String(p.id),
        firstName: str(p.firstName, 40) || str(p.nickname, 40),
        lastName: str(p.lastName, 40),
        nickname: str(p.nickname, 30),
        number: clampInt(p.number, 0, 99),
        role: ROLES.includes(p.role) ? p.role : 'CEN',
        rating: clampInt(p.rating, 1, 99),
        photo: typeof p.photo === 'string' && p.photo.startsWith('data:image/') ? p.photo : null,
        createdAt: p.createdAt || now,
        demo: !!p.demo
      });
    }

    // Stagioni
    const sids = new Set();
    for (const s of arr('seasons')) {
      if (!s || !s.id || sids.has(String(s.id)) || !str(s.name) || !U.isISODate(s.startDate)) {
        warnings.push('Una stagione non valida è stata scartata.');
        continue;
      }
      sids.add(String(s.id));
      db.seasons.push({
        id: String(s.id),
        name: str(s.name, 60),
        startDate: s.startDate,
        endDate: U.isISODate(s.endDate) ? s.endDate : null,
        demo: !!s.demo
      });
    }

    // Partite
    const mids = new Set();
    for (const m of arr('matches')) {
      if (!m || !m.id || mids.has(String(m.id)) || !U.isISODate(m.date)) {
        warnings.push('Una partita non valida è stata scartata.');
        continue;
      }
      mids.add(String(m.id));
      const seen = new Set();
      const team = (t, fallback) => {
        t = t && typeof t === 'object' ? t : {};
        const players = [];
        for (const e of Array.isArray(t.players) ? t.players : []) {
          if (!e) continue;
          if (e.kind === 'p' && pids.has(String(e.id))) {
            if (seen.has(String(e.id))) { warnings.push('Giocatore duplicato in una partita: rimosso.'); continue; }
            seen.add(String(e.id));
            players.push({ kind: 'p', id: String(e.id), goals: nonNeg(e.goals) });
          } else if (e.kind === 'g' && str(e.name)) {
            players.push({ kind: 'g', gid: e.gid ? String(e.gid) : U.uid('g'), name: str(e.name, 40), goals: nonNeg(e.goals) });
          } else if (e.kind === 'p') {
            warnings.push('Un giocatore non più esistente è stato trasformato in ospite.');
            players.push({ kind: 'g', gid: U.uid('g'), name: str(e.name, 40) || 'Giocatore rimosso', goals: nonNeg(e.goals) });
          }
        }
        return { name: str(t.name, 30) || fallback, ownGoals: nonNeg(t.ownGoals), players };
      };
      const match = {
        id: String(m.id),
        date: m.date,
        name: str(m.name, 60),
        notes: str(m.notes, 1000),
        seasonId: m.seasonId && sids.has(String(m.seasonId)) ? String(m.seasonId) : null,
        format: FORMATS.includes(+m.format) ? +m.format : 5,
        scoreA: nonNeg(m.scoreA),
        scoreB: nonNeg(m.scoreB),
        teamA: team(m.teamA, 'Squadra A'),
        teamB: team(m.teamB, 'Squadra B'),
        createdAt: m.createdAt || now,
        updatedAt: m.updatedAt || m.createdAt || now,
        demo: !!m.demo
      };
      const sum = t => t.players.reduce((a, e) => a + e.goals, 0) + t.ownGoals;
      if (sum(match.teamA) !== match.scoreA || sum(match.teamB) !== match.scoreB) {
        warnings.push('La partita del ' + U.fmtDate(match.date) + ' ha marcatori che non coincidono con il risultato: correggila dallo storico.');
      }
      db.matches.push(match);
    }

    // Formazioni ricorrenti
    for (const l of arr('lineups')) {
      if (!l || !l.id || !str(l.name)) { warnings.push('Una formazione non valida è stata scartata.'); continue; }
      const ids = [...new Set((Array.isArray(l.playerIds) ? l.playerIds : []).map(String).filter(id => pids.has(id)))];
      if (ids.length < 2) { warnings.push('La formazione "' + str(l.name) + '" aveva meno di 2 giocatori validi: scartata.'); continue; }
      db.lineups.push({ id: String(l.id), name: str(l.name, 40), playerIds: ids, createdAt: l.createdAt || now, demo: !!l.demo });
    }

    // Premi manuali
    for (const a of arr('awards')) {
      if (!a || !a.id || !pids.has(String(a.playerId)) || !str(a.title)) { warnings.push('Un premio non valido è stato scartato.'); continue; }
      db.awards.push({
        id: String(a.id),
        type: ['mvp', 'spettacolare', 'simpatia', 'custom'].includes(a.type) ? a.type : 'custom',
        title: str(a.title, 50),
        playerId: String(a.playerId),
        date: U.isISODate(a.date) ? a.date : U.todayISO(),
        matchId: a.matchId && mids.has(String(a.matchId)) ? String(a.matchId) : null,
        note: str(a.note, 200),
        demo: !!a.demo
      });
    }

    return { db, warnings };
  }

  /* ---------- accesso a localStorage ---------- */
  let lsOK = true;
  try {
    const k = '__belvestats_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
  } catch (e) { lsOK = false; }

  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { localStorage.setItem(k, v); },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  const toast = (msg, type, ms) => { if (BS.UI && BS.UI.toast) BS.UI.toast(msg, type, ms); };

  const Store = {
    SCHEMA_VERSION,
    PUBLISHED_URL,
    ROLES,
    FORMATS,
    db: emptyDB(),
    mode: 'admin',          // 'admin' = dati locali modificabili; 'viewer' = dati pubblicati in sola lettura
    storageAvailable: lsOK,
    loadError: null,
    warnings: [],
    publishedAt: null,
    emptyDB,
    sanitize,
    migrate,

    async init() {
      const raw = lsOK ? ls.get(KEY) : null;
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const before = Number.isInteger(parsed.schemaVersion) ? parsed.schemaVersion : 0;
          const { db, warnings } = sanitize(migrate(parsed));
          this.db = db;
          this.warnings = warnings;
          this.mode = 'admin';
          if (before !== SCHEMA_VERSION) {
            this._pushSnapshot(raw, 'Prima della migrazione v' + before + ' → v' + SCHEMA_VERSION);
            this.save();
          }
        } catch (err) {
          console.error('[Belvestats] dati non leggibili', err);
          try { ls.set(CORRUPT_KEY, raw); } catch (e) { /* spazio esaurito */ }
          this.mode = 'admin';
          let restored = false;
          for (const s of this.snapshots()) {
            try {
              const { db } = sanitize(migrate(JSON.parse(s.data)));
              this.db = db;
              this.save();
              this.loadError = 'I dati salvati risultavano danneggiati (' + err.message + '). È stato ripristinato automaticamente il backup locale del ' + U.fmtDateTime(s.at) + '. Una copia dei dati originali è stata conservata.';
              restored = true;
              break;
            } catch (e) { /* prova il successivo */ }
          }
          if (!restored) {
            this.db = emptyDB();
            this.loadError = 'Impossibile leggere i dati salvati (' + err.message + '). Una copia è stata conservata: puoi ripristinare un backup JSON dalla sezione Dati & Backup.';
          }
        }
        this.autoSnapshot();
        return;
      }

      // Nessun dato locale: si prova a leggere i dati pubblicati (modalità consultazione)
      try {
        if (location.protocol.startsWith('http')) {
          const res = await fetch(PUBLISHED_URL + '?t=' + Date.now(), { cache: 'no-store' });
          if (res.ok) {
            const json = await res.json();
            const { db } = sanitize(migrate(json));
            if (db.players.length || db.matches.length) {
              this.db = db;
              this.mode = 'viewer';
              this.publishedAt = json.exportedAt || null;
              return;
            }
          }
        }
      } catch (e) { /* file assente o non valido: si parte vuoti */ }

      this.db = emptyDB();
      this.mode = 'admin';
    },

    hasData() { return this.db.players.length > 0 || this.db.matches.length > 0; },

    /* Su un dispositivo con dati locali controlla se su GitHub è stata
       pubblicata una versione più recente e diversa (es. aggiornata da un
       altro dispositivo). Restituisce {db, exportedAt} oppure null. */
    async checkPublished() {
      if (this.mode !== 'admin' || !location.protocol.startsWith('http')) return null;
      try {
        const res = await fetch(PUBLISHED_URL + '?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) return null;
        const json = await res.json();
        const exportedAt = json.exportedAt;
        if (!exportedAt || !(Date.parse(exportedAt) > Date.parse(this.db.meta.updatedAt || 0))) return null;
        const { db } = sanitize(migrate(json));
        if (!db.players.length && !db.matches.length) return null;
        const sig = d => JSON.stringify([
          d.players.map(p => Object.assign({}, p, { photo: null, createdAt: null })),
          d.matches, d.seasons, d.lineups, d.awards
        ]);
        const photos = d => d.players.filter(p => p.photo).length;
        if (sig(db) === sig(this.db) && photos(db) <= photos(this.db)) return null;
        return { db, exportedAt };
      } catch (e) { return null; }
    },

    save() {
      if (this.mode !== 'admin') return false;
      if (!lsOK) {
        toast('Il browser non consente il salvataggio locale (navigazione privata?). Le modifiche andranno perse.', 'err', 7000);
        return false;
      }
      this.db.meta.updatedAt = nowISO();
      const data = JSON.stringify(this.db);
      try {
        ls.set(KEY, data);
        return true;
      } catch (e) {
        // Spazio esaurito: si sacrificano i backup automatici locali
        try {
          ls.del(SNAP_KEY);
          ls.set(KEY, data);
          toast('Spazio quasi esaurito: i backup automatici locali sono stati rimossi. Esporta subito un backup JSON.', 'warn', 8000);
          return true;
        } catch (e2) {
          toast('Spazio di archiviazione esaurito: impossibile salvare. Rimuovi alcune foto o esporta e alleggerisci i dati.', 'err', 9000);
          return false;
        }
      }
    },

    /* --- backup automatici locali (ultimi 5) --- */
    snapshots() {
      try {
        const list = JSON.parse(ls.get(SNAP_KEY) || '[]');
        return Array.isArray(list) ? list : [];
      } catch (e) { return []; }
    },

    _pushSnapshot(data, reason) {
      if (!lsOK) return false;
      let counts = { players: 0, matches: 0 };
      try { const p = JSON.parse(data); counts = { players: (p.players || []).length, matches: (p.matches || []).length }; } catch (e) { /* ignore */ }
      let list = this.snapshots();
      list.unshift({ at: nowISO(), reason, players: counts.players, matches: counts.matches, data });
      list = list.slice(0, MAX_SNAPSHOTS);
      while (list.length) {
        try { ls.set(SNAP_KEY, JSON.stringify(list)); return true; } catch (e) { list.pop(); }
      }
      return false;
    },

    snapshot(reason = 'Manuale') {
      if (this.mode !== 'admin' || !this.hasData()) return false;
      return this._pushSnapshot(JSON.stringify(this.db), reason);
    },

    autoSnapshot() {
      if (this.mode !== 'admin' || !this.hasData()) return;
      const last = this.snapshots()[0];
      if (!last || Date.now() - Date.parse(last.at) > 20 * 3600 * 1000) this.snapshot('Automatico giornaliero');
    },

    restoreSnapshot(index) {
      const s = this.snapshots()[index];
      if (!s) throw new Error('Backup locale non trovato.');
      const { db } = sanitize(migrate(JSON.parse(s.data)));
      this.replace(db, 'Prima del ripristino di un backup locale');
    },

    /* --- sostituzione completa dei dati (import, ripristino) --- */
    replace(newDb, reason) {
      if (this.mode === 'admin' && this.hasData()) this.snapshot(reason || 'Prima della sostituzione dei dati');
      this.db = newDb;
      this.mode = 'admin';
      this.draft.clear();
      return this.save();
    },

    activateAdmin() {
      this.mode = 'admin';
      return this.save();
    },

    resetAll() {
      this.snapshot('Prima della cancellazione totale');
      const settings = this.db.settings;
      this.db = emptyDB();
      this.db.settings = settings;
      this.draft.clear();
      return this.save();
    },

    /* --- esportazione --- */
    exportObject({ includePhotos = true } = {}) {
      const o = U.clone(this.db);
      o.exportedAt = nowISO();
      if (!includePhotos) o.players.forEach(p => { p.photo = null; });
      return o;
    },

    exportFile({ includePhotos = true, filename } = {}) {
      const o = this.exportObject({ includePhotos });
      U.download(filename || 'belvestats-backup-' + U.todayISO() + '.json', JSON.stringify(o, null, 2), 'application/json');
      if (includePhotos && this.mode === 'admin') {
        this.db.meta.lastExportAt = o.exportedAt;
        this.save();
      }
    },

    parseImport(text) {
      let json;
      try { json = JSON.parse(text); } catch (e) { throw new Error('Il file non è un JSON valido.'); }
      if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error('Il file non contiene un oggetto dati valido.');
      if (json.app && json.app !== 'belvestats') throw new Error('Il file non è un backup di Belvestats.');
      if (!json.app && !Array.isArray(json.players) && !Array.isArray(json.matches)) throw new Error('Il file non contiene dati Belvestats riconoscibili.');
      const fromVersion = Number.isInteger(json.schemaVersion) ? json.schemaVersion : 0;
      const { db, warnings } = sanitize(migrate(json));
      return {
        db,
        warnings,
        info: {
          exportedAt: json.exportedAt || null,
          fromVersion,
          players: db.players.length,
          matches: db.matches.length,
          seasons: db.seasons.length,
          lineups: db.lineups.length,
          awards: db.awards.length
        }
      };
    },

    usage() {
      let total = 0, main = 0, snaps = 0;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k || !k.startsWith('belvestats.')) continue;
          const size = (k.length + (localStorage.getItem(k) || '').length) * 2;
          total += size;
          if (k === KEY) main = size;
          if (k === SNAP_KEY) snaps = size;
        }
      } catch (e) { /* ignore */ }
      const photos = this.db.players.reduce((a, p) => a + (p.photo ? p.photo.length * 2 : 0), 0);
      return { total, main, snaps, photos, quota: 5 * 1024 * 1024 };
    },

    hasCorruptCopy() { return !!ls.get(CORRUPT_KEY); },
    downloadCorruptCopy() {
      const raw = ls.get(CORRUPT_KEY);
      if (raw) U.download('belvestats-dati-originali-' + U.todayISO() + '.json', raw, 'application/json');
    },

    /* --- bozza della partita in compilazione --- */
    draft: {
      get() { try { return JSON.parse(ls.get(DRAFT_KEY) || 'null'); } catch (e) { return null; } },
      set(d) { try { ls.set(DRAFT_KEY, JSON.stringify(d)); } catch (e) { /* ignore */ } },
      clear() { ls.del(DRAFT_KEY); }
    },

    /* --- preferenze di interfaccia (non fanno parte dei dati) --- */
    prefs: {
      get(k, def) { try { const p = JSON.parse(ls.get(PREFS_KEY) || '{}'); return k in p ? p[k] : def; } catch (e) { return def; } },
      set(k, v) { try { const p = JSON.parse(ls.get(PREFS_KEY) || '{}'); p[k] = v; ls.set(PREFS_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ } }
    }
  };

  BS.Store = Store;
})();
