# Decisioni

Dove il brief non diceva, ho scelto. Qui c'è cosa e perché.

## Ambiente

- **Node 22 LTS.** Il node di default sulla macchina era il 18, fuori supporto da aprile 2025,
  e la toolchain attuale (Vite 8, Vitest 5) chiede almeno la 20.19. Ho installato la 22 con
  `nvm install 22` senza toccare il tuo default, e l'ho fissata nel progetto con `.nvmrc`.
  Prima di lavorare qui: `nvm use`.
- **Vite 8 + React 19 + TypeScript strict.** Nessun framework UI: il CSS è scritto a mano con
  token, perché l'aspetto iOS va controllato pixel per pixel e ogni libreria di componenti
  avrebbe portato il suo.
- **zustand** per lo stato (circa 1 kB) e **idb** per IndexedDB (circa 1 kB). Nient'altro.
- **Vitest** per il dominio, **Playwright** per l'end-to-end.
- **Grafici scritti a mano in SVG.** Servono barre, una fascia e una sparkline: una libreria
  sarebbe stata più peso che aiuto.

## Pubblicazione

- **GitHub Pages con GitHub Actions**, non Cloudflare Pages. Motivo: sta tutto nel repository,
  non serve un secondo account, e il deploy parte da solo a ogni push.
- Il `base` del sito si imposta con la variabile `BASE_PATH`, perché su GitHub Pages il sito di
  un progetto vive sotto `/nome-repo/`.

## Calcolo del volume

- **Le finestre dei periodi sono tutte scorrevoli e finiscono oggi.** "Ciclo" sono gli ultimi N
  giorni (N = durata del ciclo), "Mese" 30 giorni, "3 mesi" 90, "Anno" 365, "Tutto" dalla prima
  seduta. Così ogni periodo è confrontabile con gli altri e con gli intervalli settimanali, e
  non ci sono mesi da 28 e da 31 giorni che falsano il confronto.
- **Il grafico dell'andamento mostra sempre gli ultimi 12 intervalli**, non solo quelli dentro
  la finestra scelta: con il periodo "Ciclo" ci sarebbe stata una barra sola. Il periodo decide
  la larghezza delle barre (ciclo, settimana o mese), non quante se ne vedono. L'intestazione
  del grafico dice quale.
- **Lo stato si calcola sul numero arrotondato**, mai sul decimale: così il numero mostrato e la
  parola sotto non possono contraddirsi.
- **MEV e MRV sono inclusivi**: un valore esattamente pari al MRV è "Sopra", non "Oltre il limite".
  Il limite scatta al primo valore che lo supera.
- **"Serie indirette: non contano"** toglie dal conteggio gli esercizi con peso 0,5, non li
  arrotonda a 1.

## Registrazione

- **Il bottone dello slot è uno solo.** Si chiama "Salta" finché non hai registrato niente in
  quello slot, e "Fatto" appena c'è almeno un numero. In entrambi i casi chiude lo slot e le
  righe rimaste vuote risultano saltate, in modo visibile e reversibile dal menu a pressione
  lunga. Due bottoni distinti avrebbero fatto la stessa identica cosa.
- **"Ultima volta" guarda prima lo stesso slot** della volta precedente. In un superset ripetuto
  quattro volte in un giorno, il confronto giusto è con la stessa posizione, non con la media.
- **Niente precompilazione.** Il chip "= 9" copia il valore in un tap, ma solo se lo tocchi.

## Dati

- **Lo schema dei dati e quello di IndexedDB sono due cose diverse.** Gli archivi di IndexedDB
  restano fermi alla versione 1; le migrazioni lavorano sulla forma dei dati, alla lettura.
  Così una migrazione non richiede mai una `onupgradeneeded`.
- **Le sedute stanno in un archivio a parte** dentro IndexedDB, il resto in "meta": il
  salvataggio automatico scrive una riga sola, non tutto il database.
- **"Unisci" tiene il piano attuale** e aggiunge solo gli esercizi e gli allenamenti che
  mancano; delle sedute con lo stesso identificativo vince quella modificata più di recente.
- **Un file di export con una versione dello schema più recente viene rifiutato**, non indovinato.

## Interfaccia

- **Dynamic Type dove c'è.** Il corpo del testo usa `font: -apple-system-body` quando il browser
  lo supporta, e tutta la scala è in `em` rispetto a quello: su iPhone il testo segue la
  dimensione di sistema. Altrove si parte da 17 px.
- **Il colore non dice mai niente da solo**: ogni stato ha anche un'icona e una parola.
  L'arancione dei testi è più scuro del colore di sistema, per stare sopra il contrasto AA.
- **Massimo tre livelli**: tab, schermata, dettaglio. Gli sheet non contano come livello.
- **Una pila di navigazione per tab**, agganciata alla cronologia del browser: il gesto
  "indietro" di iOS funziona, e ogni tab si ricorda dov'era.
