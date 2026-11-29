# Registro

Un tracker per l'allenamento a corpo libero distribuito nella giornata.
Registra le serie, mostra lo storico, confronta il piano con quello che hai fatto davvero.

Non è un'app di allenamento: niente video, niente coach, niente timer, niente badge.
Registra, mostra, confronta.

- Funziona offline, i dati stanno solo sul tuo iPhone.
- Niente account, niente server.
- Si installa dalla schermata Home come un'app normale.

---

## Dov'è pubblicata

L'app è online qui:

**https://adrianocamillo.github.io/registro/**

Il sito è statico e vive su GitHub Pages. Ogni `git push` sul ramo `main` fa ripartire il
flusso "Pubblica su GitHub Pages": controlla i tipi, lancia i test e gli end-to-end, e solo
se passano tutti ricostruisce il sito e lo pubblica. Se qualcosa si rompe, l'app online
resta quella di prima.

Il repository è pubblico. Lo è per necessità: GitHub Pages pubblica da repository privati
solo sui piani a pagamento. Il codice si vede, i dati no: gli allenamenti stanno nel
telefono e non passano da nessun server.

### Se un giorno ripartissi da zero

```bash
gh repo create registro --public --source=. --remote=origin --push
```

Poi, sul sito di GitHub: **Settings → Pages → Build and deployment**, e in **Source**
scegli **GitHub Actions**. L'indirizzo diventa `https://<utente>.github.io/<nome-repo>/`.

Il nome del repository finisce nell'indirizzo, e l'indirizzo è l'identità dell'app: i dati
registrati appartengono a quell'indirizzo. Se lo cambi, i dati non si spostano da soli e
vanno trasferiti con un backup JSON.

---

## Installarla sull'iPhone

1. Apri quell'indirizzo **con Safari** (non con Chrome: solo Safari può installare).
2. Tocca il pulsante **Condividi** in basso.
3. Scorri e tocca **Aggiungi alla schermata Home**.
4. Tocca **Aggiungi**.

L'app compare fra le altre, si apre a tutto schermo e funziona senza rete.

Al primo avvio chiede a Safari di proteggere l'archivio dalla cancellazione automatica.
È una richiesta, non una garanzia: **esporta un backup ogni tanto**. Lo trovi in
Piano → Impostazioni → Backup. Dopo 14 giorni senza backup compare un promemoria discreto.

### Aggiornamenti

Quando pubblichi una versione nuova, l'app mostra una riga in basso:
"Aggiornamento disponibile · Aggiorna". Puoi rimandare: non interrompe quello che stai facendo.

---

## Lavorarci sopra

Serve Node 22. La versione è fissata in `.nvmrc`:

```bash
nvm use
```

```bash
npm install
```

```bash
npm run dev
```

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Server di sviluppo |
| `npm run build` | Build di produzione (`dist/`) |
| `npm run preview` | Serve la build, per provarla |
| `npm run typecheck` | Controllo dei tipi |
| `npm test` | Test del dominio (Vitest) |
| `npm run test:coverage` | Test con copertura |
| `npm run e2e` | End-to-end su iPhone, chiaro e scuro (Playwright + WebKit) |
| `npm run icons` | Rigenera le icone dell'app |

### Modalità demo

```
http://localhost:5173/?demo
```

Apre l'app con 8 settimane di sedute finte, in un archivio IndexedDB **separato**
(`registro-demo`). I dati veri non vengono toccati. Serve per gli screenshot e per
vedere i grafici pieni.

---

## Com'è fatta

```
src/
  domain/     calcolo puro, senza interfaccia: volume, ciclo, date, statistiche
  data/       IndexedDB dietro un'interfaccia, validazione, migrazioni, backup
  store/      lo stato dell'app
  ui/         componenti e schermate
  styles/     token e temi
  strings.it.ts   tutte le parole, in un posto solo
```

Il cuore è `src/domain/volume.ts`: **un solo calcolo** per il volume.
Cambia solo da dove arrivano le serie — dal piano (previsto) o dallo storico (registrato).
Nel codice non c'è nessun volume scritto a mano: c'è il piano di partenza, e il resto si ricava.
Un test di coerenza verifica che registrare un ciclo intero dia esattamente il volume previsto.

