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

- **L'immagine della verifica è fissata a ubuntu-24.04.** `ubuntu-latest` è passata alla
  26.04, dove `playwright install --with-deps` non trova più le librerie di WebKit coi nomi
  che conosce e la pubblicazione si ferma prima di partire. Si rialza quando si alza anche
  Playwright.

- **L'aggiornamento si può anche chiedere, in Impostazioni → Aggiornamenti.** Il service
  worker ricontrolla da solo quando riapri l'app, ma iOS decide lui quando: a volte la riga
  "Aggiornamento disponibile" arriva tardi, a volte non arriva finché non riapri un'altra
  volta. Il bottone fa partire il controllo subito e dice sempre com'è andata — sto
  controllando, sei all'ultima versione, c'è una versione nuova, non riesco — perché un
  bottone che non risponde niente è peggio di non averlo. Quando trova qualcosa diventa
  "Aggiorna adesso": è lo stesso gesto, non vale la pena di avere due righe.
- **"Più tardi" nasconde la riga in basso, non l'aggiornamento.** Resta in Impostazioni,
  pronto, invece di sparire fino al prossimo controllo del telefono.
- **La versione sta accanto agli aggiornamenti**, non più sotto "Dati": serve a sapere cosa
  si ha installato, ed è lì che la si va a cercare.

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

- **Durante l'allenamento niente si muove da solo.** Nessuno slot attivo, nessuna spunta di
  "fatto", nessuno scorrimento automatico, nessun bottone nelle card. Gli slot stanno tutti
  aperti dall'inizio alla fine e si riempiono in qualsiasi ordine. Il più si preme più volte
  di fila nello stesso punto: se la schermata scorre o una card cambia forma, il tocco
  successivo finisce sull'esercizio sbagliato. Lo stato della seduta si legge dal contatore
  in alto e si chiude con "Termina allenamento".
- **Una seduta è sempre modificabile.** Né etichette "bozza", né sola lettura, né "Riapri":
  una seduta finita si corregge come quella di oggi, in Oggi e nello Storico. "Termina
  allenamento" serve solo a dire "ho finito": dopo, quel bottone sparisce, e la sua assenza
  è l'unico segno che serve. Lo stato resta nei dati perché decide se mostrarlo, e non
  conta in nessuna statistica.
- **Gli esercizi in più si aggiungono durante la seduta e stanno in fondo.** Un solo gruppo,
  "In più", dopo gli slot del piano: non si mescolano con quello che era previsto e restano
  righe identiche alle altre, col più e il meno. Lo stesso esercizio aggiunto due volte fa
  due serie, che è anche il modo per dire "questo l'ho fatto tre volte". Il piano non cambia:
  per quello c'è la schermata Piano.
- **Si cancella solo quello che hai aggiunto.** Nel menu a pressione lunga "Elimina la serie"
  compare sulle righe in più e non su quelle del piano: una riga del piano si toglie dal
  Piano, non di nascosto durante una seduta.
- **Una serie si riconosce come aggiunta perché non ha un esercizio previsto alle spalle**
  (`plannedExerciseId` vuoto). Non è servito un campo nuovo: il dato c'era già, e lo usava
  anche lo storico per le serie aggiunte a mano.
- **I chili stanno sopra allo stepper, e il campo c'è sempre.** Una serie ha due numeri:
  i chili (banda elastica, manubri, zavorra) e le ripetizioni. Il campo dei chili sta in
  una riga sua sopra al più e al meno, così lo stepper è sempre nello stesso punto e il
  nome dell'esercizio non si stringe. Il campo ha il suo sfondo grigio anche da vuoto:
  è quello che fa vedere dove si scrivono i chili senza doverlo cercare. Per gli esercizi
  a corpo libero — la maggior parte — resta vuoto per sempre, e va bene così.
  Numeri interi: le bande elastiche valgono 5, 10, 15, e mezzo chilo non cambia niente.
