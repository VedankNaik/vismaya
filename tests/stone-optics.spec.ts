import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

test('daylight is still visible through the descending body as the first sheet spreads', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Inspection view').selectOption('Macro')
  await page.getByRole('button', { name: 'Jump to contact' }).click()
  // The central 4 mm of the 8 mm drop excludes the sun glint and dry stone.
  // Count bright blue sky through the lower face as the pole comes down.
  async function skyArea() {
    const { data } = PNG.sync.read(await page.screenshot({
      clip: { x: 568, y: 380, width: 144, height: 96 },
    }))
    let area = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 2] > 130 && data[i + 2] > data[i] + 20) area++
    }
    return area
  }
  const contact = await skyArea()
  expect(contact).toBeGreaterThan(300)
  await page.getByRole('slider').fill('153000')
  expect(await skyArea()).toBeGreaterThan(0.15 * contact)
})

test('mineral grain stays legible through the shallow sheet on uncoated stone', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Inspection view').selectOption('Macro')
  // Compare local contrasts with the dry patch in the same framing.
  // A separation of 10 px samples adjacent flecks at 1280 × 720.
  async function grainContrast() {
    const { width, height, data } = PNG.sync.read(await page.screenshot({
      clip: { x: 568, y: 390, width: 144, height: 80 },
    }))
    let total = 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width - 10; x++) {
        const green = 4 * (y * width + x) + 1
        total += Math.abs(data[green] - data[green + 40])
      }
    }
    return total / ((width - 10) * height)
  }
  const dry = await grainContrast()
  expect(dry).toBeGreaterThan(5)
  await page.getByRole('slider').fill('159000')
  expect(await grainContrast()).toBeGreaterThan(0.5 * dry)
  await page.getByRole('slider').fill('250000')
  expect(await grainContrast()).toBeGreaterThan(0.5 * dry)
})
