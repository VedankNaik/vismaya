import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const reading = (page: Page, label: string) =>
  page.getByText(label, { exact: true }).locator('+ dd').innerText().then(parseFloat)

function captureRegion(page: Page, clip: { x: number, y: number, width: number, height: number }) {
  return async () => PNG.sync.read(await page.screenshot({ clip }))
}

async function reference(page: Page) {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await button(page, '2 mm limestone reference').click()
}

test('Savonnières receives the full drop at first contact and pins the spreading edge', async ({ page }) => {
  await reference(page)
  await button(page, 'Jump to contact').click()
  await page.getByLabel('Step size').selectOption('50')
  await button(page, 'Step backward').click()
  expect(await reading(page, 'Airborne volume')).toBeCloseTo(4.19, 2)
  expect(await reading(page, 'On stone')).toBe(0)
  expect(await reading(page, 'Absorbed')).toBe(0)
  await button(page, 'Step forward').click()
  expect(await reading(page, 'Impact speed')).toBeCloseTo(1, 3)
  expect(await reading(page, 'Contact diameter')).toBe(0)
  expect(await reading(page, 'Airborne volume')).toBe(0)
  expect(await reading(page, 'On stone')).toBeCloseTo(4.19, 2)
  await button(page, 'Step forward').click()
  const onset = await reading(page, 'Contact diameter')
  expect(onset).toBeGreaterThan(0)
  await expect(page.getByLabel('Porous stone')).toContainText('Approximated early spread, height')
  await button(page, 'Peak spread').click()
  await expect(page.getByLabel('Porous stone')).toContainText('Calibrated peak and pinning')
  expect(parseFloat(await page.getByLabel('Time from contact').innerText())).toBeCloseTo(3, 0)
  const peak = await reading(page, 'Contact diameter')
  expect(Math.abs(peak - 3.8) / 3.8).toBeLessThan(0.1)
  expect(peak).toBeGreaterThan(onset)
  await button(page, 'Jump to contact').click()
  await page.getByLabel('Step size').selectOption('10000')
  await button(page, 'Step forward').click()
  expect(await reading(page, 'Contact diameter')).toBe(peak)
})

test('the cap feeds the limestone for seconds with no lost or ejected water', async ({ page }) => {
  await reference(page)
  await button(page, 'Jump to contact').click()
  const input = await reading(page, 'Initial volume')
  const slider = page.getByRole('slider')
  const contact = Number(await slider.inputValue())
  // Lee, Fig. 10.7a, 1 m/s. Early uptake is small and depletion occurs near 8 s.
  expect(Number(await slider.getAttribute('max')) - contact).toBeGreaterThan(7_000_000)
  for (const [ms, fraction] of [[100, 0.01], [1000, 0.14], [3000, 0.4], [8000, 1]]) {
    await slider.fill(String(contact + ms * 1000))
    const absorbed = await reading(page, 'Absorbed')
    const retained = await reading(page, 'On stone')
    expect(Math.abs(absorbed / input - fraction)).toBeLessThan(0.06)
    expect(await reading(page, 'Ejected')).toBe(0)
    expect(Math.abs(retained + absorbed - input) / input).toBeLessThan(0.01)
    if (ms < 8000) {
      expect(await reading(page, 'Contact diameter')).toBeCloseTo(3.8, 1)
      expect(await reading(page, 'Cap height')).toBeGreaterThan(0)
    }
  }
  expect(await reading(page, 'On stone')).toBe(0)
  expect(await reading(page, 'Contact diameter')).toBe(0)
  await expect(page.getByLabel('Stone measurements')).toContainText('Depleted')
})

test('side view shows the rim draining inward into an attached cap', async ({ page }) => {
  await reference(page)
  await button(page, 'Laboratory').click()
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const capture = captureRegion(page, { x: 520, y: 330, width: 240, height: 76 })
  const dry = await capture()
  // The stone plane is at row 71. Measure the upper silhouette and
  // check that water still reaches the plane at the centre.
  async function silhouette() {
    const shot = await capture()
    const rows = (x: number) => Array.from({ length: 72 }, (_, y) => y).filter(y => {
      const i = (y * shot.width + x) * 4
      return [0, 1, 2].some(c => Math.abs(shot.data[i + c] - dry.data[i + c]) > 12)
    })
    const centre = rows(120)
    expect(centre.at(-1)).toBeGreaterThan(67)
    return { centre: centre[0], edge: rows(196)[0] }
  }
  await button(page, 'Jump to contact').click()
  const slider = page.getByRole('slider')
  const contact = Number(await slider.inputValue())
  const arrival = await silhouette()
  await button(page, 'Peak spread').click()
  const rim = await silhouette()
  expect(arrival.centre).toBeLessThan(rim.centre - 25)
  await slider.fill(String(contact + 10_000))
  const cap = await silhouette()
  expect(cap.centre).toBeLessThan(rim.centre - 5)
  expect(cap.edge).toBeGreaterThan(rim.edge + 3)
  await slider.fill(String(contact + 100_000))
  const settled = await silhouette()
  await slider.fill(String(contact + 3_000_000))
  expect((await silhouette()).centre).toBeGreaterThan(settled.centre + 5)
})

