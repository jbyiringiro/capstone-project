import { chromium, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// End-to-end checks for communication stages and the progress view on the production build: the
// caregiver chooses a stage behind the PIN, the board changes with it, a message is never capped
// at any length, and the child's own record (pictures per message, different and new words)
// follows what was spoken on this device.
//
//   npm run build && npm run preview, then node scripts/check-development.mjs
const output = process.env.VUGA_EVIDENCE_DIR || fileURLToPath(new URL('../../docs/screenshots/final-submission-2026-12/', import.meta.url))
const evidence = process.env.VUGA_EVIDENCE_FILE || fileURLToPath(new URL('../../docs/evidence/development-stages.json', import.meta.url))
const baseURL = process.env.VUGA_PREVIEW_URL || 'http://127.0.0.1:4175/'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: process.env.VUGA_BROWSER_CHANNEL || 'msedge', headless: true })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
await context.addInitScript(() => {
  if ('speechSynthesis' in window) Object.defineProperty(window.speechSynthesis, 'getVoices', { configurable: true, value: () => [] })
})
const page = await context.newPage()
page.setDefaultTimeout(15000)
const checks = [], screenshots = [], pageErrors = []
page.on('pageerror', error => pageErrors.push(error.message))
const board = page.locator('.board:visible')
const child = page.locator('.child-board:visible')
const slotsOnPage = () => board.locator('.symbol-grid > .symbol-tile, .symbol-grid > .grid-slot')
const tab = name => page.getByRole('navigation', { name: 'Ibyiciro by’umurezi', exact: true }).getByRole('button', { name, exact: true }).click()
const back = () => page.locator('.dash .app-header').getByRole('button', { name: 'Subira ku kibaho', exact: true }).click()
const stat = label => page.locator('.progress-stats > div').filter({ hasText: label }).locator('b')

async function check(name, action) { await action(); checks.push({ name, status: 'passed' }); console.log(`PASS ${checks.length}: ${name}`) }
async function screenshot(name, options = {}) { await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled', ...options }); screenshots.push(`${name}.png`) }
// One part of the caregiver screen, in a viewport tall enough that the sticky header stays clear of it.
async function part(name, locator) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: size.width, height: 2600 })
  await locator.screenshot({ path: `${output}/${name}.png`, animations: 'disabled' })
  await page.setViewportSize(size)
  screenshots.push(`${name}.png`)
}
async function caregiver(from) {
  await from.getByRole('button', { name: "Igenamiterere ry'umurezi", exact: true }).focus()
  await page.keyboard.press('Enter')
  const gate = page.locator('.parent-access')
  await expect(gate).toHaveAttribute('data-mode', /setup|unlock/)
  const setup = await gate.getAttribute('data-mode') === 'setup'
  if (setup) await gate.getByRole('button', { name: 'Komeza nta konti', exact: true }).click()
  await gate.getByLabel('Umubare w’ibanga', { exact: true }).fill('246810')
  if (setup) {
    await gate.getByLabel('Ongera wandike umubare w’ibanga', { exact: true }).fill('246810')
    await gate.getByRole('button', { name: 'Bika kandi winjire', exact: true }).click()
    await gate.getByRole('button', { name: 'Nayanditse, komeza', exact: true }).click()
  } else await gate.getByRole('button', { name: 'Injira', exact: true }).click()
  await expect(page.locator('.dash')).toBeVisible()
}
async function chooseStage(id) {
  await page.getByRole('button', { name: `Hitamo intambwe ya ${id}`, exact: true }).click()
  await expect(page.locator('.dash-save-note')).toContainText(`Intambwe ya ${id}`)
  await expect(page.locator('.progress-stage.active .progress-stage-number')).toHaveText(String(id))
}
const stored = () => page.evaluate(async () => {
  const database = await new Promise((resolve, reject) => { const r = indexedDB.open('vuga'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error) })
  try {
    const read = name => new Promise((resolve, reject) => { const r = database.transaction(name).objectStore(name).getAll(); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error) })
    return { messages: await read('messages'), tap_events: await read('tap_events') }
  } finally { database.close() }
})
const spokenCount = async () => (await stored()).messages.filter(m => m.spoken_at).length
// Finds a picture through the section tabs and pages, as a child would, and taps it.
async function tapKey(key) {
  const tile = board.locator(`.symbol-grid [data-symbol="${key}"]`)
  if (await tile.count()) return tile.click()
  const categories = board.locator('.category-bar .category-button')
  for (let c = 0; c < await categories.count(); c++) {
    await categories.nth(c).click()
    for (;;) {
      if (await tile.count()) return tile.click()
      const next = board.getByRole('button', { name: 'Urupapuro rukurikira', exact: true })
      if (!(await next.count()) || await next.isDisabled()) break
      await next.click()
    }
  }
  throw new Error(`No picture ${key} on the board`)
}
async function compose(keys) {
  for (const [i, key] of keys.entries()) {
    await tapKey(key)
    await expect(board.locator('.message-tray .message-chip')).toHaveCount(i + 1)
  }
}
async function speak() {
  const before = await spokenCount()
  await board.getByRole('button', { name: 'Vuga ubutumwa', exact: true }).click()
  await expect.poll(spokenCount, { timeout: 20000 }).toBe(before + 1)
}