- **I chili si ricordano, le ripetizioni no.** Quando una seduta nasce, ogni serie parte
  coi chili dell'ultima volta che quell'esercizio aveva qualcosa scritto nel campo —
  anche se quella serie non è stata fatta: la banda che usi è quella comunque. Le
  ripetizioni invece ripartono vuote ogni volta, perché cambiano ad ogni seduta. Dopo la
  nascita della seduta nessuno tocca più quel campo da solo: si riempie una volta, e poi
  è roba di chi si allena.
- **Zero ripetizioni vuol dire non fatta.** Una serie conta come fatta solo da una
  ripetizione in su: a zero non entra nel contatore, non fa volume, non diventa il
  riferimento "ultima volta" e non compare nelle statistiche dell'esercizio. Il meno
  premuto per sbaglio su una serie vuota la portava a zero e la contava come fatta.
- **Il totale è quello che il piano prevede, più quello che hai fatto in più.** Le serie del
  piano stanno nel totale anche vuote: sono il programma della giornata. Quelle aggiunte
  durante la seduta entrano nel totale solo quando hanno delle ripetizioni dentro, così un
  esercizio aggiunto per sbaglio — o che si scopre essere già nella scheda — si lascia a
  zero e smette di contare, senza doverlo cancellare.
- **Saltare uno slot vuol dire non riempirlo.** Per segnare una singola serie come saltata
  resta il menu a pressione lunga; non serve niente di visibile nella card.
- **"Ultima volta" è per esercizio E per chili.** Dieci ripetizioni a corpo libero e dieci
  con dieci chili sullo zaino non sono lo stesso numero: metterle una accanto all'altra fa
  sembrare un crollo quello che è solo un peso diverso. Quindi il riferimento cerca
  l'ultima volta con quei chili, dove "niente chili" è un valore come gli altri, e cambia
  dal vivo mentre scrivi nel campo accanto. Un peso vecchio batte una data recente: se a
  10 kg l'ultima volta è stata un mese fa, il riferimento è quello di un mese fa.
- **Con un peso mai usato dice "Prima volta così", non "Prima volta".** Sono due cose
  diverse: un esercizio nuovo e un esercizio di sempre portato a un carico nuovo. Senza
  questa distinzione il primo giorno con la zavorra sembrerebbe cancellare tutto lo storico.
- **"Ultima volta" guarda prima lo stesso slot** della volta precedente, fra le serie con
  quei chili. In un superset ripetuto quattro volte in un giorno, il confronto giusto è con
  la stessa posizione, non con la media.
- **Niente precompilazione.** Il chip "= 9" copia il valore in un tap, ma solo se lo tocchi.

## Libreria esercizi

- **La libreria si allarga con una migrazione che aggiunge soltanto quello che manca.**
  Gli esercizi già presenti non si toccano, nemmeno se modificati a mano: un nome cambiato
  o un peso corretto sono scelte di chi si allena. Serve per portare sul telefono un
  esercizio nuovo senza doverlo creare a mano.
- **Push-up sta in libreria e in nessun allenamento.** È lì per quando capita di farne una
  serie, non perché il piano la chieda: si aggiunge alla seduta con "Aggiungi un esercizio".
- **One arm pull-up, stessa cosa.** Muscoli come il Pull-up — dorsali in diretta, bicipiti in
  indiretta — perché il movimento è quello: con un braccio solo il carico raddoppia, ma il
  volume qui si conta in serie, non in chili, e una serie resta una serie. La nota dice che
  le ripetizioni si contano per braccio, così due serie da cinque sono cinque a destra e
  cinque a sinistra e lo storico non mente.