test('overhead view retains the irregular edge and visible grain as the water sinks in', async ({ page }) => {
  await reference(page)
  await page.getByLabel('Inspection view').selectOption('Top-down')
  const capture = captureRegion(page, { x: 520, y: 240, width: 240, height: 240 })
  const dry = await capture()
  await button(page, 'Jump to contact').click()
  const slider = page.getByRole('slider')
  const contact = Number(await slider.inputValue())
  const arrival = await capture()
  await button(page, 'Peak spread').click()
  const peak = await capture()
  await slider.fill(String(contact + 10_000))
  const recoil = await capture()
  // 3.8 mm spans about 147 pixels. Measure the darkened edge outside
  // the incoming bead at multiple angles, ignoring isolated highlights.
  const outline = (frame: PNG) => Array.from({ length: 48 }, (_, index) => {
    const angle = Math.PI * index / 24
    for (let r = 95; r >= 54; r--) {
      const x = Math.floor(120 + r * Math.cos(angle))
      const y = Math.floor(120 + r * Math.sin(angle))
      const i = (y * peak.width + x) * 4
      if (dry.data[i] - frame.data[i] > 30) return r
    }
    return 0
  }).sort((a, b) => a - b)
  expect(outline(arrival)[24]).toBe(0)
  const radii = outline(peak)
  expect(Math.abs(outline(recoil)[24] - radii[24])).toBeLessThan(5)
  expect(radii[5]).toBeGreaterThan(60)
  expect(radii[42]).toBeLessThan(86)
  expect(radii[42] - radii[5]).toBeGreaterThan(3)
  await page.getByRole('slider').press('End')
  const stain = await capture()
  const tones = []
  for (let y = 80; y < 160; y++) {
    for (let x = 80; x < 160; x++) tones.push(stain.data[(y * stain.width + x) * 4])
  }
  tones.sort((a, b) => a - b)
  expect(tones[3200]).toBeLessThan(110)
  expect(tones[5700] - tones[700]).toBeGreaterThan(15)
})

test('paused recoil replays at both speeds, leaves the puddle calm and resets dry', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await reference(page)
  const capture = captureRegion(page, { x: 420, y: 470, width: 500, height: 84 })
  const dry = await capture()
  function changes(frame: PNG, left: number, right: number) {
    let count = 0
    for (let y = 0; y < frame.height; y++) {
      for (let x = left; x < right; x++) {
        const i = (y * frame.width + x) * 4 + 1
        if (Math.abs(frame.data[i] - dry.data[i]) > 15) count++
      }
    }
    return count
  }
  await page.clock.pauseAt(new Date(60_000))
  let first
  for (const divisor of [1, 16]) {
    await page.getByRole('slider').press('End')
    await page.getByLabel('Playback speed').selectOption(String(divisor))
    await button(page, 'Replay').click()
    await page.clock.fastForward(16)
    await page.clock.fastForward(114 * divisor)
    await button(page, 'Pause').click()
    await page.clock.fastForward(30_000)
    await expect(page.getByLabel('Time from contact')).toHaveText('+10.226 ms')
    const measurements = await page.getByLabel('Stone measurements').innerText()
    expect(measurements).toContain('Recoil')
    if (first) expect(measurements).toBe(first)
    first = measurements
    const recoil = await capture()
    expect(changes(recoil, 0, 90)).toBeGreaterThan(20)
    expect(changes(recoil, 295, 500)).toBeLessThan(5)
  }
  await page.getByRole('slider').press('End')
  const wet = await capture()
  expect(changes(wet, 0, 90)).toBeGreaterThan(20)
  expect(changes(wet, 295, 500)).toBeLessThan(5)
  await button(page, 'Reset').click()
  await page.clock.fastForward(16)
  expect(changes(await capture(), 0, 500)).toBeLessThan(5)
})

test('a tile drip keeps its residue separate from uptake on the experimental sample', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByLabel('Water source').selectOption('Terracotta')
  await button(page, 'Start feed').click()
  await page.getByLabel('Stone sample').selectOption('Limestone')
  await expect(page.getByLabel('Porous stone')).toContainText('Experimental')
  await button(page, 'Peak spread').click()
  const supplied = await reading(page, 'Supplied')
  const residue = await reading(page, 'On source')
  expect(residue).toBeGreaterThan(0)
  expect(await reading(page, 'On stone')).toBeCloseTo(supplied - residue, 1)
  await page.getByRole('slider').press('End')
  expect(await reading(page, 'On stone')).toBe(0)
  expect(await reading(page, 'Absorbed')).toBeCloseTo(supplied - residue, 1)
  expect(await reading(page, 'On source')).toBe(residue)
})

test('the smallest drop stays within the 1% budget down to the final trace', async ({ page }) => {
  await reference(page)
  await page.getByLabel('Diameter (mm)').fill('1')
  await button(page, 'Apply release').click()
  await button(page, 'Jump to contact').click()
  const slider = page.getByRole('slider')
  const contact = Number(await slider.inputValue())
  const end = Number(await slider.getAttribute('max'))
  await slider.fill(String(Math.round(contact + 0.51 * (end - contact))))
  const total = await reading(page, 'On stone') + await reading(page, 'Absorbed')
  expect(Math.abs(total - 0.523599) / 0.523599).toBeLessThan(0.01)
  await slider.press('End')
  await page.getByLabel('Step size').selectOption('50')
  await button(page, 'Step backward').click()
  await expect(page.getByLabel('Stone measurements')).toContainText('On stone<0.001 µL')
  await button(page, 'Step forward').click()
  expect(await reading(page, 'On stone')).toBe(0)
})
