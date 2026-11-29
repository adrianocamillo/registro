import { expect, test } from '@playwright/test'
import { expectNoConsoleErrors, openFresh, shot, watchConsole } from './helpers'

test('il calcolatore simula un ciclo senza salvare niente', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Piano' }).click()
  await expect(page.getByText('8 muscoli su 11 nel range')).toBeVisible()
  await shot(page, info, '20-piano')

  await page.getByRole('button', { name: /Volume del piano/ }).click()
  await expect(page.getByRole('dialog', { name: 'Calcolatore di volume' })).toBeVisible()
  await shot(page, info, '21-calcolatore')

  // Una simulazione: due Legs in piu'.
  const legsPlus = page.getByRole('button', { name: /^Legs, Volte per ciclo: una in più/ })
  await legsPlus.click()
  await legsPlus.click()
  await expect(page.getByText('Simulazione: niente viene salvato.')).toBeVisible()
  await shot(page, info, '22-calcolatore-simulazione')

  // Annullando, il ciclo resta com'era.
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByText('8 giorni')).toBeVisible()

  expectNoConsoleErrors(errors)
})

test('il piano si modifica e il volume cambia di conseguenza', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await page.getByRole('button', { name: 'Piano' }).click()
  await page.getByRole('button', { name: /Upper A/ }).click()
  await expect(page.getByLabel('Nome')).toHaveValue('Upper A')

  // Togliendo un esercizio, in basso compare cosa cambia.
  await page.getByRole('button', { name: /^Elimina: Decline push-up/ }).first().click()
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