- **Lunge, gli affondi.** Anche questo in libreria e in nessun allenamento. Quadricipiti in
  diretta e glutei in indiretta, gli stessi pesi dello Step-up: è il movimento più vicino
  che c'è già in libreria, una gamba davanti che spinge e il bacino che scende. I femorali
  restano fuori: nell'affondo tengono, non tirano, e il mezzo punto li farebbe sembrare
  allenati. Il nome in libreria è l'inglese come tutti gli altri, e la nota dice "Affondi"
  per ritrovarlo, più che le ripetizioni si contano per gamba.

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
- **Ogni voce di cronologia porta con sé la profondità della pila.** Al ritorno indietro
  l'app si riallinea a quel numero invece di contare quanti eventi `popstate` sono arrivati:
  un salto di più passi (toccare la tab già attiva) funziona in un colpo solo.
- **Toccare la tab già attiva torna alla radice di quella tab**, come su iOS.
- **Il "Confronta con" è un menu, non un controllo segmentato.** Tre voci di cui una si
  chiama "Periodo precedente" non stanno su 390 px senza diventare illeggibili.
- **I valori del volume ottimale sono su due colonne**, non quattro: quattro stepper
  affiancati escono dallo schermo.
- **I valori restano sempre in ordine** mentre li modifichi: alzare il minimo alza il massimo
  se serve, abbassare l'MRV abbassa il massimo. Non si può salvare un intervallo impossibile.

## Oggi: allenamento e giorno sono due cose diverse

- **Il bottone in alto a destra cambia l'allenamento, la riga in basso cambia il giorno.**
  Prima portavano tutti e due allo stesso pannello, per giunta intitolato "Cambia giorno"
  mentre in realtà sceglieva l'allenamento di oggi: due porte sulla stessa stanza, con il
  cartello sbagliato. Ora il pannello si chiama `ChangeWorkoutSheet` e "Registra un altro
  giorno" apre la scelta della data.
- **"Registra un altro giorno" sta anche a seduta aperta.** Capita di ricordarsi di ieri
  mentre ci si allena oggi, e lo Storico è due tocchi più in là.
- **Un giorno, una seduta.** Scegliendo una data che ha già un allenamento, il pannello non
  propone più l'elenco ma apre quello che c'è: prima creava una seconda seduta sulla stessa
  data, che restava nascosta nello storico e contava due volte nel volume.
- **"Che allenamento stai facendo" elenca i giorni del ciclo, e sotto quelli che nel ciclo
  non ci sono.** Il pannello nasceva dai sette giorni del ciclo: scegliendone uno il ciclo
  si sposta, così da domani i giorni tornano in fila. Da quando in libreria c'è un
  allenamento a zero presenze (la Parte alta 2), quell'elenco da solo lo renderebbe
  impossibile da fare da Oggi. Perciò in fondo c'è la sezione "Fuori dal ciclo": sono
  allenamenti senza un posto nel ciclo, quindi il ciclo non si muove — vale solo per oggi.

## Il volume si vede dove si modifica il piano

- **Dentro il singolo allenamento c'è il riquadro del volume**, non l'elenco completo:
  tre righe (quante volte quell'allenamento ricorre nel ciclo, quanti muscoli sono nel
  range, quali no) e un tocco per il dettaglio. L'elenco intero avrebbe raddoppiato la
  lunghezza di una schermata che è già fatta di slot da trascinare.
- **Mostra solo i muscoli che quell'allenamento tocca.** Aprendo Upper A, i quadricipiti
  sono rumore. I numeri però restano quelli del piano intero: è il totale settimanale a
  dire se ti mancano serie, non il contributo del singolo allenamento.
