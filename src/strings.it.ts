/* ==========================================================================
   Tutte le parole dell'app, in un posto solo.
   Tono: calmo, diretto, del "tu". Frasi brevi. Sentence case.
   ========================================================================== */

import type { DiscomfortTag } from '@/domain/types'
import type { Period } from '@/domain/periods'
import type { VolumeStatus } from '@/domain/status'

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

export const S = {
  app: {
    name: 'Registro',
    updateAvailable: 'Aggiornamento disponibile',
    update: 'Aggiorna',
    later: 'Più tardi',
    demoBanner: 'Modalità demo: dati finti, archivio separato.',
  },

  tabs: {
    today: 'Oggi',
    history: 'Storico',
    stats: 'Statistiche',
    plan: 'Piano',
  },

  actions: {
    start: 'Inizia',
    done: 'Fatto',
    skip: 'Salta',
    unskip: 'Non saltare',
    finish: 'Termina allenamento',
    save: 'Salva',
    cancel: 'Annulla',
    close: 'Chiudi',
    back: 'Indietro',
    apply: 'Applica al ciclo',
    delete: 'Elimina',
    edit: 'Modifica',
    add: 'Aggiungi',
    replace: 'Sostituisci',
    note: 'Nota',
    restore: 'Ripristina',
    duplicate: 'Duplica',
    archive: 'Archivia',
    unarchive: 'Togli dall’archivio',
    newExercise: 'Nuovo esercizio',
    search: 'Cerca',
    today: 'Oggi',
    confirmDelete: 'Elimina',
    more: 'Altro',
  },

  today: {
    title: 'Oggi',
    restTitle: 'Oggi si recupera.',
    restBody: 'Il ciclo prevede riposo. Se ti alleni comunque, scegli l’allenamento.',
    startAnyway: 'Allenati comunque',
    changeWorkout: 'Cambia allenamento',
    changeWorkoutTitle: 'Che allenamento stai facendo',
    changeWorkoutFooter:
      'Scegliere un altro allenamento sposta il ciclo, così da domani i giorni tornano in fila.',
    otherDay: 'Registra un altro giorno',
    otherDayFooter: 'Per segnare un allenamento di ieri o dei giorni scorsi.',
    outsideCycle: 'Fuori dal ciclo',
    outsideCycleFooter:
      'Allenamenti che stanno in libreria ma non nel ciclo. Scegliendone uno il ciclo non si sposta: vale solo per oggi.',
    moveCycle: 'Sposta il ciclo',
    keepCycle: 'Solo per oggi',
    slot: (n: number) => `Slot ${n}`,
    finalRound: 'Giro finale · opzionale',
    extraSlot: 'In più',
    addExercise: 'Aggiungi un esercizio',
    addExerciseFooter:
      'Resta in questa seduta: il piano non cambia. Lo stesso esercizio aggiunto due volte fa due serie.',
    lastTime: (reps: number) => `Ultima volta: ${reps}`,
    noLastTime: 'Prima volta',
    noLastTimeHere: 'Prima volta così',
    copyLast: (reps: number) => `= ${reps}`,
    progress: (done: number, total: number) =>
      `${done} di ${total} ${plural(total, 'serie', 'serie')}`,
    sessionNote: 'Nota della seduta',
    notePlaceholder: 'Come è andata, cosa hai cambiato.',
    discomfort: 'Fastidio',
    discomfortFooter: 'Si segna sulla seduta, non sulla singola serie.',
    emptyTitle: 'Nessun allenamento aperto',
    emptyBody: 'Tocca Inizia e gli slot compaiono qui.',
    reps: 'ripetizioni',
    weight: 'chili',
    weightUnit: 'kg',
    targetReps: (range: string) => `Obiettivo ${range}`,
    skipped: 'Saltata',
    substituted: (planned: string) => `Al posto di ${planned}`,
    quickMenu: 'Azioni rapide',
    finishTitle: 'Terminare l’allenamento?',
    finishBodyPartial: (left: number) =>
      `${left} ${plural(left, 'serie non è', 'serie non sono')} ancora ${plural(left, 'registrata', 'registrate')}. Potrai modificarla dallo storico.`,
    finishBodyFull: 'La seduta resta modificabile dallo storico.',
  },

  replace: {
    title: 'Sostituisci esercizio',
    searchPlaceholder: 'Cerca nella libreria',
    scopeToday: 'Solo per oggi',
    scopePlan: 'Nel piano',
    scopeFooter:
      'Nel piano cambia anche gli allenamenti futuri. La serie registrata ricorda sempre l’esercizio che hai fatto davvero.',
    newTitle: 'Nuovo esercizio',
    namePlaceholder: 'Nome in inglese',
    weightsTitle: 'Muscoli',
    weightDirect: 'Diretto',
    weightIndirect: 'Indiretto',
    weightNone: 'Niente',
    noResults: 'Nessun esercizio con questo nome.',
    createWith: (name: string) => `Crea “${name}”`,
  },

  history: {
    title: 'Storico',
    emptyTitle: 'Ancora nessun allenamento',
    emptyBody: 'Registra il primo e qui compare lo storico.',
    addPast: 'Aggiungi un allenamento passato',
    addTitle: 'Allenamento passato',
    pickDate: 'Data',
    pickWorkout: 'Allenamento',
    futureNotAllowed: 'Non puoi scegliere una data futura.',
    dayTaken: 'Quel giorno ha già un allenamento. Puoi aprirlo e correggerlo.',
    openExisting: 'Apri la seduta',
    setsOf: (done: number, total: number) => `${done}/${total} serie`,
    detailTitle: 'Seduta',
    deleteSession: 'Elimina allenamento',
    deleteConfirm: (date: string) =>
      `Eliminare l’allenamento del ${date}? Non si può annullare.`,
    changeDate: 'Data della seduta',
    addSet: 'Aggiungi una serie',
    deleteSet: 'Elimina la serie',
    changeExercise: 'Esercizio eseguito',
    noSets: 'Questa seduta non ha serie.',
  },

  stats: {
    title: 'Statistiche',
    emptyTitle: 'Ancora nessun dato',
    emptyBody: 'Registra la prima serie e qui compare il tuo volume.',
    partial: 'Dati parziali',
    partialNote: (covered: number, days: number) =>
      `I dati coprono ${covered} ${plural(covered, 'giorno', 'giorni')} su ${days}.`,
    periodLabel: {
      cycle: 'Ciclo',
      month: 'Mese',
      quarter: '3 mesi',
      year: 'Anno',
      all: 'Tutto',
    } satisfies Record<Period, string>,
    volume: {
      title: 'Volume',
      inRange: (inRange: number, total: number) => `${inRange} muscoli su ${total} nel range`,
      allInRange: (total: number) => `Tutti i ${total} muscoli nel range`,
      outOfRange: 'Fuori range',
      andOthers: (names: string, rest: number) => `${names} e altri ${rest}`,
      onlyOutOfRange: 'Solo fuori range',
      noneOutOfRange: 'Nessun muscolo fuori range.',
      compareWith: 'Confronta con',
      compareNone: 'Nessuno',
      comparePlan: 'Piano',
      comparePrevious: 'Periodo precedente',
      metricSets: 'Serie',
      metricReps: 'Ripetizioni',
      reference: 'Valori di riferimento, modificabili in Impostazioni.',
      unitSets: 'serie / settimana',
      unitReps: 'ripetizioni / settimana',
      trendCycle: 'Ultimi cicli',
      trendWeek: 'Ultime settimane',
      trendMonth: 'Ultimi mesi',
      contributions: 'Da quali esercizi',
      contributionSets: (sets: number) => `${sets} ${plural(sets, 'serie', 'serie')}`,
      indirect: 'indiretto',
      notEnoughData: 'Serve almeno un altro periodo per vedere un andamento.',
    },
    exercises: {
      title: 'Esercizi',
      improved: 'Migliorati',
      flat: 'Fermi',
      noneImproved: 'Nessun esercizio con due sedute nel periodo.',
      best: 'Migliore serie',
      average: 'Media',
      totalReps: 'Ripetizioni totali',
      record: 'Record',
      variantChanged: 'Variante cambiata',
      sessions: (n: number) => `${n} ${plural(n, 'seduta', 'sedute')}`,
      perSession: 'Migliore serie per seduta',
      sessionList: 'Sedute',
      currentVariant: 'Variante',
      noVariant: 'nessuna',
    },
    consistency: {
      title: 'Costanza',
      sessions: (n: number) => `${n} ${plural(n, 'allenamento', 'allenamenti')}`,
      completed: 'Serie completate',
      mainSlots: 'Slot 1-8',
      finalRound: 'Giro finale',
      discomfortDays: (n: number) => `${n} ${plural(n, 'giorno', 'giorni')} con fastidi`,
      noDiscomfort: 'Nessun fastidio segnalato.',
      noPlan: 'Senza piano non c’è una percentuale da calcolare.',
    },
  },

  plan: {
    title: 'Piano',
    workouts: 'Allenamenti',
    cycle: 'Ciclo',
    library: 'Libreria esercizi',
    calculator: 'Calcolatore di volume',
    planVolume: 'Volume del piano',
    workoutVolume: 'Volume del piano',
    workoutVolumeHow: (name: string, times: number, days: number) =>
      times === 1
        ? `Con ${name} una volta nel ciclo di ${days} ${plural(days, 'giorno', 'giorni')}.`
        : `Con ${name} ${times} volte nel ciclo di ${days} ${plural(days, 'giorno', 'giorni')}.`,
    workoutVolumeUnused: (name: string) => `${name} non è nel ciclo: non conta nel volume.`,
    workoutVolumeEmpty: 'Nessun esercizio in questo allenamento.',
    settings: 'Impostazioni',
    newWorkout: 'Nuovo allenamento',
    restore: 'Ripristina il piano originale',
    restoreConfirm:
      'Ripristinare il piano originale? Allenamenti, ciclo e libreria tornano come all’inizio. Lo storico non cambia.',
    slotsCount: (n: number) => `${n} slot`,
    setsCount: (n: number) => `${n} ${plural(n, 'serie', 'serie')}`,
    optionalSlot: 'Slot opzionale',
    entryTarget: 'Obiettivo ripetizioni',
    entryTargetPlaceholder: 'obiettivo',
    entryTechnique: 'Tecnica',
    entryTechniquePlaceholder: 'tecnica',
    addSlot: 'Aggiungi slot',
    addExercise: 'Aggiungi esercizio',
    removeSlot: 'Rimuovi slot',
    tooManyExercises: 'Gli slot da 1 a 8 di solito hanno al massimo 2 esercizi.',
    reorder: 'Riordina',
    moveUp: 'Sposta su',
    moveDown: 'Sposta giù',
    changes: 'Cambia il volume',
    noChanges: 'Il volume non cambia.',
    cycleStart: 'Inizio del ciclo',
    cycleLength: (n: number) => `${n} ${plural(n, 'giorno', 'giorni')}`,
    rest: 'Riposo',
    cycleDay: (n: number) => `Giorno ${n}`,
    addCycleDay: 'Aggiungi un giorno',
    removeCycleDay: 'Rimuovi',
    workoutName: 'Nome',
    workoutSubtitle: 'Sottotitolo',
    deleteWorkout: 'Elimina allenamento',
    deleteWorkoutConfirm: (name: string) =>
      `Eliminare “${name}”? Esce anche dal ciclo. Lo storico non cambia.`,
    libraryArchived: 'Archiviati',
    libraryEmpty: 'La libreria è vuota.',
    exerciseName: 'Nome',
    exerciseVariant: 'Variante',
    exerciseVariantPlaceholder: 'piedi su sedia, banda rossa',
    exerciseNote: 'Nota',
    exerciseMuscles: 'Muscoli',
    cannotDelete: 'Ha dello storico: si può archiviare, non eliminare.',
    usedIn: (n: number) => `In ${n} ${plural(n, 'allenamento', 'allenamenti')}`,
    notUsed: 'In nessun allenamento',
  },

  calculator: {
    title: 'Calcolatore di volume',
    intro: 'Simula un ciclo e guarda dove cadi rispetto all’ottimale.',
    timesPerCycle: 'Volte per ciclo',
    cycleDays: 'Durata del ciclo',
    days: 'giorni',
    simulation: 'Simulazione: niente viene salvato.',
    applied: 'Applicato al ciclo.',
    includeOptional: 'Includi slot opzionali',
    onlyOutOfRange: 'Solo fuori range',
    contributions: 'Da quali allenamenti',
    timesInCycle: (n: number) =>
      n === 1 ? 'una volta nel ciclo' : `${n} volte nel ciclo`,
    setsInCycle: (n: number) => `${n} ${plural(n, 'serie', 'serie')}`,
    whereFooter: (days: number) =>
      `Serie contate sull’intero ciclo di ${days} ${plural(days, 'giorno', 'giorni')}.`,
    nowhere: 'Nessun esercizio del piano allena questo muscolo.',
    applyConfirm: (days: number) =>
      `Applicare la simulazione? Il ciclo passa a ${days} ${plural(days, 'giorno', 'giorni')}. Lo storico non cambia.`,
    noWorkouts: 'Nessun allenamento nel piano.',
    emptySim: 'Metti almeno un allenamento nel ciclo per vedere il volume.',
  },

  settings: {
    title: 'Impostazioni',
    appearance: 'Aspetto',
    appearanceAuto: 'Automatico',
    appearanceLight: 'Chiaro',
    appearanceDark: 'Scuro',
    cycle: 'Ciclo',
    cycleStart: 'Data di inizio',
    volumeTargets: 'Volume ottimale',
    volumeTargetsFooter:
      'Serie dure a settimana per muscolo. MEV è il minimo, l’intervallo è l’ottimale, MRV il massimo recuperabile.',
    mev: 'MEV',
    mavMin: 'Minimo',
    mavMax: 'Massimo',
    mrv: 'MRV',
    restoreTargets: 'Ripristina i valori di riferimento',
    restoreTargetsConfirm: 'Ripristinare i valori di riferimento per tutti i muscoli?',
    counting: 'Conteggio delle serie',
    countingHalf: 'Le indirette contano metà',
    countingNone: 'Le indirette non contano',
    countingFooter:
      'Un esercizio che lavora un muscolo di striscio vale mezza serie, oppure zero.',
    includeOptional: 'Includi gli slot opzionali nel volume previsto',
    backup: 'Backup',
    export: 'Esporta',
    import: 'Importa',
    lastBackup: (text: string) => `Ultimo backup: ${text}`,
    neverBackedUp: 'Mai esportato',
    backupOld: 'Da aggiornare',
    backupFooter:
      'I dati vivono solo su questo telefono. Safari può cancellarli se lo spazio stringe: un file esportato è l’unica copia che resta.',
    importTitle: 'Importa un archivio',
    importMerge: 'Unisci',
    importReplace: 'Sostituisci',
    importMergeBody: 'Tiene i dati attuali e aggiunge quelli del file.',
    importReplaceBody: 'Butta via i dati attuali e tiene solo quelli del file.',
    importDone: (sessions: number) =>
      `Importato: ${sessions} ${plural(sessions, 'seduta', 'sedute')}.`,
    importFailed: 'Non ho potuto leggere il file.',
    exportDone: 'Archivio esportato.',
    exportFailed: 'Non ho potuto esportare l’archivio.',
    updates: 'Aggiornamenti',
    checkUpdate: 'Controlla aggiornamenti',
    updateChecking: 'Sto controllando…',
    updateUpToDate: 'Sei all’ultima versione',
    updateFound: 'C’è una versione nuova',
    updateNow: 'Aggiorna adesso',
    updateFailed: 'Non riesco a controllare adesso',
    updateUnsupported: 'Si controlla solo nell’app installata',
    updatesFooter:
      'L’app si aggiorna da sola quando la riapri, ma non sempre subito: qui lo chiedi tu.',
    danger: 'Dati',
    clearAll: 'Cancella tutti i dati',
    clearAllConfirm:
      'Cancellare tutti i dati? Sedute, piano e libreria tornano come al primo avvio. Non si può annullare.',
    cleared: 'Dati cancellati.',
    storage: 'Spazio',
    storagePersisted: 'Archivio protetto da Safari',
    storageNotPersisted: 'Archivio non protetto: esporta spesso',
    version: 'Versione',
    demo: 'Modalità demo',
    demoOn: 'Attiva',
    demoFooter: 'Apri l’app con ?demo per vedere dati finti in un archivio separato.',
  },

  muscles: {
    direct: 'diretto',
    indirect: 'indiretto',
  },

  discomfort: {
    knees: 'Ginocchia',
    shoulders: 'Spalle',
    elbows: 'Gomiti',
    tendons: 'Tendini',
  } satisfies Record<DiscomfortTag, string>,

  status: {
    under: (missing: number) => `Sotto · ${plural(missing, 'manca', 'mancano')} ${missing} ${plural(missing, 'serie', 'serie')}`,
    underMev: (missing: number) =>
      `Sotto il minimo · ${plural(missing, 'manca', 'mancano')} ${missing} ${plural(missing, 'serie', 'serie')}`,
    in: 'Dentro',
    over: (excess: number) => `Sopra · ${excess} ${plural(excess, 'serie in più', 'serie in più')}`,
    overMrv: 'Oltre il limite di recupero',
    word: {
      underMev: 'Sotto il minimo',
      under: 'Sotto',
      in: 'Dentro',
      over: 'Sopra',
      overMrv: 'Oltre il limite',
    } satisfies Record<VolumeStatus, string>,
  },

  common: {
    optional: 'opzionale',
    of: 'di',
    plan: 'Piano',
    recorded: 'Registrato',
    previous: 'Periodo precedente',
    range: (min: number, max: number) => `Ottimale ${min}-${max}`,
    nothingYet: 'Ancora niente',
    loading: 'Un attimo',
  },
} as const

/** Lo stato del volume, in parole. */
export function statusText(status: VolumeStatus, missing: number, excess: number): string {
  switch (status) {
    case 'underMev':
      return S.status.underMev(missing)
    case 'under':
      return S.status.under(missing)
    case 'in':
      return S.status.in
    case 'over':
      return S.status.over(excess)
    case 'overMrv':
      return S.status.overMrv
  }
}
