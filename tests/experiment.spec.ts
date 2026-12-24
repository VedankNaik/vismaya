import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { PNG } from 'pngjs'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
function changedPixels(before: PNG, after: PNG) {
  let changes = 0
  for (let i = 1; i < before.data.length; i += 4) {
    if (Math.abs(before.data[i] - after.data[i]) > 20) changes++
  }
  return changes
}
function expectSameView(before: PNG, after: PNG) {
  expect(changedPixels(before, after)).toBeLessThan(60)
}
async function save(page: Page) {
  const ready = page.waitForEvent('download')
  await button(page, 'Save experiment').click()
  const file = await ready
  return JSON.parse(await readFile(await file.path(), 'utf8'))
}

async function load(page: Page, data: unknown) {
  await page.getByLabel('Load experiment').setInputFiles({
    name: 'experiment.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  })
}

test('the coated sample releases the drop, replays in midair and stops at the next touch', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  const sample = page.getByLabel('Stone sample')
  await expect(sample).toHaveValue('Natural')
  await sample.selectOption('Repellent')
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const slider = page.getByRole('slider')
  const ground = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 390, y: 340, width: 500, height: 160 },
  }))
  const dry = await ground()
  const above = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 590, y: 160, width: 100, height: 100 },
  }))
  const empty = await above()
  await button(page, 'Jump to contact').click()
  const contact = await ground()
  await button(page, 'Peak spread').click()
  await expect(page.locator('#airborne')).toHaveText('0.00 µL')
  expect(parseFloat(await page.locator('#contact-width').innerText())).toBeGreaterThan(8)
  await slider.fill('265000')
  await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
  await expect(page.locator('#airborne')).toHaveText('268.08 µL')
  await expect(page.locator('#on-stone')).toHaveText('0.000 µL')
  expect(parseFloat(await page.locator('#gap').innerText())).toBeGreaterThan(5)
  expectSameView(dry, await ground())
  const airborne = await above()
  expect(changedPixels(empty, airborne)).toBeGreaterThan(2000)
  const data = await save(page)
  await button(page, 'Reset').click()
  await expect(sample).toHaveValue('Natural')
  await load(page, data)
  await expect(sample).toHaveValue('Repellent')
  await expect(slider).toHaveValue('265000')
  expectSameView(dry, await ground())
  expectSameView(airborne, await above())
  await slider.press('End')
  await expect(page.getByLabel('Drop state')).toHaveText('Stone contact')
  await expect(page.locator('#gap')).toHaveText('0.000 mm')
  expectSameView(contact, await ground())
})

test('invalid files preserve the applied feed, lighting, clock and camera', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByLabel('Water source').selectOption('Terracotta')
  await button(page, 'Start feed').click()
  await button(page, 'Jump to detachment').click()
  await page.getByLabel('Inspection view').selectOption('Source macro')
  await button(page, 'Laboratory').click()
  const data = await save(page)
  const status = page.locator('#message')
  await load(page, { ...data, modelVersion: 'future' })
  await expect(status).toContainText('Unsupported')
  for (const patch of [
    { camera: { ...data.camera, preset: 'Tracking', tracking: false } },
    { timeUs: 1e12 }, { seed: 0 }, { camera: { ...data.camera, zoom: -1 } },
    { feed: { ...data.feed, rate: 1 } }, { release: { ...data.release, diameter: 0.00101 } },
    { material: { ...data.material, depthMm: 999 } }, { junk: 'x'.repeat(17000) },
  ]) {
    await load(page, { ...data, ...patch })
    await expect(status).toContainText('unsafe')
    expect(await save(page)).toEqual(data)
  }
  await button(page, 'Reset').click()
  await load(page, data)
  await expect(status).toContainText('Loaded and paused')
  expect(await save(page)).toEqual(data)
})

