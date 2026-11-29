import { expect, type Page, type TestInfo } from '@playwright/test'

/** Nessun errore in console: vale per ogni test. */
export function watchConsole(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

export function expectNoConsoleErrors(errors: string[]): void {
  expect(errors, `errori in console:\n${errors.join('\n')}`).toEqual([])
}

/** Salva uno screenshot in screenshots/<progetto>/<nome>.png */
export async function shot(page: Page, info: TestInfo, name: string): Promise<void> {
  // WebKit a volte non ha ancora ridipinto: un attimo e lo screenshot e' pulito.
  await page.waitForTimeout(200)
  await page.screenshot({
    path: `screenshots/${info.project.name}/${name}.png`,
    animations: 'disabled',
  })
}

/** Apre l'app partendo da un archivio pulito. */
export async function openFresh(page: Page, path = '/'): Promise<void> {
  await page.goto(path)
  await page.evaluate(async () => {
    const databases = await indexedDB.databases?.()
    await Promise.all(
      (databases ?? []).map(
        (database) =>
          new Promise<void>((resolve) => {
            if (!database.name) return resolve()
            const request = indexedDB.deleteDatabase(database.name)
            request.onsuccess = () => resolve()
            request.onerror = () => resolve()
            request.onblocked = () => resolve()
          }),
      ),
    )
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Oggi', exact: true }).first()).toBeVisible()
}
