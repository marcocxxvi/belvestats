/* =========================================================
   BELVESTATS — demo.js
   Dati dimostrativi: ogni elemento ha demo:true, così si
   distinguono da quelli reali e si rimuovono in un clic.
   ========================================================= */
(function () {
  'use strict';
  const BS = window.BS, U = BS.U, Store = BS.Store;

  const ROSTER = [
    ['Marco', 'Bianchi', 'Bomber', 9, 'ATT', 84],
    ['Luca', 'Esposito', '', 10, 'ATT', 81],
    ['Giuseppe', 'Romano', 'Peppe', 8, 'CEN', 79],
    ['Francesco', 'Colombo', 'Ciccio', 7, 'CEN', 77],
    ['Antonio', 'Ricci', '', 4, 'DIF', 74],
    ['Davide', 'Greco', 'Il Muro', 1, 'POR', 80],
    ['Andrea', 'Marino', '', 11, 'ATT', 76],
    ['Simone', 'Gallo', '', 5, 'DIF', 72],
    ['Matteo', 'Conti', 'Teo', 6, 'CEN', 75],
    ['Stefano', 'De Luca', '', 12, 'POR', 73],
    ['Alessandro', 'Costa', 'Ale', 3, 'DIF', 71],
    ['Nicola', 'Fontana', '', 17, 'CEN', 70]
  ];
  const WEIGHT = { ATT: 4.2, CEN: 2.4, DIF: 0.9, POR: 0.15 };
  const NOTES = ['', '', 'Campo pesante dopo la pioggia.', 'Partita tiratissima fino all\'ultimo.', '', 'Rimonta nel finale!', '', 'Si gioca col pallone nuovo.'];

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function build() {
    const r = rng(20261211);
    const pick = arr => arr[Math.floor(r() * arr.length)];
    const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const now = new Date().toISOString();

    const players = ROSTER.map(([firstName, lastName, nickname, number, role, rating]) => ({
      id: U.uid('p'), firstName, lastName, nickname, number, role, rating, photo: null, createdAt: now, demo: true
    }));

    // 16 giovedì a ritroso da oggi
    const dates = [];
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 3) % 7) - 1); // giovedì precedente
    for (let i = 0; i < 16; i++) {
      dates.unshift(d.toISOString().slice(0, 10));
      d.setDate(d.getDate() - 7);
    }
    const season = { id: U.uid('s'), name: 'Stagione Demo', startDate: dates[0], endDate: null, demo: true };

    const guestsPool = ['Gianni', 'Rocco', 'Il cugino di Peppe'];
    const matches = dates.map((date, mi) => {
      const format = mi % 5 === 3 ? 6 : 5;
      const n = format;
      const gk = shuffle(players.filter(p => p.role === 'POR'));
      const field = shuffle(players.filter(p => p.role !== 'POR'));
      const teamA = [gk[0]], teamB = [gk[1]];
      for (let i = 0; teamA.length < n || teamB.length < n; i++) {
        if (i >= field.length) break;
        (teamA.length <= teamB.length ? teamA : teamB).push(field[i]);
      }
      const entriesA = teamA.map(p => ({ kind: 'p', id: p.id, goals: 0, _w: WEIGHT[p.role] }));
      const entriesB = teamB.map(p => ({ kind: 'p', id: p.id, goals: 0, _w: WEIGHT[p.role] }));
      if (mi % 4 === 2) {
        const g = { kind: 'g', gid: U.uid('g'), name: guestsPool[mi % 3], goals: 0, _w: 1.6 };
        (r() < 0.5 ? entriesA : entriesB)[entriesA.length > n - 1 ? 1 : 0] = g; // sostituisce un giocatore di movimento
      }
      const score = () => Math.floor(r() * 7) + 2;
      const sA = score(), sB = r() < 0.18 ? sA : score();
      const assign = (entries, goals) => {
        const tot = entries.reduce((a, e) => a + e._w, 0);
        for (let g = 0; g < goals; g++) {
          let x = r() * tot;
          for (const e of entries) { x -= e._w; if (x <= 0) { e.goals++; break; } }
        }
        entries.forEach(e => { delete e._w; });
      };
      assign(entriesA, sA);
      assign(entriesB, sB);
      // dopo la sostituzione l'ospite potrebbe aver preso il posto del portiere: nessun problema
      const sumA = entriesA.reduce((a, e) => a + e.goals, 0);
      const sumB = entriesB.reduce((a, e) => a + e.goals, 0);
      return {
        id: U.uid('m'), date, name: mi === 15 ? 'Derby di fine anno' : '', notes: pick(NOTES), seasonId: season.id, format,
        scoreA: sumA, scoreB: sumB,
        teamA: { name: pick(['Bianchi', 'Squadra A', 'Verdi']), ownGoals: 0, players: entriesA },
        teamB: { name: pick(['Neri', 'Squadra B', 'Blu']), ownGoals: 0, players: entriesB },
        createdAt: now, updatedAt: now, demo: true
      };
    });
    matches.forEach(m => { if (m.teamA.name === m.teamB.name) { m.teamA.name = 'Squadra A'; m.teamB.name = 'Squadra B'; } });

    const lineups = [{ id: U.uid('l'), name: 'Demo · Attacco atomico', playerIds: [players[0].id, players[1].id], createdAt: now, demo: true }];
    const awards = [
      { id: U.uid('a'), type: 'mvp', title: 'MVP della serata', playerId: players[2].id, date: matches[14].date, matchId: matches[14].id, note: 'Ha dominato il centrocampo', demo: true },
      { id: U.uid('a'), type: 'simpatia', title: 'Premio simpatia', playerId: players[3].id, date: matches[10].date, matchId: null, note: '', demo: true }
    ];
    return { players, seasons: [season], matches, lineups, awards };
  }

  const Demo = {
    async confirmLoad() {
      const ok = await BS.UI.confirm({
        title: 'Caricare i dati demo?',
        message: '<p>Verranno aggiunti 12 giocatori, 16 partite, una stagione, una formazione e due premi <b>di prova</b>, marcati come "Demo".</p><p>I tuoi dati reali non vengono toccati e potrai rimuovere i demo con un clic da <b>Dati & Backup</b>.</p>',
        confirmText: 'Carica demo'
      });
      if (!ok) return;
      const demo = build();
      if (BS.D.commit(db => {
        db.players.push(...demo.players);
        db.seasons.push(...demo.seasons);
        db.matches.push(...demo.matches);
        db.lineups.push(...demo.lineups);
        db.awards.push(...demo.awards);
      })) {
        BS.UI.toast('Dati demo caricati. Esplora pure!', 'ok');
        BS.App.refreshChrome();
        BS.App.go('#/');
      }
    },

    async confirmRemove() {
      const db = Store.db;
      const n = { p: db.players.filter(x => x.demo).length, m: db.matches.filter(x => x.demo).length };
      const ok = await BS.UI.confirm({
        title: 'Rimuovere i dati demo?',
        message: `<p>Verranno eliminati ${n.p} giocatori demo, ${n.m} partite demo e le relative stagioni, formazioni e premi demo.</p><p>Se un giocatore demo compare in una tua partita reale, lì resterà come ospite (i risultati non cambiano).</p>`,
        confirmText: 'Rimuovi demo',
        danger: true
      });
      if (!ok) return;
      Store.snapshot('Prima della rimozione dei dati demo');
      if (BS.D.commit(d => {
        d.matches = d.matches.filter(m => !m.demo);
        d.players.filter(p => p.demo).map(p => p.id).forEach(id => BS.D._deletePlayerIn(d, id));
        const demoSeasons = new Set(d.seasons.filter(s => s.demo).map(s => s.id));
        d.matches.forEach(m => { if (demoSeasons.has(m.seasonId)) m.seasonId = null; });
        d.seasons = d.seasons.filter(s => !s.demo);
        d.lineups = d.lineups.filter(l => !l.demo);
        d.awards = d.awards.filter(a => !a.demo);
      })) {
        BS.UI.toast('Dati demo rimossi.', 'ok');
        BS.App.refreshChrome();
        BS.App.refresh();
      }
    }
  };

  BS.Demo = Demo;
})();
