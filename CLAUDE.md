# TinyLibretto

## ⛔ Regole assolute (leggere prima di tutto)

- **MAI fare `git commit`, `git push`, aprire/modificare pull request, fare merge o rebase senza chiedere conferma esplicita a Daniele nella chat, ogni singola volta.** Un "sì" vale solo per l'azione chiesta, non per le successive.
- **MAI modificare questo `CLAUDE.md` senza chiedere conferma.** Proponi la modifica, mostra cosa cambierebbe, aspetta il sì.
  - **Eccezione:** la sezione **Storico** e i dati di stato (versione cache del SW, branch in corso, file del progetto) li aggiorna Claude da solo, senza chiedere, dopo ogni modifica rilevante. Committare resta comunque soggetto a conferma.
- Rispondi sempre in italiano.

## Cos'è

PWA leggera per tenere il libretto universitario: registro esami, media ponderata, proiezione del voto di laurea, esami pianificati, statistiche, simulatore, import/export CSV, modalità demo. Niente account, niente server, niente tracciamento: tutto in `localStorage`.

- Repo: https://github.com/DanieleSimula/TinyLibretto
- Online (GitHub Pages da `main`): https://danielesimula.github.io/TinyLibretto/
- Licenza MIT. README bilingue (inglese + italiano).
- Uso principale: **iPhone, app installata sulla Home (standalone)**. Le correzioni vanno verificate pensando a iOS Safari/PWA.

## Stack e file

HTML/CSS/JS vanilla, nessun build, nessuna dipendenza (solo il font Archivo da Google Fonts per il design Beta).

| File | Ruolo |
|---|---|
| `index.html` | Markup di tutta l'app; nel `<head>` uno script applica il design scelto **prima** del disegno |
| `js/*.js` | La logica, divisa per argomento in 18 script normali (non moduli) caricati in ordine da `index.html`; `avvio.js` per ultimo. Mappa dei file nella pagina Notion "Architettura" (sotto Uni / Personale / Tinylibretto) |
| `style.css` | Design **Classico** (predefinito) |
| `segreteria.css` | Design **Beta** (ex "Segreteria"), **disattivato**: resta nel codice ma non si può scegliere |
| `version.js` | Numero di versione dell'app (`APP_VERSION`, semver). Compare nel footer delle Impostazioni. Dopo ogni modifica dell'app va aggiornato |
| `sw.js` | Service worker, cache offline |
| `prompt-ai.txt` | Testo del prompt "Copia prompt per l'AI" per l'import; caricato da `app.js` all'avvio. Dopo ogni modifica aumenta la versione in `sw.js` |
| `novita.txt` | Annuncio "Novità" mostrato una volta dopo un aggiornamento, **solo nel design Classico**. Il titolo (prima riga non commentata) fa da versione: cambiandolo l'annuncio ricompare. Voci con `- `. Non compare a chi apre l'app per la prima volta. Dopo ogni modifica aumenta la versione in `sw.js` |
| `manifest.json`, `icon*.png/svg`, `favicon.svg`, `apple-touch-icon.png` | PWA e icone |

### Server di test
`python server.py` (porta 8000, oppure `python server.py 8080`). Serve la cartella del progetto senza cache HTTP, apre il browser e stampa l'indirizzo per il telefono sulla stessa Wi-Fi. Ctrl+C per fermarlo.
- Il service worker resta in cache: se non vedi le modifiche, ricarica forzando (Ctrl+Shift+R) o aumenta la versione in `sw.js`.
- Dal telefono via IP di rete (HTTP) il service worker non parte: offline e barra "Nuova versione" si provano solo su localhost o GitHub Pages.

### Dati in `localStorage`
- `libretto_esami` — elenco esami
- `libretto_settings` — impostazioni (incluso `design`: `classico` / `segreteria`)
- `libretto_demo` — stato modalità demo
- `libretto_novita_vista` — titolo dell'ultimo annuncio Novità già visto

Non cambiare nomi o formato di queste chiavi senza migrazione: gli utenti hanno dati salvati.

## Convenzioni importanti

