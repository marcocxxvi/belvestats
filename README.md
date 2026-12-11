# BELVESTATS

L'archivio ufficiale delle partite di calcio a 5/6/7 al campetto **Belvedere**.
Si scrive in HTML, CSS e JavaScript vanilla, gira tutto nel browser e si pubblica gratis su GitHub Pages.

---

## 1. Struttura dei file

```
belvestats/
├── index.html              Shell dell'app (sidebar, barra mobile, contenitori)
├── .nojekyll               Fa servire i file a GitHub Pages così come sono
├── assets/favicon.svg      Logo / icona
├── css/styles.css          Tutto il design (dark, antracite, verde acceso)
├── data/belvestats.json    Dati PUBBLICATI per i visitatori (facoltativo, vedi §5)
└── js/
    ├── utils.js            Funzioni di supporto (date, CSV, compressione foto…)
    ├── storage.js          localStorage, versione schema, migrazioni, backup, import/export
    ├── data.js             Modifiche ai dati (transazioni con rollback)
    ├── stats.js            Motore statistico: tutto ricalcolato dalle partite
    ├── ui.js               Icone, modali, notifiche, grafici SVG, campo, card stile FC
    ├── demo.js             Dati dimostrativi (marcati "demo", rimovibili)
    ├── app.js              Router, navigazione, banner, avvio
    └── views/              Una sezione per file (dashboard, giocatori, partite, …)
```

### Come sono separati codice e dati

- Il **codice** sta nei file del repository.
- I **dati** stanno nel browser, nella chiave `belvestats.db` di localStorage. Non sono mai dentro i file.
- Quando aggiorni i file su GitHub, la chiave non viene toccata: i dati restano.
- Il localStorage è legato al dominio (`tuonome.github.io`). Se cambi dominio o browser, o se cancelli i dati di navigazione, i dati **non** ti seguono. Per questo esistono i backup JSON.

### Modello dei dati (schema v1)

```js
{
  app: "belvestats", schemaVersion: 1,
  meta:     { createdAt, updatedAt, lastExportAt },
  settings: { minApps: 3, backupReminderDays: 14, defaultFormat: 5 },
  players:  [{ id, firstName, lastName, nickname, number, role: "POR|DIF|CEN|ATT", rating, photo, demo }],
  seasons:  [{ id, name, startDate, endDate|null, demo }],
  matches:  [{ id, date, name, notes, seasonId, format: 5|6|7, scoreA, scoreB,
               teamA: { name, ownGoals, players: [ {kind:"p", id, goals} | {kind:"g", gid, name, goals} ] },
               teamB: { … }, createdAt, updatedAt, demo }],
  lineups:  [{ id, name, playerIds: [] }],
  awards:   [{ id, type: "mvp|spettacolare|simpatia|custom", title, playerId, date, matchId, note }]
}
```

Le statistiche **non sono mai memorizzate**: vengono ricalcolate ogni volta dalle partite. Per questo le modifiche, le eliminazioni e le conversioni restano sempre coerenti.

`ownGoals` sono gli autogol **a favore** della squadra. Servono perché la somma dei marcatori torni con il risultato.

---

## 2. Pubblicazione su GitHub Pages

1. Crea un repository su GitHub, ad esempio `belvestats`. Può essere pubblico o privato: con un piano gratuito Pages richiede che sia pubblico.
2. Carica **il contenuto** della cartella `belvestats/`, non la cartella stessa. `index.html` deve stare nella radice del repository. Il modo più semplice: *Add file → Upload files* e trascini tutto. Includi anche il file nascosto `.nojekyll`.
3. Vai in *Settings → Pages*. In *Source* scegli **Deploy from a branch**, poi branch `main` e cartella `/ (root)`. Premi *Save*.
4. Dopo 1–2 minuti il sito è online su `https://TUONOME.github.io/belvestats/`.

### Aggiornare il codice in futuro

- Carica i nuovi file sopra i vecchi. **I dati non si perdono.**
- GitHub Pages può tenere in cache i file vecchi per circa 10 minuti. Per forzare l'aggiornamento, in `index.html` cambia `?v=1.0.0` in `?v=1.0.1` su tutte le righe `css`/`js`.
- Se un giorno cambierà la struttura dei dati, si alza `SCHEMA_VERSION` in `js/storage.js` e si aggiunge una funzione in `MIGRATIONS`. I dati esistenti e i backup vecchi vengono convertiti in automatico all'apertura.

