import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

test('receding water stays on uncoated stone across seeks', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  const slider = page.getByRole('slider')
  const reading = async (label: string) =>
    parseFloat(await page.getByText(label, { exact: true }).locator('+ dd').innerText())
  await page.getByRole('button', { name: 'Peak spread' }).click()
  expect(await reading('Wet trace')).toBe(0)
  const peak = await slider.inputValue()
  let previous = 0
  for (const time of ['188000', '250000']) {
    await slider.fill(time)
    const trace = await reading('Wet trace')
    expect(trace).toBeGreaterThan(previous)
    previous = trace
    // The 8 mm sphere supplies 268.083 microlitres, rounded as in Inspector.
    expect(await reading('Mobile film') + trace).toBeCloseTo(268.083, 2)
    expect(await reading('On stone')).toBeCloseTo(268.083, 2)
    expect(await reading('Absorbed')).toBe(0)
    expect(await reading('Ejected')).toBe(0)
  }
  await slider.fill(peak)
  expect(await reading('Wet trace')).toBe(0)
  await slider.fill('250000')
  expect(await reading('Wet trace')).toBe(previous)
})

test('recoil leaves a damp strip beyond the mobile film until Reset', async ({ page }) => {
  await page.goto('/')
  const view = page.getByLabel('Inspection view')
  await view.selectOption('Top-down')
  // At 720p, the negative X rim moves from 10.83 to 9.53 mm.
  // Sample the exposed strip near 10.2 mm, then undisturbed stone at 12 mm.
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 400, y: 348, width: 46, height: 24 },
  }))
  const dry = await capture()
  const slider = page.getByRole('slider')
  await slider.fill('250000')
  function damp(shot: PNG, start: number) {
    let count = 0
    for (let y = 0; y < shot.height; y++) {
      for (let x = start; x < start + 8; x++) {
        const i = 4 * (y * shot.width + x) + 1
        if (dry.data[i] - shot.data[i] > 20) count++
      }
    }
    return count
  }
  const wet = await capture()
  expect(damp(wet, 38)).toBeGreaterThan(120)
  expect(damp(wet, 0)).toBeLessThan(10)
  await page.getByRole('button', { name: 'Reset' }).click()
  await view.selectOption('Top-down')
  expect(damp(await capture(), 38)).toBeLessThan(10)
})

test('the settled film slopes down to thin shoulders on both sides', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 445, y: 360, width: 390, height: 74 },
  }))
  const dry = await capture()
  await page.getByRole('slider').fill('250000')
  const settled = await capture()
  function height(start: number) {
    let sum = 0
    for (let x = start; x < start + 20; x++) {
      for (let y = 0; y < dry.height; y++) {
        const i = (y * dry.width + x) * 4 + 1
        if (Math.abs(settled.data[i] - dry.data[i]) > 20) {
          sum += dry.height - y
          break
        }
      }
    }
    return sum / 20
  }
  // About 7.5 mm off centre. A raised flat disc kept over 70% of its height here.
  const centre = height(185)
  expect(centre).toBeGreaterThan(25)
  expect(Math.max(height(0), height(370))).toBeLessThan(2 / 3 * centre)
})