### Volume: le regole

- Volume = serie dure a settimana per muscolo.
- Una serie conta con il peso dell'esercizio su quel muscolo: 1 se diretto, 0,5 se indiretto.
- Sempre normalizzato a settimana: **serie nella finestra ÷ giorni della finestra × 7**.
  Così un ciclo di 8 giorni, un mese e un anno sono tutti confrontabili con gli stessi intervalli.
- L'interfaccia mostra sempre numeri interi, e lo stato ("Sotto", "Dentro", "Sopra")
  si calcola su quell'intero: numero e parola non possono contraddirsi.

---

## Backup: il formato del file

L'export è un JSON con dentro la versione dello schema. Si reimporta scegliendo
**Unisci** (tiene i dati attuali e aggiunge quelli del file) o **Sostituisci**.

```json
{
  "app": "registro",
  "schemaVersion": 1,
  "exportedAt": "2026-11-28T18:30:00.000Z",
  "database": {
    "schemaVersion": 1,
    "muscles": [
      { "id": "chest", "name": "Petto", "mev": 10, "mavMin": 12, "mavMax": 20, "mrv": 22 }
    ],
    "exercises": [
      {
        "id": "dip",
        "name": "Dip",
        "weights": { "chest": 1, "frontDelts": 0.5, "triceps": 0.5 },
        "variant": "",
        "note": "",
        "archived": false
      }
    ],
    "workouts": [
      {
        "id": "upper-a",
        "name": "Upper A",
        "subtitle": "Petto, dorsali, braccia",
        "slots": [
          {
            "number": 1,
            "optional": false,
            "entries": [{ "id": "upper-a-s1-0", "exerciseId": "decline-push-up" }]
          }
        ]
      }
    ],
    "cycle": {
      "startDate": "2026-11-01",
      "days": [{ "kind": "workout", "workoutId": "upper-a" }, { "kind": "rest" }]
    },
    "sessions": [
      {
        "id": "ses_abc",
        "date": "2026-11-02",
        "workoutId": "upper-a",
        "workoutName": "Upper A",
        "status": "closed",
        "note": "",
        "discomfort": ["knees"],
        "sets": [
          {
            "id": "set_abc",
            "slot": 1,
            "position": 0,
            "exerciseId": "decline-push-up",
            "plannedExerciseId": "decline-push-up",
            "exerciseName": "Decline push-up",
            "variant": "piedi su sedia",
            "reps": 12,
            "skipped": false,
            "note": "",
            "optional": false
          }
        ],
        "createdAt": 1764700000000,
        "updatedAt": 1764700000000
      }
    ],
    "settings": {
      "appearance": "auto",
      "indirectCounting": "half",
      "includeOptional": true,
      "lastBackupAt": 1764700000000
    }
  }
}
```

Note sul formato:

- `schemaVersion` dice con quale versione è stato scritto. Un file più vecchio viene migrato
  alla lettura; un file **più recente** viene rifiutato con un messaggio chiaro, non indovinato.
- `reps` è `null` quando la serie non è stata registrata. `skipped` è una scelta esplicita.
- `exerciseName` e `variant` nelle serie sono **istantanee**: rinominare un esercizio o
  cambiargli variante non riscrive lo storico.
- `plannedExerciseId` ricorda cosa prevedeva il piano quando hai sostituito un esercizio.
  Il volume conta sempre l'esercizio **eseguito**.
- `weights` accetta solo 1 (diretto) e 0,5 (indiretto). Altri valori vengono normalizzati.
- Le date sono locali, in formato `YYYY-MM-DD`, mai timestamp: il ciclo regge l'ora legale.

---

## Altri documenti

- [DECISIONI.md](DECISIONI.md) — dove il brief non diceva, cosa ho scelto e perché.
- [IDEE.md](IDEE.md) — idee venute fuori strada facendo, non implementate.
- `screenshots/` — gli screenshot prodotti dagli end-to-end, in chiaro e scuro.
