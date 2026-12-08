# Pickleball Scouting

Prototipo di app per lo scouting delle partite di pickleball e web component riusabile `<pb-shot-picker>`.
Lo scout tocca "Punto <giocatore>", sceglie il colpo e il punto viene inviato al **tracker**, che notifica gli iscritti.

Sito statico, nessun framework, nessun build.

## Struttura

```
index.html            pagina scouting (tabellone, bottoni punto, ultimi punti)
config.js             TRACKER_URL, ENDPOINT, SCOUT_TOKEN (override via ?tracker=)
src/app.js, app.css   logica e stile della pagina
src/pb-shot-picker.js web component (modale "con quale colpo?" + invio)
src/shots.js          catalogo colpi con pittogrammi (copia gemella di tracker/public/shots.js)
demo/component.html   demo del solo componente
test/                 test (npm test)
netlify.toml          deploy statico
```

## Installare l'app sullo smartphone

- **Android (Chrome)**: apri il sito, tocca il bottone "Installa app" in pagina oppure menu ⋮ → "Installa app" / "Aggiungi a schermata Home".
- **iPhone (Safari)**: apri il sito, tocca Condividi → "Aggiungi alla schermata Home".

Le icone si rigenerano con `node scripts/make-icons.mjs` (scrive in `icons/`). Il service worker `sw.js` è minimale (nessuna cache).

## Provarlo in locale

```
npx serve .          # oppure: python -m http.server 8000
```

Apri la pagina indicata e, per puntare a un tracker locale (`netlify dev` su porta 8888):

```
http://localhost:3000/?tracker=http://localhost:8888
```

L'URL passato in `?tracker=` viene salvato in `localStorage`; `?tracker=` (vuoto) ripristina il default.
Il tracker deve permettere l'origine dello scouting in `ALLOWED_ORIGINS` (CORS).
Stato partita (nomi, punteggio, ultimi punti) e' salvato nel browser.

## Usare il componente in un'altra app

```html
<script type="module" src="/src/pb-shot-picker.js"></script>

<pb-shot-picker id="p"
  winner="Gianluca" loser="Marco" team="A"
  team-a="Gianluca / Paolo" team-b="Marco / Luca"
  score-a="7" score-b="5"
  tournament="Open Firenze 2026" match="Semifinale · Campo 2"
  token="demo-token" endpoint="https://tracker.example/api/point"></pb-shot-picker>

<script>
  const p = document.getElementById('p');
  p.addEventListener('pb-point-sent', (e) => console.log('inviati a', e.detail.sent));
  p.addEventListener('pb-error', (e) => console.warn(e.detail.status, e.detail.message));
  p.open();
</script>
```

Se `endpoint` manca il componente non invia nulla: emette solo `pb-shot-selected` e si chiude.

### Attributi

| Attributo | Descrizione |
|---|---|
| `winner` | giocatore che ha vinto il punto |
| `loser` | giocatore che ha subito il punto (opzionale) |
| `team` | squadra vincente, `A` o `B` (default `A`) |
| `team-a`, `team-b` | nomi squadra, es. "Gianluca / Paolo" |
| `score-a`, `score-b` | punteggio dopo il punto |
| `tournament`, `match` | contesto della partita |
| `token` | inviato come `Authorization: Bearer <token>` |
| `endpoint` | URL della POST del punto |
| `open` | presente = modale aperta (metodi `open()` / `close()`) |

### Eventi

| Evento | detail |
|---|---|
| `pb-shot-selected` | evento da inviare (contratto sotto); `preventDefault()` per gestire l'invio da soli |
| `pb-point-sent` | risposta del server `{eventId, sent, removed, event}` |
| `pb-error` | `{status, message}` (status 0 = rete/timeout) |
| `pb-cancel` | nessuno |

### Contratto JSON inviato (POST)

```json
{
  "tournament": "Open Firenze 2026",
  "match": "Semifinale · Campo 2",
  "winner": "Gianluca",
  "loser": "Marco",
  "team": "A",
  "teamA": "Gianluca / Paolo",
  "teamB": "Marco / Luca",
  "score": [7, 5],
  "shot": "drive"
}
```

`shot` e' uno tra `drive, lob, drop, passante, volee, smash, dink, erne, atp, nd`. I campi senza valore sono omessi.
Il tema si personalizza con custom properties `--pb-*` (`--pb-team-a`, `--pb-court`, ...).

## Deploy su Netlify

1. Collega il repository a Netlify (nuovo sito da Git).
2. Nessun build command; publish directory `.` (gia' in `netlify.toml`).
3. Imposta `TRACKER_URL` in `config.js` con l'URL del sito tracker (oggi e' un placeholder) e
   aggiungi l'URL del sito scouting ad `ALLOWED_ORIGINS` del tracker.

Il `SCOUT_TOKEN` in `config.js` e' un token demo: in produzione va sostituito con quello configurato sul tracker.
