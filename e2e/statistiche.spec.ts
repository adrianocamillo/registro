import { expect, test } from '@playwright/test'
import { expectNoConsoleErrors, shot, watchConsole } from './helpers'

test.beforeEach(async ({ page }) => {
  await page.goto('/?demo')
  await expect(page.getByText('Modalità demo: dati finti, archivio separato.')).toBeVisible()
})

test('le statistiche mostrano volume, confronto e dettaglio del muscolo', async ({ page }, info) => {
  const errors = watchConsole(page)

  await page.getByRole('button', { name: 'Statistiche' }).click()
  await expect(page.getByRole('heading', { name: 'Statistiche' }).first()).toBeVisible()
  await shot(page, info, '10-statistiche')

  await page.getByRole('button', { name: /Volume/ }).first().click()
  await expect(page.getByText('SERIE / SETTIMANA')).toBeVisible()
  await shot(page, info, '11-volume')

  // Confronto con il piano: compare il segno sulla barra.
  await page.getByRole('button', { name: /Confronta con/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Piano' }).click()
  await expect(page.getByText('Piano').first()).toBeVisible()
  await shot(page, info, '12-volume-confronto')

  // Solo fuori range riduce la lista.
  await page.getByRole('switch', { name: 'Solo fuori range' }).click()
  await shot(page, info, '13-volume-fuori-range')
  await page.getByRole('switch', { name: 'Solo fuori range' }).click()

  // Dettaglio di un muscolo.
  await page.getByRole('button', { name: /^Petto:/ }).click()
  await expect(page.getByText('serie / settimana').first()).toBeVisible()
  await expect(page.getByRole('img', { name: /Ultimi cicli|Ultime settimane|Ultimi mesi/ })).toBeVisible()
  await shot(page, info, '14-muscolo')

  expectNoConsoleErrors(errors)
})

test('esercizi e costanza si aprono dal riepilogo', async ({ page }, info) => {
  const errors = watchConsole(page)

  await page.getByRole('button', { name: 'Statistiche' }).click()
  await page.getByRole('button', { name: /Esercizi/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Esercizi' }).first()).toBeVisible()
  await shot(page, info, '15-esercizi')

  await page.getByRole('button', { name: /^Dip/ }).first().click()
  await expect(page.getByText('Migliore serie').first()).toBeVisible()
  await shot(page, info, '16-esercizio')

  await page.getByRole('button', { name: 'Statistiche' }).click()
  await page.getByRole('button', { name: /Costanza/ }).first().click()
  await expect(page.getByText('Serie completate')).toBeVisible()
  await shot(page, info, '17-costanza')

  expectNoConsoleErrors(errors)
})