- **Il dettaglio di un muscolo elenca gli esercizi, non gli allenamenti.** Prima gli
  esercizi c'erano, ma schiacciati in un sottotitolo grigio unico (`Dip ×4 · Decline
  push-up ×3`) che a 390 px era illeggibile: in pratica si vedeva solo il nome
  dell'allenamento. Ora è una sezione per allenamento e una riga per esercizio, perché la
  domanda vera è "dove tolgo o aggiungo serie", e si risponde con gli esercizi.
- **Le serie del dettaglio sono contate sull'intero ciclo**, non a settimana: sono numeri
  interi e corrispondono a quello che si vede nel piano. Il numero grande in cima resta
  settimanale, perché è quello che si confronta con l'ottimale.

## Le versioni del piano

- **Il piano ha un numero di versione, le sedute no.** La versione sta sul database
  (`planVersion`) e le definizioni di ogni versione stanno in `src/domain/plans.ts`. Una
  seduta registrata non ne ha bisogno: porta già dentro di sé il nome dell'allenamento e,
  per ogni serie, nome dell'esercizio, variante, slot e posizione. Si vede identica a
  prima anche quando il piano cambia sotto. Il legame con la versione con cui è stata
  fatta resta leggibile dal suo `workoutId`, che esiste in una versione sola
  (`planOfWorkout`).
- **Le versioni vecchie restano nel codice, non nell'app.** `PLAN_1` (Upper A / Legs /
  Upper B, ciclo di 8 giorni) è in `plans.ts` e serve allo storico e ai test. Tenerlo
  anche fra gli allenamenti dell'app vorrebbe dire tre voci morte nella schermata Piano.
- **Il passaggio di versione è una migrazione dello schema** (`schemaVersion` 1 → 2), non
  un bottone. Allenamenti e ciclo passano alla versione corrente, la libreria si aggiorna
  e si allarga, le sedute non si toccano. Di un esercizio aggiornato si conserva solo
  l'archiviazione: è una scelta di chi usa l'app, non del piano.
- **La data di inizio del ciclo non cambia.** Con un ciclo di 7 giorni il piano si allinea
  ai giorni della settimana: la Parte alta cade sempre nello stesso giorno. Spostarlo è un
  gesto dall'app ("Cambia allenamento" → "Sposta il ciclo"), non una scelta della
  migrazione.
- **Piano 3: Spinta e Tirata diventano Grandi movimenti e Spalle e braccia.** Gli esercizi
  sono gli stessi e il volume settimanale per muscolo non si muove di un decimo — un test
  lo confronta con quello del piano 2, muscolo per muscolo. Cambia come i due giorni sono
  divisi: uno prende i movimenti grossi, dove si spinge e si tira con tutto il corpo e si
  può dare il massimo; l'altro raccoglie quello che si fa con le bande e in isolamento,
  dove conta il numero di serie più della freschezza. Così le due sedute non si somigliano
  più solo per metà, e "Spalle e braccia" non tocca né petto né deltoidi anteriori: il
  giorno dopo i Grandi movimenti il petto riposa davvero. Le serie per giorno non sono più
  11 ovunque (12 e 10 nei due nuovi), ma il ciclo ne porta sempre 55.
- **Tutti e cinque gli allenamenti del piano 3 hanno id nuovi**, anche i tre che non
  cambiano di una virgola: `parte-alta-3`, `parte-bassa-3`, `grandi-movimenti-3`,
  `spalle-braccia-3`, `gambe-3`. Un `workoutId` vive in una versione sola, e serve a
  questo: senza id nuovi una Parte alta registrata a novembre e una registrata adesso
  sarebbero indistinguibili, e `planOfWorkout` direbbe di entrambe che sono del piano 3.
  Il suffisso è il numero della versione, così il prossimo piano si scrive da sé. Le sedute
  di Spinta e Tirata restano dove sono, col loro id, e continuano a risolversi sul piano 2.
- **Parte alta 2: in libreria, fuori dal ciclo.** Non tutte le settimane hanno cinque
  allenamenti. Quelle da quattro vogliono due parti alte e due parti basse, e la seconda
  parte alta non deve essere la ripetizione della prima: gli stessi muscoli presi da
  un'altra angolazione. Dove la Parte alta 1 ha i dip, la 2 ha decline push-up e pike
  push-up; dove la 1 ha pull-up e chin-up, la 2 ha Australian pull-up e band row. Due
  giorni di fila così si reggono, due giorni identici no. Nel ciclo di default non entra:
  sta in libreria con zero presenze, e da lì si prende dal Piano, dal Calcolatore, dallo
  Storico e da Oggi sotto "Fuori dal ciclo". Il ciclo di sette giorni non cambia di una
  virgola, e resta a 55 serie.
- **I quattro allenamenti "di parte" si chiamano 1 e 2.** Parte alta è diventata Parte
  alta 1, Parte bassa è diventata Parte bassa 1, Gambe è diventata Parte bassa 2. Quattro
  nomi che si leggono in coppia dicono da soli come si combinano nelle settimane corte,
  dove "Gambe" accanto a "Parte bassa" non diceva niente. È cambiato solo il nome:
  esercizi, slot, obiettivi e sottotitoli sono gli stessi — il sottotitolo della Parte
  bassa 2 dice ancora "Gambe, polpacci, addome", che è quello che allena. Le sedute già
  registrate come Gambe, Parte alta o Parte bassa si chiamano ancora così: il nome ce
  l'hanno dentro.
- **Gli id non seguono i nomi.** `parte-alta-3`, `parte-bassa-3` e `gambe-3` restano quelli
  che erano, e il nuovo allenamento è `parte-alta-bis-3`. Un id è una chiave, non
  un'etichetta: se inseguisse il nome cambierebbe a ogni ritocco di copy, e il suffisso
  della versione finirebbe attaccato a un nome che già finisce con una cifra
  (`parte-alta-2-3` non si legge). "Bis" dice la stessa cosa senza scontrarsi col numero
  di versione.
- **La migrazione è quella del piano 3, non una nuova.** Il piano 3 non è mai arrivato su
  `main`, quindi la migrazione dalla 4 alla 5 non è mai girata sul telefono: aggiungere un
  passo dalla 5 alla 6 vorrebbe dire migrare un database che non esiste da nessuna parte.
  Il passo 4 → 5 copia `CURRENT_PLAN`, così la Parte alta 2 e i nomi nuovi arrivano con
  lui. Se il piano 3 fosse già stato pubblicato, questa modifica avrebbe richiesto uno
  `schemaVersion` in più: è la regola, non l'eccezione.

## Obiettivo di ripetizioni e tecnica

- **Stanno sulla voce dello slot, non sullo slot.** Il giro finale ha più esercizi con
  tecniche diverse (due calf raise, drop set solo sull'ultimo): un'etichetta per slot non
  basterebbe. Per gli slot da 1 a 8, che hanno una voce sola, è la stessa cosa.
- **Sono testo libero, non numeri.** Gli obiettivi sono intervalli ("10-12", "4-6") e dove
  mancano restano vuoti: li decide chi si allena, al momento. Un campo numerico
  costringerebbe a inventare un numero.
- **La seduta ne tiene un'istantanea**, come già fa per il nome dell'esercizio: il piano di
  domani non riscrive l'obiettivo di una serie fatta ieri.
- **Della tecnica si registra solo la serie di lavoro.** Drop set e myo-reps sono
  un'indicazione su come fare la serie, non altre serie da contare nel volume.

## Dettagli di sistema

- **Il service worker si registra subito** (`immediate: true`), non al `load` della finestra:
  quando il componente si monta l'evento è già passato e la registrazione non sarebbe
  mai avvenuta.
- **L'export passa dal foglio di condivisione** quando iOS lo permette, altrimenti scarica
  il file. In standalone il download a volte non parte: il ripiego è voluto.
- **Il foglio cattura il puntatore solo dopo 6 px di trascinamento.** Catturarlo subito, come
  faceva prima, toglieva il click a tutti i bottoni dell'intestazione: Annulla, Fatto e Salva
  erano morti in tutta l'app e i fogli si chiudevano solo trascinandoli giù.
- **Niente sourcemap in produzione**: pesano più del codice e su iPhone non si usano.
- **La demo salta il 4% delle sedute e fa il giro finale 3 volte su 4**: numeri plausibili,
  perché servono a vedere i grafici, non a fare bella figura.
