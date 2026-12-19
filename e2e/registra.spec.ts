import { expect, test } from '@playwright/test'
import { expectNoConsoleErrors, openFresh, shot, watchConsole } from './helpers'

test('registra una seduta, sostituisce un esercizio e la chiude', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  await shot(page, info, '01-oggi-prima')

  // Inizia l'allenamento previsto dal ciclo.
  await page.getByRole('button', { name: 'Inizia' }).click()
  await expect(page.getByText('0 di 12 serie')).toBeVisible()

  // Prima serie con lo stepper: due tap, una mano. Il piu' si preme di fila
  // nello stesso punto, quindi non si deve muovere niente sotto il dito.
  const firstPlus = page.getByRole('button', { name: /una in più/ }).first()
  const prima = await firstPlus.boundingBox()
  await firstPlus.click()
  await firstPlus.click()
  await expect(page.getByText('1 di 12 serie')).toBeVisible()
  expect(await firstPlus.boundingBox()).toEqual(prima)

  // I chili si scrivono nel campo sopra allo stepper, che non si muove.
  const chili = page.getByRole('textbox', { name: /Dip, chili/ }).first()
  await chili.fill('12')
  await expect(chili).toHaveValue('12')
  expect(await firstPlus.boundingBox()).toEqual(prima)

  // Seconda serie digitando il numero.
  const secondField = page.getByRole('textbox', { name: /Pull-up, ripetizioni/ }).first()
  await secondField.fill('11')
  await expect(page.getByText('2 di 12 serie')).toBeVisible()

  await shot(page, info, '02-oggi-registrando')

  // Niente pulsante Salta negli slot: per saltare non si riempie.
  await expect(page.getByRole('button', { name: 'Salta', exact: true })).toHaveCount(0)

  // Un esercizio in piu', deciso mentre ci si allena.
  await page.getByRole('button', { name: 'Aggiungi un esercizio' }).click()
  const aggiungi = page.getByRole('dialog', { name: 'Aggiungi un esercizio' })
  await expect(aggiungi).toBeVisible()
  await shot(page, info, '08-aggiungi-esercizio')
  await aggiungi.getByRole('button', { name: 'Chin-up', exact: true }).click()

  // Finisce in fondo, nel gruppo "In piu'". Finche' e' vuota non conta: entra
  // nel totale solo quando ci sono delle ripetizioni dentro.
  const inPiu = page.getByLabel('In più')
  await expect(inPiu.getByText('Chin-up')).toBeVisible()
  await expect(page.getByText('2 di 12 serie')).toBeVisible()
  const piuInPiu = inPiu.getByRole('button', { name: /una in più/ })
  await piuInPiu.click()
  await expect(page.getByText('3 di 13 serie')).toBeVisible()

  // E tornando a zero torna fuori dal conto: una aggiunta per sbaglio
  // non obbliga a cancellarla.
  await inPiu.getByRole('button', { name: /una in meno/ }).click()
  await expect(page.getByText('2 di 12 serie')).toBeVisible()
  await piuInPiu.click()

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

  // Chiude la seduta: il bottone sparisce, ed e' l'unica cosa che cambia.
  await page.getByRole('button', { name: 'Termina allenamento' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Termina allenamento' }).click()
  await expect(page.getByRole('button', { name: 'Termina allenamento' })).toHaveCount(0)

  // Una seduta finita resta modificabile: niente sola lettura, niente "Riapri".
  const primoCampo = page.getByRole('textbox', { name: /ripetizioni/ }).first()
  const valorePrima = await primoCampo.inputValue()
  await page.getByRole('button', { name: /una in più/ }).first().click()
  await expect(primoCampo).not.toHaveValue(valorePrima)
  await expect(page.getByRole('button', { name: 'Aggiungi un esercizio' })).toBeVisible()

  await shot(page, info, '04-oggi-chiusa')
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
  await page.getByRole('button', { name: /^Parte bassa 2/ }).click()

  // Si compila come in Oggi.
  await expect(page.getByText('0 di 11 serie')).toBeVisible()
  const plus = page.getByRole('button', { name: /una in più/ }).first()
  await plus.click()
  await expect(page.getByText('1 di 11 serie')).toBeVisible()
  await shot(page, info, '06-seduta-passata')

  await page.getByRole('button', { name: 'Indietro' }).click()
  await expect(page.getByText('Parte bassa 2')).toBeVisible()
  await shot(page, info, '07-storico-pieno')

  expectNoConsoleErrors(errors)
})

test('i chili di un esercizio si ricordano dalla volta prima', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  // Una seduta passata, coi chili scritti sulla prima serie.
  await page.getByRole('button', { name: 'Storico' }).click()
  await page.getByRole('button', { name: 'Aggiungi un allenamento passato' }).click()
  const prima = page.getByRole('dialog', { name: 'Allenamento passato' })
  await prima.getByLabel('Data').fill('2026-11-20')
  await prima.getByRole('button', { name: /^Parte bassa 2/ }).click()

  const peso = page.getByRole('textbox', { name: /chili/ }).first()
  await peso.fill('12')
  await page.getByRole('button', { name: /una in più/ }).first().click()
  await expect(page.getByText('1 di 11 serie')).toBeVisible()
  await page.getByRole('button', { name: 'Indietro' }).click()

  // Lo stesso allenamento il giorno dopo: i chili sono gia' dentro, le
  // ripetizioni no, che quelle cambiano ogni volta.
  await page.getByRole('button', { name: 'Aggiungi un allenamento passato' }).click()
  const dopo = page.getByRole('dialog', { name: 'Allenamento passato' })
  await dopo.getByLabel('Data').fill('2026-11-21')
  await dopo.getByRole('button', { name: /^Parte bassa 2/ }).click()

  await expect(page.getByRole('textbox', { name: /chili/ }).first()).toHaveValue('12')
  await expect(page.getByText('0 di 11 serie')).toBeVisible()
  await shot(page, info, '09-chili-ricordati')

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

  // I giorni del ciclo, piu' gli allenamenti che in libreria ci sono ma nel
  // ciclo no: senza questa sezione la Parte alta 2 non si potrebbe fare da Oggi.
  await expect(scelta.getByText('Fuori dal ciclo')).toBeVisible()
  await expect(scelta.getByRole('button', { name: /^Parte alta 2/ })).toBeVisible()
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
  await altroGiorno.getByRole('button', { name: /^Parte alta 1/ }).click()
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

test('l ultima volta si ricorda per esercizio e per chili', async ({ page }, info) => {
  const errors = watchConsole(page)
  await openFresh(page)

  // Un giorno passato, con lo stesso esercizio due volte: una con dieci chili
  // e una senza niente. Parte bassa 2 ha il pistol squat agli slot 2 e 3.
  await page.getByRole('button', { name: 'Storico' }).click()
  await page.getByRole('button', { name: 'Aggiungi un allenamento passato' }).click()
  const giorno1 = page.getByRole('dialog', { name: 'Allenamento passato' })
  await giorno1.getByLabel('Data').fill('2026-11-20')
  await giorno1.getByRole('button', { name: /^Parte bassa 2/ }).click()

  const primoSlot2 = page.getByLabel('Slot 2')
  await primoSlot2.getByRole('textbox', { name: /chili/ }).fill('10')
  await primoSlot2.getByRole('textbox', { name: /ripetizioni/ }).fill('7')

  const primoSlot3 = page.getByLabel('Slot 3')
  // I chili scritti in uno slot non si propagano agli altri: solo l'apertura
  // della seduta li eredita, e quella e' gia' avvenuta.
  await expect(primoSlot3.getByRole('textbox', { name: /chili/ })).toHaveValue('')
  await primoSlot3.getByRole('textbox', { name: /ripetizioni/ }).fill('13')

  await page.getByRole('button', { name: 'Indietro' }).click()

  // Il giorno dopo, lo stesso allenamento.
  await page.getByRole('button', { name: 'Aggiungi un allenamento passato' }).click()
  const giorno2 = page.getByRole('dialog', { name: 'Allenamento passato' })
  await giorno2.getByLabel('Data').fill('2026-11-21')
  await giorno2.getByRole('button', { name: /^Parte bassa 2/ }).click()

  const riga = page.getByLabel('Slot 2')
  const chili = riga.getByRole('textbox', { name: /chili/ })

  // I chili arrivano dall'ultima volta, e con loro le ripetizioni di quel peso.
  await expect(chili).toHaveValue('10')
  await expect(riga.getByText('Ultima volta: 7')).toBeVisible()

  // Tolti i chili, il riferimento passa alle serie fatte senza peso.
  await chili.fill('')
  await expect(riga.getByText('Ultima volta: 13')).toBeVisible()

  // Un peso mai usato non ha un'ultima volta, e lo dice senza far credere
  // che l'esercizio sia nuovo.
  await chili.fill('99')
  await expect(riga.getByText('Prima volta cos\u00ec')).toBeVisible()
  await shot(page, info, '27-ultima-volta-per-chili')

  expectNoConsoleErrors(errors)
})
