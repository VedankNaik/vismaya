import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const reading = (page: Page, label: string) =>
  page.getByText(label, { exact: true }).locator('+ dd').innerText().then(parseFloat)

async function comparison(page: Page) {
  await page.goto('/')
  await button(page, 'Glass').click()
  await page.getByText('Inspector', { exact: true }).click()
  await button(page, '2.05 m/s comparison').click()
  await button(page, 'Jump to contact').click()
  return Number(await page.getByRole('slider').inputValue())
}

test('beads debit the film, travel above the slide and settle identically at reduced detail', async ({ page }) => {
  const contact = await comparison(page)
  const slider = page.getByRole('slider')
  const seek = (ms: number) => slider.fill(String(contact + ms * 1000))
  await button(page, 'Laboratory').click()
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 310, y: 300, width: 660, height: 90 },
  }))
  await seek(1)
  expect(await reading(page, 'Flying beads')).toBe(0)
  const input = await reading(page, 'Initial volume')
  let previous
  for (const detail of ['Full', 'Reduced']) {
    await page.getByLabel('Bead detail').selectOption(detail)
    const samples = []
    let airborneCount = 0
    for (const ms of [2, 2.5, 3, 5, 12, 25, 45]) {
      await seek(ms)
      const airborne = await reading(page, 'In flight')
      const landed = await reading(page, 'Landed beads')
      const retained = await reading(page, 'On glass')
      expect(Math.abs(retained + airborne - input) / input).toBeLessThan(0.01)
      const count = await reading(page, 'Flying beads')
      if (ms === 3) {
        expect(count).toBe(7)
        expect(await reading(page, 'Lowest bead')).toBeGreaterThan(await reading(page, 'Liquid height'))
      }
      samples.push([airborne, landed, retained, count])
      if (ms === 12) {
        airborneCount = count
        expect(airborne).toBeGreaterThan(0.1)
        expect(count).toBeGreaterThan(3)
        const flight = await capture()
        await page.getByLabel('Glass finish').selectOption('Smooth')
        const quiet = await capture()
        let changed = 0
        for (let i = 1; i < flight.data.length; i += 4) {
          if (Math.abs(Math.floor(i / 4) % flight.width - 330) < 90) continue
          if (Math.abs(flight.data[i] - quiet.data[i]) > 20) changed++
        }
        expect(changed).toBeGreaterThan(120)
        await page.getByLabel('Glass finish').selectOption('120 grit')
      }
      if (ms === 45) {
        expect(airborne).toBe(0)
        expect(landed).toBe(airborneCount)
      }
    }
    if (previous) expect(samples).toEqual(previous)
    previous = samples
  }
})

test('roughness orientation changes the spray and reset reproduces the original flight', async ({ page }) => {
  const contact = await comparison(page)
  await page.getByLabel('Inspection view').selectOption('Top-down')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 340, y: 90, width: 600, height: 500 },
  }))
  const slider = page.getByRole('slider')
  await slider.fill(String(contact + 12000))
  const first = await capture()
  function changed(frame: PNG) {
    let pixels = 0
    for (let i = 1; i < first.data.length; i += 4) {
      if (Math.abs(first.data[i] - frame.data[i]) > 15) pixels++
    }
    return pixels
  }
  await page.getByLabel('Grain direction').selectOption('45')
  expect(changed(await capture())).toBeGreaterThan(60)
  await button(page, 'Reset').click()
  await button(page, 'Glass').click()
  expect(changed(await capture())).toBeGreaterThan(60)
  await button(page, '2.05 m/s comparison').click()
  await slider.fill(String(contact + 12000))
  expect(changed(await capture())).toBeLessThan(10)
})

test('the eight-bead limit survives seeking, reapplication and reset', async ({ page }) => {
  await comparison(page)
  await page.getByLabel('Diameter (mm)').fill('3')
  const slider = page.getByRole('slider')
  for (let repeat = 0; repeat < 2; repeat++) {
    await button(page, 'Apply release').click()
    await button(page, 'Jump to contact').click()
    const contact = Number(await slider.inputValue())
    await slider.fill(String(contact + 12000))
    expect(await reading(page, 'Flying beads')).toBe(8)
    await expect(page.getByLabel('Glass slide')).toContainText('Experimental')
    await slider.press('End')
    expect(await reading(page, 'Landed beads')).toBe(8)
    expect(await reading(page, 'On glass')).toBeCloseTo(14.137, 1)
    await slider.fill(String(contact - 50))
    expect(await reading(page, 'Landed beads')).toBe(0)
    expect(await reading(page, 'On glass')).toBe(0)
  }
  await button(page, 'Reset').click()
  await button(page, 'Glass').click()
  expect(await reading(page, 'In flight')).toBe(0)
})

test('only the rough repellent sample ejects water at the matched impact', async ({ page }) => {
  const contact = await comparison(page)
  expect(await reading(page, 'Impact speed')).toBeCloseTo(2.05, 3)
  const slider = page.getByRole('slider')
  await slider.fill(String(contact + 5000))
  const outcome = page.getByLabel('Breakup measurements')
  await expect(outcome).toContainText('Ejection')
  expect(await reading(page, 'Flying beads')).toBeGreaterThan(0)
  await page.getByLabel('Glass finish').selectOption('Smooth')
  await expect(outcome).toContainText('Attached rim')
  expect(await reading(page, 'Flying beads')).toBe(0)
  await page.getByLabel('Glass finish').selectOption('120 grit')
  await page.getByLabel('Wetting').selectOption('Hydrophilic')
  await expect(outcome).toContainText('Deposition')
  expect(await reading(page, 'Flying beads')).toBe(0)
  await button(page, 'Reset').click()
  await button(page, 'Glass').click()
  await expect(page.getByLabel('Glass finish')).toHaveValue('Smooth')
  await expect(page.getByLabel('Wetting')).toHaveValue('OTS')
})

test('the rough glass ejection does not carry over to uncoated stone at the same impact speed', async ({ page }) => {
  const contact = await comparison(page)
  const supplied = 7.238 // µL for the 2.4 mm comparison drop
  const slider = page.getByRole('slider')
  for (const detail of ['Full', 'Reduced']) {
    await page.getByLabel('Bead detail').selectOption(detail)
    await slider.fill(String(contact + 12_000))
    expect(await reading(page, 'In flight')).toBeGreaterThan(0)
    await button(page, 'Stone').click()
    await slider.fill(String(contact + 12_000))
    expect(await reading(page, 'Impact speed')).toBeCloseTo(2.05, 3)
    await expect(page.getByLabel('Porous stone')).toContainText(/Experimental.*deposition assumed.*splash threshold unknown/i)
    expect(await reading(page, 'Ejected')).toBe(0)
    expect(Math.abs(await reading(page, 'On stone') - supplied) / supplied).toBeLessThan(0.01)
    await button(page, 'Glass').click()
  }
})
