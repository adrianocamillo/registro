/* ==========================================================================
   La libreria esercizi di partenza.
   I pesi sono due soli: 1 se il muscolo lavora in diretta, 0.5 in indiretta.
   Gli id non cambiano mai: lo storico ci si appoggia per il volume.
   ========================================================================== */

import type { Exercise } from './types'

export const SEED_EXERCISES: Exercise[] = [
  /* --- Spinta ----------------------------------------------------------- */
  {
    id: 'push-up',
    name: 'Push-up',
    weights: { chest: 1, frontDelts: 0.5, triceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'decline-push-up',
    name: 'Decline push-up',
    weights: { chest: 1, frontDelts: 0.5, triceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'dip',
    name: 'Dip',
    weights: { chest: 1, frontDelts: 0.5, triceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'pike-push-up',
    name: 'Pike push-up',
    weights: { frontDelts: 1, triceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'triceps-extension',
    name: 'Overhead tricep extension',
    weights: { triceps: 1 },
    variant: '',
    note: '',
    archived: false,
  },

  /* --- Tirata ----------------------------------------------------------- */
  {
    id: 'pull-up',
    name: 'Pull-up',
    weights: { lats: 1, biceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'one-arm-pull-up',
    name: 'One arm pull-up',
    weights: { lats: 1, biceps: 0.5 },
    variant: 'un braccio',
    note: 'Il conto delle ripetizioni è per braccio.',
    archived: false,
  },
  {
    id: 'chin-up',
    name: 'Chin-up',
    weights: { lats: 1, biceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'australian-pull-up',
    name: 'Australian pull-up',
    weights: { lats: 1, rearDelts: 0.5, biceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'band-row-45',
    name: 'Band row 45°',
    weights: { lats: 1, rearDelts: 0.5, biceps: 0.5 },
    variant: 'con banda',
    note: 'Gomiti larghi: trapezio e posteriori. Gomiti più stretti: dorsali.',
    archived: false,
  },

  /* --- Spalle e braccia ------------------------------------------------- */
  {
    id: 'reverse-fly',
    name: 'Reverse fly',
    weights: { rearDelts: 1 },
    variant: 'con banda',
    note: '',
    archived: false,
  },
  {
    id: 'lateral-raise',
    name: 'Lateral raise',
    weights: { sideDelts: 1 },
    variant: 'con banda',
    note: '',
    archived: false,
  },
  {
    id: 'bicep-curl',
    name: 'Bicep curl',
    weights: { biceps: 1 },
    variant: '',
    note: 'Nella Tirata, slot 8: presa ibrida.',
    archived: false,
  },

  /* --- Gambe ------------------------------------------------------------ */
  {
    id: 'step-up',
    name: 'Step-up',
    weights: { quads: 1, glutes: 0.5 },
    variant: 'a una gamba',
    note: '',
    archived: false,
  },
  {
    id: 'lunge',
    name: 'Lunge',
    weights: { quads: 1, glutes: 0.5 },
    variant: 'a una gamba',
    note: 'Affondi. Il conto delle ripetizioni è per gamba.',
    archived: false,
  },
  {
    id: 'pistol-squat',
    name: 'Pistol squat',
    weights: { quads: 1, hamstrings: 0.5, glutes: 0.5 },
    variant: '',
    note: 'Prima fai qualche squat di riscaldamento.',
    archived: false,
  },
  {
    id: 'single-leg-rdl',
    name: 'Romanian deadlift',
    weights: { hamstrings: 1, glutes: 0.5 },
    variant: 'con banda',
    note: '',
    archived: false,
  },
  {
    id: 'slider-leg-curl',
    name: 'Slider leg curl',
    weights: { hamstrings: 1, glutes: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'hip-thrust',
    name: 'Hip thrust',
    weights: { glutes: 1 },
    variant: 'a una gamba',
    note: '',
    archived: false,
  },
  {
    id: 'reverse-nordic-curl',
    name: 'Reverse Nordic curl',
    weights: { quads: 1 },
    variant: '',
    note: 'Cuscino sotto le ginocchia, ampiezza controllata.',
    archived: false,
  },
  {
    id: 'calf-raise',
    name: 'Calf raise',
    weights: { calves: 1 },
    variant: 'a una gamba',
    note: '',
    archived: false,
  },

  /* --- Fuori dal conteggio del volume ----------------------------------- */
  {
    id: 'double-crunch',
    name: 'Double crunch',
    weights: {},
    variant: '',
    note: 'Addome: fuori dal conteggio del volume.',
    archived: false,
  },
  {
    id: 'chin-tuck',
    name: 'Chin tuck',
    weights: {},
    variant: '',
    note: 'Collo e postura: fuori dal conteggio del volume.',
    archived: false,
  },
]

/**
 * Aggiunge alla libreria gli esercizi di partenza che non ci sono. Quelli che
 * ci sono restano come stanno, anche se modificati a mano: e' il modo di
 * allargare la libreria senza passare sopra alle scelte di chi usa l'app.
 */
export function withMissingSeedExercises(current: Exercise[]): Exercise[] {
  const known = new Set(current.map((e) => e.id))
  const missing = SEED_EXERCISES.filter((seed) => !known.has(seed.id))
  return [...current, ...missing.map((seed) => ({ ...seed, weights: { ...seed.weights } }))]
}

/**
 * Applica la libreria di partenza a una libreria esistente: aggiorna gli
 * esercizi che ci sono, aggiunge quelli nuovi, lascia stare quelli creati a
 * mano. Di un esercizio aggiornato si tiene solo l'archiviazione: e' una
 * scelta di chi usa l'app, non del piano.
 */
export function withSeedExercises(current: Exercise[]): Exercise[] {
  const seeded = SEED_EXERCISES.map((seed) => {
    const existing = current.find((e) => e.id === seed.id)
    return {
      ...seed,
      weights: { ...seed.weights },
      archived: existing?.archived ?? seed.archived,
    }
  })
  const seededIds = new Set(seeded.map((e) => e.id))
  return [...seeded, ...current.filter((e) => !seededIds.has(e.id))]
}