> Puoi anche aprire `index.html` direttamente dal PC con doppio clic, senza server: funziona tutto tranne la lettura dei dati pubblicati (§5).

---

## 3. Gestire giocatori e partite

**Usa sempre lo stesso PC e lo stesso browser come "amministratore".**

### Giocatori
- **Nuovo giocatore**: il pulsante si trova nella sidebar, nella dashboard o nella sezione Giocatori. L'unico campo obbligatorio è il nome. La foto viene ritagliata e compressa automaticamente (circa 15 KB). Senza foto compare un avatar con le iniziali.
- **Modifica / Elimina**: si fa dal profilo del giocatore. Eliminandolo, le sue presenze passate diventano "ospite" con il suo nome, così risultati e marcatori restano corretti.
- Nella sezione Giocatori puoi cercare per nome, filtrare per ruolo e ordinare per statistiche.

### Registrare una partita (pulsante verde **+**)
1. **Info**: data, stagione (assegnata automaticamente in base alla data), nome facoltativo, formato e note.
2. **Formazioni**: cerca i giocatori della rosa e cliccali per aggiungerli. Per chi non è in rosa usa "Ospite". "Formazione…" richiama una formazione salvata, "Salva come formazione" ne crea una nuova.
3. **Risultato** con i pulsanti + / −.
4. **Marcatori**: i gol di ogni giocatore e gli eventuali autogol a favore. Se la somma non coincide con il risultato compare un avviso rosso e il salvataggio è bloccato. "Usa la somma come risultato" copia il totale dei marcatori nel risultato.
5. **Riepilogo** → *Rivedi e salva*. Si apre una finestra di conferma: puoi tornare indietro a correggere oppure confermare.

La partita in compilazione viene salvata come **bozza**: se chiudi la pagina per sbaglio, la ritrovi.

### Altre operazioni
- **Modificare o eliminare una partita**: apri la scheda dallo Storico. Per eliminarla bisogna scrivere ELIMINA. Le statistiche si ricalcolano da sole.
- **Ospiti → giocatori ufficiali**: nella sezione *Ospiti* premi "Converti" e scegli un nuovo giocatore o uno già in rosa. Le presenze vengono spostate, non copiate. Se il giocatore scelto era già in campo in una di quelle partite, quella partita viene esclusa, così non nascono duplicati.
- **Stagioni**: creale con data di inizio e (facoltativa) data di fine. "Assegna per data" sistema le partite vecchie.
- **Premi manuali**: si assegnano da *Premi*, dal profilo o dalla scheda partita. I premi automatici (capocannoniere, miglior media, più presenze, più vittorie, miglior win rate) si calcolano da soli per stagione e all-time. Media e win rate richiedono un minimo di presenze, modificabile in *Dati & Backup → Impostazioni*.
- **Dati demo**: dalla dashboard vuota o da *Dati & Backup*. Sono marcati "Demo" e si rimuovono con un clic senza toccare i dati reali.

---

## 4. Backup e ripristino

| Cosa | Dove | Note |
|---|---|---|
| **Backup completo** | Dati & Backup → *Scarica backup JSON* (anche dal banner di promemoria) | File `belvestats-backup-AAAA-MM-GG.json` con tutto, foto comprese. Conservalo su Drive, e-mail o chiavetta. |
| **Ripristino** | Dati & Backup → *Scegli file JSON* | Mostra un riepilogo e chiede conferma prima di sovrascrivere. Prima di importare crea un backup locale. I backup di versioni precedenti vengono migrati. |
| **Backup automatici locali** | Dati & Backup → elenco | Uno al giorno, più uno prima di import, reset e rimozione demo. Ne vengono tenuti 5. Stanno nello stesso browser, quindi **non** sostituiscono il JSON. |
| **CSV** | Classifiche / Storico / Dati & Backup | Separatore `;`, si aprono in Excel e Google Fogli. |

**Abitudine consigliata:** scarica un backup JSON dopo ogni serata. Il sito te lo ricorda ogni 14 giorni (intervallo modificabile).

**Dati danneggiati:** se i dati salvati non sono leggibili, il sito ripristina in automatico l'ultimo backup locale valido e conserva una copia dei dati originali, che puoi scaricare da *Dati & Backup*.

