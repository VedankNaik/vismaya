import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

test('uncoated stone starts from the pole, flattens and recovers without losing water', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  const slider = page.getByRole('slider')
  const width = async () => parseFloat(await page.locator('#contact-width').innerText())
  const height = async () => parseFloat(await page.locator('#cap-height').innerText())
  await page.getByRole('button', { name: 'Jump to contact' }).click()
  expect(await width()).toBe(0)
  expect(await height()).toBe(8)
  const volume = await page.locator('#on-stone').innerText()
  await slider.fill('150001')
  expect(await height()).toBeLessThan(8)
  await slider.fill('150050')
  // The incoming sphere descends 0.074 mm in this step.
  expect(await width()).toBeCloseTo(2 * Math.sqrt(2 * 4 * 0.074), 1)
  expect(await height()).toBeLessThan(8)
  await slider.fill('151000')
  expect(await width()).toBeLessThan(8)
  expect(await height()).toBeLessThan(7)
  await page.getByRole('button', { name: 'Peak spread' }).click()
  const peak = await width()
  const flat = await height()
  expect(peak).toBeGreaterThan(8)
  expect(flat).toBeLessThan(3)
  await expect(page.locator('#on-stone')).toHaveText(volume)
  // Follow the whole return. A single sample missed the tall dome
  // that previously re-formed in the middle of the wet patch.
  const heights = []
  for (let ms = 16; ms <= 56; ms += 2) {
    await slider.fill(String(150000 + 1000 * ms))
    heights.push(await height())
    expect(await width()).toBeGreaterThan(0.85 * peak)
    await expect(page.locator('#on-stone')).toHaveText(volume)
  }
  const sheet = await width()
  const crest = Math.max(...heights)
  expect(sheet).toBeLessThan(peak)
  const crestIndex = heights.indexOf(crest)
  expect(crestIndex).toBeGreaterThan(0)
  expect(crest).toBeGreaterThan(1.2 * Math.min(...heights.slice(0, crestIndex)))
  expect(heights.at(-1)!).toBeLessThan(0.85 * crest)
  expect(crest).toBeLessThan(3)
  await expect(page.locator('#gap')).toHaveText('0.000 mm')
  await expect(page.locator('#on-stone')).toHaveText(volume)
  for (const t of [210000, 230000, 250000]) {
    await slider.fill(String(t))
    expect(Math.abs(await width() - sheet)).toBeLessThan(0.05 * peak)
    expect(await height()).toBeLessThan(0.65 * crest)
  }
  await expect(page.locator('#on-stone')).toHaveText(volume)
})

for (const surface of ['Stone', 'Puddle']) {
  test(`the first ${surface} response starts under the 4.7 mm drip and expands from there`, async ({ page }) => {
    await page.goto('/')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button(surface).click()
    const inspector = page.getByText('Inspector', { exact: true })
    await inspector.click()
    await button('4.7 mm drip').click()
    await page.getByLabel('Release speed (m/s)').fill('0.35')
    await button('Apply release').click()
    await inspector.click()
    await page.getByLabel('Inspection view').selectOption('Surface-level')
    await button('Jump to contact').click()
    await page.getByLabel('Step size').selectOption('50')
    await button('Step backward').click()
    // At 1280 × 720 the side-on drop is ~110 pixels wide. Keep the lens
    // and its shadow out of the comparison by looking beyond its rim.
    const capture = async () => PNG.sync.read(await page.screenshot({
      clip: { x: 384, y: 360, width: 512, height: 140 },
    }))
    const dry = await capture()
    function changedOutsideDrop(frame: PNG) {
      let changes = 0
      for (let i = 0; i < frame.width * frame.height; i++) {
        if (Math.abs(i % frame.width - 256) < 70) continue
        if (Math.abs(frame.data[i * 4 + 1] - dry.data[i * 4 + 1]) > 12) changes++
      }
      return changes
    }
    await button('Step forward').click()
    await expect(page.getByLabel('Scene time')).toHaveText('118.911 ms')
    const atContact = await capture()
    expect(changedOutsideDrop(atContact)).toBeLessThan(10)
    // One millisecond later the upper silhouette must have descended
    // appreciably while the outer surface remains undisturbed.
    const crown = async () => PNG.sync.read(await page.screenshot({
      clip: { x: 614, y: 324, width: 52, height: 20 },
    }))
    const incoming = await crown()
    await page.getByLabel('Step size').selectOption('1000')
    await button('Step forward').click()
    const compressed = await crown()
    let changes = 0
    for (let i = 1; i < incoming.data.length; i += 4) {
      if (Math.abs(incoming.data[i] - compressed.data[i]) > 25) changes++
    }
    expect(changes).toBeGreaterThan(400)
    const first = await capture()
    expect(changedOutsideDrop(first)).toBeLessThan(10)
    // At this scale the new stone film reaches row 75. The old dark
    // halo also reached the next rows, which should now stay dry.
    function changedRow(y: number) {
      let changes = 0
      for (let x = 210; x < 302; x++) {
        const green = (y * first.width + x) * 4 + 1
        if (Math.abs(first.data[green] - atContact.data[green]) > 12) changes++
      }
      return changes
    }
    const beyond = changedRow(76) + changedRow(77) + changedRow(78)
    if (surface === 'Stone') {
      expect(changedRow(75)).toBeGreaterThan(20)
      expect(beyond).toBeLessThan(10)
    } else expect(beyond).toBeGreaterThan(20)
    for (let step = 0; step < 3; step++) await button('Step forward').click()
    expect(changedOutsideDrop(await capture())).toBeGreaterThan(40)
    await button('Jump to contact').click()
    await page.getByLabel('Step size').selectOption('10000')
    await button('Step forward').click()
    expect(changedOutsideDrop(await capture())).toBeGreaterThan(40)
  })
}

test('the leading sheet stays low beneath the descending 8 mm body on uncoated stone', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  // Side elevation at 1280 × 720. Compare the centre with strips 5–7 mm
  // from the axis, beyond the original sphere but inside the advancing rim.
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 460, y: 300, width: 360, height: 130 },
  }))
  const dry = await capture()
  const slider = page.getByRole('slider')
  await slider.fill('156055') // 44% of the default 13.761 ms to peak spread
  const spread = await capture()
  function coverage(from: number, to: number) {
    let covered = 0
    for (let i = 0; i < dry.width * dry.height; i++) {
      const offset = Math.abs(i % dry.width - dry.width / 2)
      if (offset < from || offset >= to) continue
      if (Math.abs(spread.data[i * 4 + 1] - dry.data[i * 4 + 1]) > 12) covered++
    }
    return covered / (2 * (to - from))
  }
  const outer = coverage(120, 170)
  expect(outer).toBeGreaterThan(5)
  expect(coverage(0, 50)).toBeGreaterThan(2 * outer)
})

test('the body keeps descending as the small stone footprint widens', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByLabel('Diameter (mm)').fill('2')
  await page.getByRole('button', { name: 'Apply release' }).click()
  // Sample either side of the equator reaching the stone, up to 44%.
  let lastHeight = 2
  let lastWidth = 0
  for (const offset of [543, 597, 651, 760, 1194]) {
    await page.getByRole('slider').fill(String(150000 + offset))
    const height = parseFloat(await page.locator('#cap-height').innerText())
    const width = parseFloat(await page.locator('#contact-width').innerText())
    expect(height).toBeLessThan(lastHeight)
    expect(width).toBeGreaterThan(lastWidth)
    await expect(page.locator('#on-stone')).toHaveText('4.189 µL')
    lastHeight = height
    lastWidth = width
  }
})
