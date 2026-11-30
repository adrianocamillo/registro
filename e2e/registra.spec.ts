import { expect, test } from '@playwright/test'
import { expectNoConsoleErrors, openFresh, shot, watchConsole } from './helpers'

test('registra una seduta, sostituisce un esercizio e la chiude', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await shot(page, info, '01-oggi-prima')

  // Inizia l'allenamento previsto dal ciclo.
  await page.getByRole('button', { name: 'Inizia' }).click()
  await expect(page.getByText('0 di 12 serie')).toBeVisible()

  // Prima serie con lo stepper: due tap, una mano.
  const firstPlus = page.getByRole('button', { name: /una in più/ }).first()
  await firstPlus.click()
  await firstPlus.click()
  await expect(page.getByText('1 di 12 serie')).toBeVisible()

  // Seconda serie digitando il numero.
  const secondField = page.getByRole('textbox', { name: /Pull-up/ }).first()
  await secondField.fill('11')
  await expect(page.getByText('2 di 12 serie')).toBeVisible()

  await shot(page, info, '02-oggi-registrando')

  // Lo slot 1 risulta completo.
  await expect(page.getByLabel('Slot 1').getByLabel('Fatto')).toBeVisible()

  // Sostituzione di un esercizio dal menu a pressione lunga.
  const row = page.getByText('Dip').first()
  await row.click({ button: 'right' }).catch(() => undefined)
  await page.waitForTimeout(100)

  // Il menu rapido si apre con la pressione lunga: la si simula.
  await row.dispatchEvent('pointerdown', { clientX: 100, clientY: 300 })
  await page.waitForTimeout(600)
  await row.dispatchEvent('pointerup', { clientX: 100, clientY: 300 })
  await expect(page.getByRole('button', { name: 'Sostituisci', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Sostituisci', exact: true }).click()

  await expect(page.getByRole('dialog', { name: 'Sostituisci esercizio' })).toBeVisible()
  await shot(page, info, '03-sostituisci')
  await page.getByRole('button', { name: 'Pike push-up' }).click()

  await expect(page.getByText('Pike push-up').first()).toBeVisible()

  // Chiude la seduta.
  await page.getByRole('button', { name: 'Termina allenamento' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Termina allenamento' }).click()
  await expect(page.getByText('Fatto', { exact: true }).first()).toBeVisible()

  await shot(page, info, '04-oggi-chiusa')
  expectNoConsoleErrors(errors)
})

test('registrare una serie non sposta il resto della pagina e non c e il pulsante Salta', async ({ page }) => {
  const errors = watchConsole(page)
  await openFresh(page)
  await page.getByRole('button', { name: 'Inizia' }).click()
  await expect(page.getByText('0 di 12 serie')).toBeVisible()

  // Per saltare uno slot basta non compilarlo: nessun pulsante dedicato.
  await expect(page.getByRole('button', { name: 'Salta', exact: true })).toHaveCount(0)

  // Il "+" del secondo slot deve restare dov'e' mentre registro il primo.
  const secondPlus = page.getByRole('button', { name: /una in più/ }).nth(1)
  await expect(secondPlus).toBeVisible()
  const before = await secondPlus.boundingBox()

  await page.getByRole('button', { name: /una in più/ }).first().click()
  await expect(page.getByText('1 di 12 serie')).toBeVisible()
  // Il tempo di una eventuale scrollata morbida.
  await page.waitForTimeout(800)

  const after = await secondPlus.boundingBox()
  expect(before).not.toBeNull()
  expect(after?.y).toBeCloseTo(before?.y ?? 0, 0)

  await expect(page.getByRole('button', { name: 'Salta', exact: true })).toHaveCount(0)
  expectNoConsoleErrors(errors)
})

test('aggiunge un allenamento passato dallo storico', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Storico' }).click()
  await expect(page.getByText('Ancora nessun allenamento')).toBeVisible()
  await shot(page, info, '05-storico-vuoto')

  await page.getByRole('button', { name: 'Aggiungi un allenamento passato' }).click()
  await expect(page.getByRole('dialog', { name: 'Allenamento passato' })).toBeVisible()

  const dateField = page.getByLabel('Data')
  await dateField.fill('2026-11-20')
  await page.getByRole('button', { name: /^Gambe/ }).click()

  // Si compila come in Oggi.
  await expect(page.getByText('0 di 11 serie')).toBeVisible()
  const plus = page.getByRole('button', { name: /una in più/ }).first()
  await plus.click()
  await expect(page.getByText('1 di 11 serie')).toBeVisible()
  await shot(page, info, '06-seduta-passata')

  await page.getByRole('button', { name: 'Indietro' }).click()
  await expect(page.getByText('Gambe')).toBeVisible()
  await shot(page, info, '07-storico-pieno')

  expectNoConsoleErrors(errors)
})

test('da Oggi, cambiare allenamento e cambiare giorno sono due cose distinte', async ({
  page,
}, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  // Il bottone in alto a destra cambia l'ALLENAMENTO di oggi.
  await page.getByRole('button', { name: 'Cambia allenamento' }).click()
  const scelta = page.getByRole('dialog', { name: 'Che allenamento stai facendo' })
  await expect(scelta).toBeVisible()
  await shot(page, info, '22-cambia-allenamento')
  await scelta.getByRole('button', { name: 'Annulla' }).click()
  await expect(scelta).toBeHidden()

  // La riga in basso cambia il GIORNO: porta a un'altra data.
  await page.getByRole('button', { name: 'Registra un altro giorno' }).click()
  const altroGiorno = page.getByRole('dialog', { name: 'Allenamento passato' })
  await expect(altroGiorno).toBeVisible()
  await expect(altroGiorno.getByLabel('Data')).toBeVisible()
  await shot(page, info, '23-altro-giorno')

  // Registra ieri senza toccare oggi.
  await altroGiorno.getByLabel('Data').fill('2026-11-21')
  await altroGiorno.getByRole('button', { name: /^Parte alta/ }).click()
  await expect(page.getByText('0 di 12 serie')).toBeVisible()
  await page.getByRole('button', { name: /una in più/ }).first().click()
  await expect(page.getByText('1 di 12 serie')).toBeVisible()

  // Oggi e' rimasto intatto: nessuna seduta aperta.
  await page.getByRole('button', { name: 'Indietro' }).click()
  await expect(page.getByRole('button', { name: 'Inizia' })).toBeVisible()

  expectNoConsoleErrors(errors)
})

test('un giorno non puo avere due sedute', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  // Apre la seduta di oggi.
  await page.getByRole('button', { name: 'Inizia' }).click()
  await expect(page.getByText('0 di 12 serie')).toBeVisible()

  // Prova ad aggiungerne un'altra sulla stessa data.
  await page.getByRole('button', { name: 'Registra un altro giorno' }).click()
  const sheet = page.getByRole('dialog', { name: 'Allenamento passato' })
  await expect(sheet).toBeVisible()

  // Niente elenco di allenamenti: solo quella che c'e' gia'.
  await expect(sheet.getByText('Quel giorno ha già un allenamento.')).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Apri la seduta/ })).toBeVisible()
  await shot(page, info, '24-giorno-occupato')

  expectNoConsoleErrors(errors)
})
