import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const reading = (page: Page, label: string) =>
  page.getByText(label, { exact: true }).locator('+ dd').innerText().then(parseFloat)

async function basin(page: Page) {
  await page.goto('/')
  await button(page, 'Puddle').click()
  await page.getByText('Inspector', { exact: true }).click()
  await button(page, '4.7 mm drip').click()
  await page.getByLabel('Model refill').check()
  await expect(page.getByLabel('Basin depth')).toHaveValue('3')
}

test('only the documented release gets the shallow-water comparison', async ({ page }) => {
  await basin(page)
  await expect(page.getByLabel('Shallow water')).toContainText('Approximated')
  await button(page, '8 mm original').click()
  await expect(page.getByLabel('Shallow water')).toContainText('Experimental')
})

test('orbit holds the paused refill, both rates replay it and reset clears only the water response', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await basin(page)
  await page.clock.pauseAt(new Date(60_000))
  const slider = page.getByRole('slider')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 420, y: 470, width: 520, height: 80 },
  }))
  const calm = await capture()
  let first
  for (const divisor of [1, 16]) {
    await slider.press('End')
    await page.getByLabel('Playback speed').selectOption(String(divisor))
    await button(page, 'Replay').click()
    await page.clock.fastForward(16)
    await page.clock.fastForward(170 * divisor)
    await button(page, 'Pause').click()
    const measures = await page.getByLabel('Basin measurements').innerText()
    expect(await reading(page, 'Cavity depth')).toBeGreaterThan(1)
    if (first) expect(measures).toEqual(first)
    first = measures
    const wave = await capture()
    let bent = 0
    let wet = 0
    for (let i = 1; i < wave.data.length; i += 4) {
      if (Math.abs(wave.data[i] - calm.data[i]) <= 20) continue
      if (Math.floor(i / 4) % wave.width < 180) wet++
      else bent++
    }
    expect(wet).toBeLessThan(5)
    expect(bent).toBeGreaterThan(30)
    await page.mouse.move(640, 350)
    await page.mouse.down()
    await page.mouse.move(740, 300)
    await page.mouse.up()
    await page.clock.fastForward(30_000)
    await expect(page.getByLabel('Scene time')).toHaveText('170.000 ms')
    expect(await page.getByLabel('Basin measurements').innerText()).toEqual(measures)
    await button(page, 'Overview').click()
  }
  await button(page, 'Reset').click()
  await button(page, 'Puddle').click()
  await expect(page.getByLabel('Model refill')).not.toBeChecked()
  await expect(page.getByLabel('Basin depth')).toHaveValue('3')
  await expect(page.getByLabel('Basin measurements')).toBeHidden()
})

test('the raised lip breaks the calm silhouette and releases a fading wave across the sky', async ({ page }) => {
  await basin(page)
  const slider = page.getByRole('slider')
  const view = page.getByLabel('Inspection view')
  await view.selectOption('Surface-level')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 320, y: 360, width: 640, height: 120 },
  }))
  function changes(a: PNG, b: PNG, from: number, to: number, bottom = 120) {
    let count = 0
    for (let y = 0; y < bottom; y++) for (let x = from; x < to; x++) {
      const i = (y * a.width + x) * 4 + 1
      if (Math.abs(a.data[i] - b.data[i]) > 15) count++
    }
    return count
  }
  const calm = await capture()
  await button(page, 'Jump to contact').click()
  const contact = Number(await slider.inputValue())
  const seek = (ms: number) => slider.fill(String(contact + 1000 * ms))
  await seek(-1)
  expect(changes(calm, await capture(), 410, 600)).toBeLessThan(10)
  // The undisturbed surface is at row 76. Look above it, outside the bead.
  await seek(8)
  expect(changes(calm, await capture(), 420, 600, 70)).toBeGreaterThan(100)
  await view.selectOption('Top-down')
  await seek(-1)
  const sky = await capture()
  await seek(8)
  const early = await capture()
  expect(changes(sky, early, 405, 505)).toBeGreaterThan(100)
  expect(changes(sky, early, 565, 640)).toBeLessThan(10)
  // Macro reflects the canopy across the far side of the expanding wave.
  await view.selectOption('Macro')
  const canopy = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 320, y: 125, width: 640, height: 120 },
  }))
  await seek(-1)
  const still = await canopy()
  await seek(3)
  expect(changes(still, await canopy(), 180, 460, 70)).toBeLessThan(10)
  await seek(38)
  const height = await reading(page, 'Wave amplitude')
  expect(height).toBeGreaterThan(0.01)
  expect(changes(still, await canopy(), 180, 460, 70)).toBeGreaterThan(100)
  await slider.press('End')
  expect(await reading(page, 'Wave amplitude')).toBeLessThan(height / 2)
  expect(changes(still, await canopy(), 180, 460, 70)).toBeLessThan(10)
})

test('bed limits the cavity, shallow water refills later and both basins retain the drip', async ({ page }) => {
  await basin(page)
  const slider = page.getByRole('slider')
  let deepRecovery = 0
  for (const depth of [3, 1.5]) {
    await page.getByLabel('Basin depth').selectOption(String(depth))
    expect(await reading(page, 'Basin transfer')).toBe(0)
    await button(page, 'Jump to contact').click()
    const contact = Number(await slider.inputValue())
    expect(await reading(page, 'Cavity depth')).toBe(0)
    expect(await reading(page, 'Basin transfer')).toBeCloseTo(54.36, 1)
    expect(await reading(page, 'Airborne volume')).toBe(0)
    await slider.fill(String(contact + 8000))
    expect(await reading(page, 'Cavity depth')).toBeCloseTo(depth, 2)
    expect(await reading(page, 'Rim height')).toBeGreaterThan(0.1)
    const recovery = await reading(page, 'Refill time')
    expect(recovery).toBeGreaterThan(Math.max(8, deepRecovery))
    deepRecovery = recovery
    // Finite-depth dispersion, 12 mm wavelength, fresh water
    expect(await reading(page, 'Crest speed')).toBeCloseTo(depth === 3 ? 0.229 : 0.193, 2)
    const radius = await reading(page, 'Crest radius')
    await slider.fill(String(contact + 28_000))
    expect((await reading(page, 'Crest radius') - radius) / 20).toBeCloseTo(depth === 3 ? 0.229 : 0.193, 2)
    await slider.fill(String(contact + Math.round(recovery * 1000) + 3000))
    expect(await reading(page, 'Cavity depth')).toBe(0)
    expect(await reading(page, 'Rebound')).toBeGreaterThan(0)
    await slider.press('End')
    expect(await reading(page, 'Basin transfer')).toBeCloseTo(54.36, 1)
    expect(await reading(page, 'Rebound')).toBe(0)
  }
})
