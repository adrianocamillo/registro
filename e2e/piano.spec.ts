import { expect, test } from '@playwright/test'
import { expectNoConsoleErrors, openFresh, shot, watchConsole } from './helpers'

test('il calcolatore simula un ciclo senza salvare niente', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Piano' }).click()
  await expect(page.getByText('2 muscoli su 11 nel range')).toBeVisible()

  // I due giorni ridistribuiti sono questi, e quelli di prima non ci sono piu'.
  await expect(page.getByRole('button', { name: /^Grandi movimenti/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Spalle e braccia/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Spinta/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Tirata/ })).toHaveCount(0)

  await shot(page, info, '20-piano')

  await page.getByRole('button', { name: /Volume del piano/ }).click()
  await expect(page.getByRole('dialog', { name: 'Calcolatore di volume' })).toBeVisible()
  await shot(page, info, '21-calcolatore')

  // Una simulazione: due Gambe in piu'.
  const gambePlus = page.getByRole('button', { name: /^Gambe, Volte per ciclo: una in più/ })
  await gambePlus.click()
  await gambePlus.click()
  await expect(page.getByText('Simulazione: niente viene salvato.')).toBeVisible()
  await shot(page, info, '22-calcolatore-simulazione')

  // Annullando, il ciclo resta com'era.
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByText('7 giorni')).toBeVisible()

  expectNoConsoleErrors(errors)
})

test('il piano si modifica e il volume cambia di conseguenza', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Piano' }).click()
  await page.getByRole('button', { name: /Parte alta/ }).click()
  await expect(page.getByLabel('Nome')).toHaveValue('Parte alta')

  // Il volume si vede da dentro l'allenamento, contato sulle volte nel ciclo.
  await expect(page.getByText('Con Parte alta una volta nel ciclo di 7 giorni.')).toBeVisible()
  await expect(page.getByText('0 muscoli su 7 nel range')).toBeVisible()

  // Togliendo un esercizio, in basso compare cosa cambia.
  await page.getByRole('button', { name: /^Elimina: Dip/ }).first().click()
  await expect(page.getByText('Cambia il volume:')).toBeVisible()
  await shot(page, info, '23-workout-modificato')

  expectNoConsoleErrors(errors)
})

test('le impostazioni cambiano i valori di riferimento', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Piano' }).click()
  await page.getByRole('button', { name: 'Impostazioni' }).click()
  await expect(page.getByRole('heading', { name: 'Impostazioni' }).first()).toBeVisible()
  await shot(page, info, '24-impostazioni')

  await page.getByRole('button', { name: 'Volume ottimale' }).click()
  await expect(page.getByText('MEV').first()).toBeVisible()
  await shot(page, info, '25-volume-ottimale')

  expectNoConsoleErrors(errors)
})

test('gli aggiornamenti si possono chiedere a mano', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Piano' }).click()
  await page.getByRole('button', { name: 'Impostazioni' }).click()

  // Il bottone c'e' sempre, non solo quando l'aggiornamento si fa vedere da solo.
  const controlla = page.getByRole('button', { name: /Controlla aggiornamenti/ })
  await expect(controlla).toBeVisible()

  // Nel browser aperto a mano non c'e' service worker, e l'app lo dice invece
  // di restare zitta: premere deve sempre rispondere qualcosa.
  await controlla.click()
  await expect(page.getByText('Si controlla solo nell\u2019app installata')).toBeVisible()
  await shot(page, info, '26-aggiornamenti')

  expectNoConsoleErrors(errors)
})

test('il dettaglio del muscolo dice quali esercizi e in quale allenamento', async ({
  page,
}, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Piano' }).click()
  await page.getByRole('button', { name: /Volume del piano/ }).click()

  await page.getByRole('button', { name: /^Deltoidi anteriori/ }).click()
  const dettaglio = page.getByRole('dialog', { name: 'Deltoidi anteriori' })
  await expect(dettaglio).toBeVisible()

  // Non basta sapere in quale allenamento: servono gli esercizi, uno per riga.
  await expect(dettaglio.getByText('Parte alta \u00b7 una volta nel ciclo')).toBeVisible()
  await expect(dettaglio.getByText('Dip', { exact: true })).toBeVisible()
  await expect(dettaglio.getByText('Grandi movimenti \u00b7 una volta nel ciclo')).toBeVisible()
  await expect(dettaglio.getByText('Decline push-up', { exact: true })).toBeVisible()
  await expect(dettaglio.getByText('Pike push-up', { exact: true })).toBeVisible()

  await shot(page, info, '25-muscolo-esercizi')
  expectNoConsoleErrors(errors)
})
