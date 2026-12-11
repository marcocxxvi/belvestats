/* =========================================================
   BELVESTATS — data.js
   Lettura e modifica delle entità. Ogni modifica è una
   transazione: se il salvataggio fallisce, i dati in memoria
   tornano allo stato precedente.
   ========================================================= */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, Store = BS.Store;
  const D = {};

  const toast = (m, t, ms) => BS.UI && BS.UI.toast(m, t, ms);

  D.commit = fn => {
    if (Store.mode !== 'admin') {
      toast('Modalità consultazione: le modifiche non sono consentite su questo dispositivo.', 'err');
      return false;
    }
    const backup = JSON.stringify(Store.db);
    try {
      fn(Store.db);
    } catch (e) {
      console.error(e);
      Store.db = JSON.parse(backup);
      toast('Operazione non riuscita: ' + e.message, 'err', 6000);
      return false;
    }
    if (!Store.save()) {
      Store.db = JSON.parse(backup);
      return false;
    }
    return true;
  };

  /* ---------- Giocatori ---------- */
  D.player = id => Store.db.players.find(p => p.id === id) || null;
  D.full = p => (p ? [p.firstName, p.lastName].filter(Boolean).join(' ') : 'Giocatore rimosso');
  D.short = p => {
    if (!p) return '—';
    if (p.nickname) return p.nickname;
    return p.lastName ? p.firstName + ' ' + p.lastName.charAt(0) + '.' : p.firstName;
  };
  D.entryName = e => (e.kind === 'p' ? D.short(D.player(e.id)) : e.name);
  D.playersSorted = () => Store.db.players.slice().sort((a, b) => D.full(a).localeCompare(D.full(b), 'it'));

  D.savePlayer = data => {
    let saved = null;
    const ok = D.commit(db => {
      if (data.id) {
        const p = db.players.find(x => x.id === data.id);
        if (!p) throw new Error('giocatore non trovato');
        Object.assign(p, data);
        saved = p;
      } else {
        saved = Object.assign({ createdAt: new Date().toISOString(), demo: false }, data, { id: U.uid('p') });
        db.players.push(saved);
      }
    });
    return ok ? saved : null;
  };

  /* Eliminando un giocatore le partite NON perdono coerenza:
     le sue presenze diventano "ospite" con il suo nome, così
     risultati e marcatori restano corretti e potrà essere
     eventualmente riconvertito. */
  D._deletePlayerIn = (db, id) => {
    const p = db.players.find(x => x.id === id);
    if (!p) return;
    const name = D.full(p) || p.nickname || 'Giocatore rimosso';
    for (const m of db.matches) {
      for (const t of [m.teamA, m.teamB]) {
        t.players = t.players.map(e => (e.kind === 'p' && e.id === id ? { kind: 'g', gid: U.uid('g'), name, goals: e.goals } : e));
      }
    }
    db.lineups.forEach(l => { l.playerIds = l.playerIds.filter(x => x !== id); });
    db.lineups = db.lineups.filter(l => l.playerIds.length >= 2);
    db.awards = db.awards.filter(a => a.playerId !== id);
    db.players = db.players.filter(x => x.id !== id);
  };
  D.deletePlayer = id => D.commit(db => D._deletePlayerIn(db, id));

  /* ---------- Stagioni ---------- */
  D.season = id => Store.db.seasons.find(s => s.id === id) || null;
  D.seasonsSorted = () => Store.db.seasons.slice().sort((a, b) => b.startDate.localeCompare(a.startDate));
  D.seasonForDate = date => Store.db.seasons
    .filter(s => s.startDate <= date && (!s.endDate || date <= s.endDate))
    .sort((a, b) => b.startDate.localeCompare(a.startDate))[0] || null;
  D.currentSeason = () => D.seasonForDate(U.todayISO()) || D.seasonsSorted()[0] || null;

  D.saveSeason = data => {
    let saved = null;
    const ok = D.commit(db => {
      if (data.id) {
        const s = db.seasons.find(x => x.id === data.id);
        if (!s) throw new Error('stagione non trovata');
        Object.assign(s, data);
        saved = s;
      } else {
        saved = Object.assign({ demo: false }, data, { id: U.uid('s') });
        db.seasons.push(saved);
      }
    });
    return ok ? saved : null;
  };

  D.deleteSeason = id => D.commit(db => {
    db.matches.forEach(m => { if (m.seasonId === id) m.seasonId = null; });
    db.seasons = db.seasons.filter(s => s.id !== id);
  });

  D.assignSeasonsByDate = () => {
    let n = 0;
    const ok = D.commit(db => {
      for (const m of db.matches) {
        if (m.seasonId) continue;
        const s = D.seasonForDate(m.date);
        if (s) { m.seasonId = s.id; n++; }
      }
    });
    return ok ? n : -1;
  };

  /* ---------- Partite ---------- */
  D.match = id => Store.db.matches.find(m => m.id === id) || null;
  D.team = (m, side) => (side === 'A' ? m.teamA : m.teamB);
  D.teamName = (m, side) => D.team(m, side).name || 'Squadra ' + side;
  D.matchLabel = m => m.name || 'Partita del ' + U.fmtDate(m.date);
  D.playerSide = (m, pid) => {
    if (m.teamA.players.some(e => e.kind === 'p' && e.id === pid)) return 'A';
    if (m.teamB.players.some(e => e.kind === 'p' && e.id === pid)) return 'B';
    return null;
  };

  D.saveMatch = match => D.commit(db => {
    const i = db.matches.findIndex(m => m.id === match.id);
    if (i >= 0) db.matches[i] = match;
    else db.matches.push(match);
  });

  D.deleteMatch = id => D.commit(db => {
    db.matches = db.matches.filter(m => m.id !== id);
    db.awards.forEach(a => { if (a.matchId === id) a.matchId = null; });
  });

  /* ---------- Formazioni ricorrenti ---------- */
  D.lineup = id => Store.db.lineups.find(l => l.id === id) || null;
  D.saveLineup = data => {
    let saved = null;
    const ok = D.commit(db => {
      if (data.id) {
        const l = db.lineups.find(x => x.id === data.id);
        if (!l) throw new Error('formazione non trovata');
        Object.assign(l, data);
        saved = l;
      } else {
        saved = Object.assign({ createdAt: new Date().toISOString(), demo: false }, data, { id: U.uid('l') });
        db.lineups.push(saved);
      }
    });
    return ok ? saved : null;
  };
  D.deleteLineup = id => D.commit(db => { db.lineups = db.lineups.filter(l => l.id !== id); });

  /* ---------- Premi manuali ---------- */
  D.AWARD_TYPES = {
    mvp: { title: 'MVP della serata', icon: 'star' },
    spettacolare: { title: 'Giocatore più spettacolare', icon: 'zap' },
    simpatia: { title: 'Premio simpatia', icon: 'smile' },
    custom: { title: 'Riconoscimento speciale', icon: 'medal' }
  };
  D.saveAward = data => {
    let saved = null;
    const ok = D.commit(db => {
      if (data.id) {
        const a = db.awards.find(x => x.id === data.id);
        if (!a) throw new Error('premio non trovato');
        Object.assign(a, data);
        saved = a;
      } else {
        saved = Object.assign({ demo: false }, data, { id: U.uid('a') });
        db.awards.push(saved);
      }
    });
    return ok ? saved : null;
  };
  D.deleteAward = id => D.commit(db => { db.awards = db.awards.filter(a => a.id !== id); });

  /* ---------- Conversione ospite → giocatore ufficiale ----------
     Le voci ospite selezionate vengono SOSTITUITE (non copiate)
     da voci del giocatore: nessuna statistica duplicata. */
  D.guestConflicts = (targets, playerId) => {
    if (!playerId) return [];
    return targets.filter(t => {
      const m = D.match(t.matchId);
      return m && D.playerSide(m, playerId);
    }).map(t => t.matchId);
  };

  D.convertGuests = (targets, playerId) => {
    let converted = 0;
    const ok = D.commit(db => {
      if (!db.players.some(p => p.id === playerId)) throw new Error('giocatore di destinazione non trovato');
      const seenMatches = new Set();
      for (const t of targets) {
        const m = db.matches.find(x => x.id === t.matchId);
        if (!m) continue;
        if (seenMatches.has(m.id)) throw new Error('lo stesso giocatore non può comparire due volte nella partita del ' + U.fmtDate(m.date));
        if (D.playerSide(m, playerId)) throw new Error('il giocatore è già presente nella partita del ' + U.fmtDate(m.date));
        for (const team of [m.teamA, m.teamB]) {
          const i = team.players.findIndex(e => e.kind === 'g' && e.gid === t.gid);
          if (i >= 0) {
            team.players[i] = { kind: 'p', id: playerId, goals: team.players[i].goals };
            converted++;
            seenMatches.add(m.id);
          }
        }
      }
    });
    return ok ? converted : -1;
  };

  BS.D = D;
})();