- **Versione: a ogni modifica dell'app aggiorna `APP_VERSION` in `version.js`** (semver: nuova funzione → minore, fix o refactor → patch, cambio che rompe qualcosa → maggiore). Il titolo di ogni commit che cambia l'app inizia con `vX.Y.Z`. La versione è separata dal contatore `CACHE` di `sw.js`: vanno aggiornati tutti e due.
- **Service worker: a ogni modifica di un file in cache, incrementa `CACHE` in `sw.js`** (`tinylibretto-vN`, ora **v20**), altrimenti l'app installata non si aggiorna. Se aggiungi un file all'app, aggiungilo anche a `FILES`.
- Aggiornamenti: quando arriva un SW nuovo compare la barra "Nuova versione disponibile" (controllo a ogni ritorno in primo piano). Chi aveva la v1 viene ricaricato una volta sola.
- **Design**: si usa solo il **Classico**. Il Beta è **disattivato** (`window.BETA_ATTIVO = false` nel `<head>` di `index.html`): la scelta in Impostazioni è nascosta e chi l'aveva scelto torna al Classico. Il codice del Beta resta (`segreteria.css`, regole `data-design`) ma probabilmente verrà accantonato: le modifiche di UI vanno fatte solo su `style.css`. Il classico contiene regole di compatibilità per il markup nato col Beta.
- **Numeri**: a schermo decimali con la virgola; l'export CSV resta col punto.
- **CSV**: colonne `Esame, Voto, CFU, Data`. Import da file, da testo incollato o tramite il prompt "Copia prompt per l'AI". All'import si sceglie "Aggiungi ai miei" (salta esami con lo stesso nome) o "Sostituisci tutto".
- **iPhone**:
  - altezza dell'app nella variabile `--app-h`; in standalone verticale usa `screen.height` (innerHeight su iOS PWA è corto di 62px → fascia nera sotto le schede)
  - niente zoom: `touch-action` sugli elementi, blocco del doppio tocco, campi a **16px** (sotto iOS zooma al focus)
  - niente testo selezionabile con pressione lunga (campi esclusi)
- Testi dell'interfaccia e commenti nel codice in italiano.
- Codice semplice e "lazy": deve funzionare, non essere lo stato dell'arte.

## Git

- Branch principale: `main` (pubblicato su GitHub Pages).
- Lavoro su branch dedicati (`design/…`, `fix/…`, `aggiornamento/…`) e merge in `main` via PR.
- Messaggi di commit **in italiano**, titolo descrittivo, corpo a punti che spiega il perché; terminano con la riga `Co-Authored-By` di Claude.
- Ricorda: commit, push e PR **solo dopo conferma** (vedi regole in cima).

## Storico

- **2026-05-05** — Primo rilascio: app con tema blu notte + oro, README.
- **2026-11-05** — Redesign "Segreteria" (bianco/nero, un solo accento arancio, font Archivo, niente ombre/angoli), barra "Nuova versione disponibile", SW con `cache: 'reload'`. Poi il redesign diventa **design beta selezionabile** e il classico resta predefinito (PR #1).
- **2026-11-05** — Fix fascia nera in fondo alla PWA su iPhone (`--app-h`, poi `screen.height` in standalone) (PR #2).
- **2026-11-07** — Import da AI (prompt + incolla CSV), scelta aggiungi/sostituisci all'import, "Segreteria" rinominato "Beta" con tab bar fluttuante a sole icone, niente zoom col doppio tocco. SW v11.
- **2026-11-17** — Classico: tab bar fluttuante "liquid glass" stile iOS 26 con bolla che segue il dito; niente selezione testo né zoom. SW v15.
- **2026-11-24** — Server di test `server.py`, CLAUDE.md, prompt per l'AI spostato in `prompt-ai.txt` (SW v16). Annuncio "Novità" dopo l'aggiornamento, solo nel Classico, testo in `novita.txt` (SW v17). Design Beta disattivato per gli utenti, codice mantenuto (SW v18).
- **2026-11-27** — Versionamento: `version.js` con semver, footer Impostazioni legato al numero, versione nei titoli dei commit (SW v19). Storico riletto con semver: 1.0.0 (05-05), 1.1.0 (Segreteria beta), 1.1.1 (fix fascia nera), 1.2.0 (import AI), 1.3.0 (liquid glass), 1.3.1 (prompt-ai.txt), 1.4.0 (Novità), 1.4.1 (versione unica). Versione attuale: **1.4.1**.
- **2026-11-30** — Refactor (1.4.2, SW v20): `app.js` diviso in `js/` (18 file), scritto secondo `codice-semplice`, icone in `icone.js`, formule in `calcoli.js`, codice di avvio solo in `avvio.js`. Documentazione per lo sviluppo su Notion (pagine "Architettura" e "Guida allo sviluppo" sotto Tinylibretto), non nel repo. Corretto "Elimina tutti i dati", che prima non cancellava nulla. Comportamento verificato identico al precedente (testi e grafici) in demo e da app vuota. Non ancora committato.
- Branch in corso: `dev`.