test('save the applied fall and a custom camera, then load the paused moment after reset', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await button(page, '4.7 mm drip').click()
  await button(page, 'Laboratory').click()
  await page.getByLabel('Inspection view').selectOption('Tracking')
  await page.getByLabel('Playback speed').selectOption('16')
  await page.getByLabel('Step size').selectOption('50')
  await page.getByRole('slider').fill('75345')
  await page.mouse.move(620, 300)
  await page.mouse.down()
  await page.mouse.move(720, 280)
  await page.mouse.up()
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 390, y: 130, width: 500, height: 430 },
  }))
  const before = await capture()
  await page.getByLabel('Diameter (mm)').fill('8')
  const data = await save(page)
  expect(data.seed).toBe(1)
  expect(data.timeUs).toBe(75345)
  expect(data.modelVersion).toBeTruthy()
  await button(page, 'Reset').click()
  await button(page, 'Overview').click()
  await button(page, 'Laboratory').click()
  await load(page, data)
  await expect(page.getByLabel('Scene time')).toHaveText('75.345 ms')
  await expect(button(page, 'Play')).toBeVisible()
  await expect(page.getByLabel('Diameter (mm)')).toHaveValue('4.7')
  await expect(page.getByLabel('Playback speed')).toHaveValue('16')
  await expect(page.getByLabel('Step size')).toHaveValue('50')
  await expect(button(page, 'Laboratory')).toHaveAttribute('aria-pressed', 'true')
  expectSameView(before, await capture())
})

for (const stone of [true, false]) for (const view of ['Surface-level', 'Macro']) {
  test(`replay the saved ${stone ? 'limestone recoil' : 'puddle refill'} from ${view} at both rates`, async ({ page }) => {
    await page.clock.install({ time: new Date(0) })
    await page.goto('/')
    await page.getByText('Inspector', { exact: true }).click()
    if (stone) await button(page, '2 mm limestone reference').click()
    else {
      await button(page, 'Puddle').click()
      await button(page, '4.7 mm drip').click()
      await page.getByLabel('Model refill').check()
      await page.getByLabel('Basin depth').selectOption('1.5')
    }
    await page.getByLabel('Inspection view').selectOption(view)
    await button(page, 'Jump to contact').click()
    const slider = page.getByRole('slider')
    const contact = Number(await slider.inputValue())
    const elapsed = stone ? 10 : 30
    await slider.fill(String(contact + elapsed * 1000))
    const panel = page.getByLabel(stone ? 'Stone measurements' : 'Basin measurements')
    const measurements = await panel.innerText()
    const capture = async () => PNG.sync.read(await page.screenshot({
      clip: { x: 410, y: 190, width: 460, height: 340 },
    }))
    const frame = await capture()
    const data = await save(page)
    await button(page, 'Reset').click()
    await button(page, 'Overview').click()
    await load(page, data)
    await expect(page.locator('#message')).toContainText('Loaded and paused')
    await expect(page.getByLabel('Inspection view')).toHaveValue(view)
    expect(await panel.innerText()).toEqual(measurements)
    await page.clock.pauseAt(new Date(60_000))
    for (const speed of [1, 16]) {
      await page.getByLabel('Step size').selectOption('50')
      await slider.fill(String(contact - 50))
      await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
      await button(page, 'Step forward').click()
      await expect(page.getByLabel('Time from contact')).toHaveText('0.000 ms')
      await expect(page.getByLabel('Drop state')).toHaveText(stone ? 'Limestone contact' : 'Puddle contact')
      // Leave at least one 16 ms animation frame at normal speed.
      await slider.fill(String(contact - 6000))
      await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
      await page.getByLabel('Playback speed').selectOption(String(speed))
      await button(page, 'Play').click()
      await page.clock.fastForward(16)
      await page.clock.fastForward((elapsed + 6) * speed)
      await button(page, 'Pause').click()
      await page.clock.fastForward(16)
      expect(await slider.inputValue()).toBe(String(data.timeUs))
      expect(await panel.innerText()).toEqual(measurements)
      expectSameView(frame, await capture())
    }
  })
}
