/* =========================================================
   BELVESTATS — stats.js
   Motore statistico. NIENTE viene memorizzato: tutto è
   ricalcolato dai dati delle partite a ogni visualizzazione,
   quindi modifiche, eliminazioni e conversioni sono sempre
   coerenti.
   ========================================================= */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, D = BS.D;
  const S = {};
  const SIDES = ['A', 'B'];

  S.sideResult = (m, side) => {
    if (m.scoreA === m.scoreB) return 'D';
    return (side === 'A' ? m.scoreA > m.scoreB : m.scoreB > m.scoreA) ? 'W' : 'L';
  };
  S.gf = (m, side) => (side === 'A' ? m.scoreA : m.scoreB);
  S.ga = (m, side) => (side === 'A' ? m.scoreB : m.scoreA);

  S.chrono = ms => ms.slice().sort((x, y) => x.date.localeCompare(y.date) || String(x.createdAt).localeCompare(String(y.createdAt)));

  /* filter: {type:'all'|'season'|'month'|'range', seasonId, month:'YYYY-MM', from, to} */
  S.filter = (ms, f = {}) => ms.filter(m => {
    switch (f.type) {
      case 'season': return m.seasonId === f.seasonId;
      case 'month': return m.date.slice(0, 7) === f.month;
      case 'range': return (!f.from || m.date >= f.from) && (!f.to || m.date <= f.to);
      default: return true;
    }
  });

  S.totals = ms => {
    const goals = ms.reduce((a, m) => a + m.scoreA + m.scoreB, 0);
    return { n: ms.length, goals, avg: ms.length ? goals / ms.length : 0 };
  };

  const blank = id => ({ id, apps: 0, goals: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, avg: 0, winRate: 0, diff: 0, maxGoals: 0, maxGoalsMatch: null });

  /* Statistiche di tutti i giocatori ufficiali (gli ospiti sono esclusi) */
  S.playerTable = (db, ms) => {
    const map = new Map(db.players.map(p => [p.id, blank(p.id)]));
    for (const m of ms) {
      for (const side of SIDES) {
        const res = S.sideResult(m, side).toLowerCase();
        const gf = S.gf(m, side), ga = S.ga(m, side);
        for (const e of D.team(m, side).players) {
          if (e.kind !== 'p') continue;
          const s = map.get(e.id);
          if (!s) continue;
          s.apps++;
          s.goals += e.goals;
          s[res]++;
          s.gf += gf;
          s.ga += ga;
          if (e.goals > s.maxGoals) { s.maxGoals = e.goals; s.maxGoalsMatch = m.id; }
        }
      }
    }
    for (const s of map.values()) {
      s.avg = s.apps ? s.goals / s.apps : 0;
      s.winRate = s.apps ? (s.w / s.apps) * 100 : 0;
      s.diff = s.gf - s.ga;
    }
    return map;
  };

  /* Leader (con pari merito) per una chiave; minApps per medie e percentuali */
  S.leaders = (rows, key, minApps = 0) => {
    const el = rows.filter(r => r.apps > 0 && r.apps >= minApps && r[key] > 0);
    if (!el.length) return null;
    const max = Math.max(...el.map(r => r[key]));
    return { value: max, ids: el.filter(r => Math.abs(r[key] - max) < 1e-9).map(r => r.id) };
  };

  /* Serie consecutive (sulle presenze del giocatore) */
  S.streaks = (db, ms) => {
    const map = new Map();
    for (const m of S.chrono(ms)) {
      for (const side of SIDES) {
        const res = S.sideResult(m, side);
        for (const e of D.team(m, side).players) {
          if (e.kind !== 'p') continue;
          let s = map.get(e.id);
          if (!s) { s = { win: 0, bestWin: 0, unb: 0, bestUnb: 0, sc: 0, bestSc: 0 }; map.set(e.id, s); }
          s.win = res === 'W' ? s.win + 1 : 0;
          s.unb = res !== 'L' ? s.unb + 1 : 0;
          s.sc = e.goals > 0 ? s.sc + 1 : 0;
          s.bestWin = Math.max(s.bestWin, s.win);
          s.bestUnb = Math.max(s.bestUnb, s.unb);
          s.bestSc = Math.max(s.bestSc, s.sc);
        }
      }
    }
    return map;
  };

  S.records = (db, ms, minApps = 0) => {
    const rows = [...S.playerTable(db, ms).values()];
    const st = [...S.streaks(db, ms).entries()].map(([id, s]) => ({ id, apps: 1, bestWin: s.bestWin, bestSc: s.bestSc, bestUnb: s.bestUnb }));
    let single = null, top = null, margin = null;
    for (const m of ms) {
      for (const side of SIDES) {
        for (const e of D.team(m, side).players) {
          if (e.kind !== 'p' || !e.goals) continue;
          if (!single || e.goals > single.value) single = { value: e.goals, items: [{ id: e.id, matchId: m.id }] };
          else if (e.goals === single.value) single.items.push({ id: e.id, matchId: m.id });
        }
      }
      const g = m.scoreA + m.scoreB;
      if (g > 0) {
        if (!top || g > top.value) top = { value: g, ids: [m.id] };
        else if (g === top.value) top.ids.push(m.id);
      }
      const d = Math.abs(m.scoreA - m.scoreB);
      if (d > 0) {
        if (!margin || d > margin.value) margin = { value: d, ids: [m.id] };
        else if (d === margin.value) margin.ids.push(m.id);
      }
    }
    return {
      goals: S.leaders(rows, 'goals'),
      apps: S.leaders(rows, 'apps'),
      avg: S.leaders(rows, 'avg', minApps),
      wins: S.leaders(rows, 'w'),
      winRate: S.leaders(rows, 'winRate', minApps),
      single,
      topMatch: top,
      margin,
      winStreak: S.leaders(st, 'bestWin'),
      scoringStreak: S.leaders(st, 'bestSc'),
      unbeaten: S.leaders(st, 'bestUnb')
    };
  };

  S.AUTO_AWARDS = [
    { key: 'goals', title: 'Capocannoniere', icon: 'ball', min: false, fmt: v => v + ' gol' },
    { key: 'avg', title: 'Miglior media gol', icon: 'trending', min: true, fmt: v => U.num(v) + ' gol/partita' },
    { key: 'apps', title: 'Più presenze', icon: 'calendar', min: false, fmt: v => v + ' presenze' },
    { key: 'w', title: 'Più vittorie', icon: 'trophy', min: false, fmt: v => v + ' vittorie' },
    { key: 'winRate', title: 'Miglior win rate', icon: 'percent', min: true, fmt: v => U.pct(v) }
  ];

  S.autoAwards = (db, ms, minApps) => {
    const rows = [...S.playerTable(db, ms).values()];
    return S.AUTO_AWARDS.map(a => Object.assign({}, a, { leaders: S.leaders(rows, a.key, a.min ? minApps : 0) }));
  };

  /* Storico di un giocatore */
  S.history = (db, pid, ms) => {
    const out = [];
    for (const m of S.chrono(ms)) {
      const side = D.playerSide(m, pid);
      if (!side) continue;
      const team = D.team(m, side), opp = D.team(m, side === 'A' ? 'B' : 'A');
      const e = team.players.find(x => x.kind === 'p' && x.id === pid);
      out.push({ m, side, team, opp, res: S.sideResult(m, side), goals: e.goals, gf: S.gf(m, side), ga: S.ga(m, side) });
    }
    return out;
  };

  /* Scontri diretti: SOLO partite con i due giocatori in squadre avversarie */
  S.h2h = (db, pid, ms) => {
    const map = new Map();
    for (const h of S.history(db, pid, ms)) {
      for (const e of h.opp.players) {
        if (e.kind !== 'p') continue;
        let r = map.get(e.id);
        if (!r) { r = { id: e.id, n: 0, w: 0, d: 0, l: 0, my: 0, their: 0 }; map.set(e.id, r); }
        r.n++;
        r[h.res.toLowerCase()]++;
        r.my += h.goals;
        r.their += e.goals;
      }
    }
    return [...map.values()].filter(r => D.player(r.id)).sort((a, b) => b.n - a.n || b.w - a.w);
  };

  /* Statistiche di una formazione SALVATA: partite in cui tutti
     i suoi giocatori erano nella stessa squadra */
  S.lineupStats = (db, lu, ms) => {
    const r = { n: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, list: [] };
    if (!lu.playerIds.length) return r;
    for (const m of S.chrono(ms)) {
      for (const side of SIDES) {
        const ids = new Set(D.team(m, side).players.filter(e => e.kind === 'p').map(e => e.id));
        if (lu.playerIds.every(id => ids.has(id))) {
          const res = S.sideResult(m, side);
          r.n++;
          r[res.toLowerCase()]++;
          r.gf += S.gf(m, side);
          r.ga += S.ga(m, side);
          r.list.push({ m, side, res });
        }
      }
    }
    return r;
  };

  S.lineupsForTeam = (db, team) => {
    const ids = new Set(team.players.filter(e => e.kind === 'p').map(e => e.id));
    return db.lineups.filter(l => l.playerIds.every(id => ids.has(id)));
  };

  /* Ospiti raggruppati per nome (normalizzato) */
  S.guestGroups = db => {
    const map = new Map();
    for (const m of S.chrono(db.matches)) {
      for (const side of SIDES) {
        for (const e of D.team(m, side).players) {
          if (e.kind !== 'g') continue;
          const k = U.normName(e.name);
          let g = map.get(k);
          if (!g) { g = { key: k, name: e.name, entries: [], goals: 0, w: 0, d: 0, l: 0 }; map.set(k, g); }
          g.name = e.name;
          g.entries.push({ matchId: m.id, gid: e.gid, side, goals: e.goals, date: m.date, res: S.sideResult(m, side) });
          g.goals += e.goals;
          g[S.sideResult(m, side).toLowerCase()]++;
        }
      }
    }
    return [...map.values()].sort((a, b) => b.entries.length - a.entries.length || a.name.localeCompare(b.name, 'it'));
  };

  S.months = ms => [...new Set(ms.map(m => m.date.slice(0, 7)))].sort().reverse();

  BS.S = S;
})();