try {
  await page.goto(baseURL)
  await expect(board).toBeVisible()
  // Let the first visit finish installing the offline copy, so the checks do not race the download.
  const installed = await page.evaluate(() => Promise.race([
    navigator.serviceWorker ? navigator.serviceWorker.ready.then(() => true) : Promise.resolve(false),
    new Promise(resolve => setTimeout(() => resolve(false), 90000))
  ]))
  if (!installed) console.log('Note: the service worker was not active after 90 s; continuing online.')

  await check('The caregiver area lists four stages, none chosen yet, and an empty record', async () => {
    await caregiver(board)
    await tab('Iterambere')
    await expect(page.locator('.progress-stage')).toHaveCount(4)
    await expect(page.locator('.progress-stage.active')).toHaveCount(0)
    await expect(page.locator('.progress-record .dash-empty')).toBeVisible()
    await part('progress-stages', page.locator('section[aria-labelledby="stages-title"]'))
  })

  await check('Stage 2 shows six large pictures per page with no suggestions, and still takes a five-picture sentence', async () => {
    await chooseStage(2)
    await back()
    await expect(board).toBeVisible()
    await expect(slotsOnPage()).toHaveCount(6)
    await expect(board.locator('.suggestion-row .suggestion-tile')).toHaveCount(0)
    await compose(['I', 'WANT', 'DRINK', 'WATER', 'AGAIN'])
    await expect(board.locator('.message-sentence')).toHaveText('Ndashaka kunywa amazi nanone.')
    await screenshot('board-stage-2')
    await speak()
    const { messages, tap_events } = await stored()
    const last = messages.filter(m => m.spoken_at).at(-1)
    expect(tap_events.filter(e => e.message_id === last.message_id && e.action_type === 'select')).toHaveLength(5)
  })

  await check('Stage 3 shows twelve pictures per page and three suggestions', async () => {
    await caregiver(board)
    await tab('Iterambere')
    await chooseStage(3)
    await back()
    await expect(slotsOnPage()).toHaveCount(12)
    await expect(board.locator('.suggestion-row .suggestion-tile')).toHaveCount(3)
    await compose(['I', 'WANT', 'PLAY', 'BALL'])
    await expect(board.locator('.message-sentence')).toHaveText('Ndashaka gukina umupira.')
    await speak()
  })

  await check('Stage 1 turns on child mode with at most four large pictures; each tap is a one-picture message', async () => {
    await caregiver(board)
    await tab('Iterambere')
    await chooseStage(1)
    await back()
    await expect(child).toBeVisible()
    const cards = child.locator('.child-grid .child-card')
    expect(await cards.count()).toBeLessThanOrEqual(4)
    expect(await cards.count()).toBeGreaterThan(0)
    const before = await spokenCount()
    await cards.first().click()
    await expect.poll(spokenCount).toBe(before + 1)
    await screenshot('child-stage-1')
  })

  await check('The record counts the three messages, the five-picture longest and the words used for the first time', async () => {
    await caregiver(child)
    await tab('Iterambere')
    await expect(stat('Ubutumwa mu minsi')).toHaveText('3')
    await expect(stat('Ubutumwa burebure')).toHaveText('5')
    await expect(stat('Amashusho ku butumwa')).toHaveText('3.3')
    const words = Number(await stat('Amagambo atandukanye').textContent())
    expect(words).toBeGreaterThanOrEqual(8)
    await expect(page.locator('.progress-new-words li')).toHaveCount(words)
    await expect(page.locator('.progress-weekly tbody tr')).toHaveCount(8)
    await part('progress-record', page.locator('.progress-record'))
  })

  await check('Changing a stage setting by hand is shown, and the stage can be restored', async () => {
    await chooseStage(3)
    await tab('Ikibaho')
    // The radio follows the saved setting, so wait for the save rather than expecting it at once.
    const twenty = page.getByRole('radio', { name: /^20/ })
    await twenty.click()
    await expect(twenty).toBeChecked()
    await tab('Iterambere')
    await expect(page.locator('.progress-stage-current')).toContainText('wahinduye')
    await page.getByRole('button', { name: 'Garura uko intambwe ya 3 iteye', exact: true }).click()
    await expect(page.locator('.progress-stage-current')).toHaveText('Intambwe y’ubu')
  })

  if (pageErrors.length) throw new Error(`Page errors: ${pageErrors.join(' | ')}`)
} finally {
  await writeFile(evidence, JSON.stringify({ suite: 'development-stages', run_at: new Date().toISOString(), browser: process.env.VUGA_BROWSER_CHANNEL || 'msedge', base_url: baseURL, checks, screenshots, page_errors: pageErrors }, null, 2) + '\n')
  await browser.close()
}
console.log(`${checks.length} checks passed; evidence in ${evidence}`)