**Cambiare PC o browser:** scarica il backup dal vecchio, apri il sito sul nuovo e importalo.

---

## 5. Far vedere le statistiche agli amici (facoltativo)

I dati restano nel browser dell'amministratore. Gli amici che aprono il link dal loro telefono vedrebbero quindi un sito vuoto. Per mostrare loro i dati:

1. In *Dati & Backup → Pubblica per gli altri* scarica `belvestats.json`. Di default le foto sono escluse.
2. Su GitHub sostituisci il file `data/belvestats.json` con quello scaricato.
3. Chi apre il sito senza dati propri vede la **modalità consultazione**, in sola lettura, con i pulsanti di modifica nascosti.

Ripeti la procedura quando vuoi aggiornare la versione pubblica.

> ⚠️ Il file pubblicato è leggibile da chiunque abbia il link. Mettici solo ciò che il gruppo è d'accordo a rendere pubblico (nomi, soprannomi, foto). Credenziali e dati sensibili non vanno mai nel repository.

Se apri il sito da un dispositivo nuovo e vedi la modalità consultazione, il pulsante *Gestisci da questo dispositivo* copia i dati pubblicati in locale e ti fa amministratore su quel dispositivo.

---

## 6. Checklist di test

Le voci segnate con ✅ sono state verificate con test automatici su Chrome, desktop (1440 px) e smartphone (390 px).

| # | Verifica | Come provarla a mano |
|---|---|---|
| 1 ✅ | Registrare un giocatore | *Nuovo giocatore*, solo nome → compare in Giocatori. Numero 150 → errore. |
| 2 ✅ | Modificare un giocatore | Profilo → *Modifica* → cambia soprannome → aggiornato ovunque. |
| 3 ✅ | Una partita aggiorna tutte le statistiche | Registra un 3–2 → presenze, gol, V/P/S, GF/GS, media e win rate corretti nel profilo. |
| 4 ✅ | Marcatori = risultato | Risultato 3–2 con 2 gol assegnati → avviso rosso e salvataggio bloccato. |
| 5 ✅ | Classifiche corrette e ordinabili | Confronta con il profilo. Clic su "Pres." → ordinamento decrescente, secondo clic → crescente. |
| 6 ✅ | Ospiti esclusi dalle classifiche | Aggiungi un ospite con un gol → non compare in Classifiche, compare in Ospiti. |
| 7 ✅ | Conversione senza duplicazioni | Converti l'ospite → 1 presenza, gol trasferiti, l'ospite sparisce dall'elenco. |
| 8 ✅ | Modifica partita | Cambia un marcatore → statistiche e storico aggiornati. |
| 9 ✅ | Eliminazione partita | Elimina (scrivendo ELIMINA) → presenze e gol tornano indietro. |
| 10 ✅ | Filtri stagione / mese / periodo | Classifiche → Stagione, Mese, Periodo con date. |
| 11 ✅ | Export/import JSON | Scarica, modifica qualcosa, reimporta → torna com'era. Un file non valido viene rifiutato. |
| 12 ✅ | Smartphone e PC | Barra in basso con **+**, menu "Altro", nessuno scorrimento orizzontale. |
| 13 ✅ | Aggiornare il codice non cancella i dati | Ricarica la pagina o carica di nuovo i file → dati presenti. |
| 14 ✅ | Pubblicabile su GitHub Pages | Solo file statici, percorsi relativi, `.nojekyll` incluso. |
| + ✅ | Dati corrotti | Recupero automatico dall'ultimo backup locale con avviso. |
| + ✅ | Formazioni ricorrenti | Salvala dalla partita, poi *Usa* dalla sezione Formazioni → giocatori precaricati. |
| + ✅ | Modalità consultazione | Con `data/belvestats.json` pubblicato, un browser senza dati vede tutto in sola lettura. |
| + | Foto | Carica una foto grande dal telefono → viene ridotta a circa 15 KB (vedi lo spazio in Dati & Backup). |
| + | Backup ricordato | Con il promemoria a 14 giorni, il banner compare finché non scarichi un backup. |

---

*Belvestats non ha backend, account o tracciamento: è tutto nel tuo browser. Font: Barlow Condensed e Inter (Google Fonts). Se non sono raggiungibili, il sito usa i font di sistema.*
