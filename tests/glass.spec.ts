import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const reading = (page: Page, label: string) =>
  page.getByText(label, { exact: true }).locator('+ dd').innerText().then(parseFloat)

async function reference(page: Page) {
  await page.goto('/')
  await button(page, 'Glass').click()
  await page.getByText('Inspector', { exact: true }).click()
  await button(page, '2.4 mm reference').click()
}

test('the glass slide receives the incoming shape and water at first contact', async ({ page }) => {
  await reference(page)
  await button(page, 'Jump to contact').click()
  await page.getByLabel('Step size').selectOption('50')
  await button(page, 'Step backward').click()
  expect(await reading(page, 'Gap')).toBeGreaterThan(0)
  expect(await reading(page, 'Airborne volume')).toBeCloseTo(7.24, 2)
  expect(await reading(page, 'On glass')).toBe(0)
  await button(page, 'Step forward').click()
  await expect(page.getByLabel('Drop state')).toHaveText('Glass contact')
  expect(await reading(page, 'Gap')).toBe(0)
  expect(await reading(page, 'Impact speed')).toBeCloseTo(1.5, 3)
  expect(await reading(page, 'Airborne volume')).toBe(0)
  expect(await reading(page, 'On glass')).toBeCloseTo(7.24, 2)
  expect(await reading(page, 'Liquid width')).toBe(await reading(page, 'Width'))
  expect(await reading(page, 'Liquid height')).toBe(await reading(page, 'Height'))
  expect(await reading(page, 'Footprint')).toBe(0)
  await button(page, 'Step forward').click()
  expect(await reading(page, 'Footprint')).toBeGreaterThan(0)
  expect(await reading(page, 'Liquid height')).toBeLessThan(2.33)
  expect(await reading(page, 'On glass')).toBeCloseTo(7.24, 1)
})

test('the coated slide spreads and retracts on the scale of Gorin et al. Fig. 4b', async ({ page }) => {
  await reference(page)
  await button(page, 'Jump to contact').click()
  await button(page, 'Maximum spread').click()
  const peak = await reading(page, 'Liquid width')
  expect(Math.abs(peak - 6.75) / 6.75).toBeLessThan(0.1)
  expect(Math.abs(parseFloat(await page.getByLabel('Time from contact').innerText()) - 3.3)).toBeLessThan(0.5)
  const height = await reading(page, 'Liquid height')
  expect(height).toBeLessThan(0.6)
  expect(await reading(page, 'On glass')).toBeCloseTo(7.24, 1)
  await page.getByLabel('Step size').selectOption('1000')
  for (const direction of ['backward', 'forward']) {
    await button(page, 'Maximum spread').click()
    await button(page, 'Step ' + direction).click()
    expect(await reading(page, 'Liquid width')).toBeLessThan(peak)
  }
  await button(page, 'Jump to contact').click()
  await page.getByLabel('Step size').selectOption('10000')
  await button(page, 'Step forward').click()
  expect(Math.abs(await reading(page, 'Liquid width') - 3.8)).toBeLessThan(0.4)
  expect(await reading(page, 'Liquid height')).toBeGreaterThan(height)
  await page.getByRole('slider').press('End')
  expect(await reading(page, 'On glass')).toBeCloseTo(7.24, 1)
  expect(await reading(page, 'Liquid width')).toBeLessThan(3.4)
  expect(await reading(page, 'Liquid height')).toBeGreaterThan(1)
})

test('wetting changes the return at fixed roughness while speed changes the spread', async ({ page }) => {
  await reference(page)
  const slide = page.getByLabel('Glass slide')
  await expect(slide).toContainText('Smooth')
  await expect(slide).toContainText('Calibrated')
  await button(page, 'Maximum spread').click()
  const peak = await reading(page, 'Liquid width')
  await page.getByRole('slider').press('End')
  const coated = await reading(page, 'Liquid width')
  await expect(slide).toContainText('Experimental')
  await expect(slide).toContainText('Approximated height')
  await page.getByLabel('Wetting').selectOption('Hydrophilic')
  await expect(slide).toContainText('Experimental')
  expect(await reading(page, 'Liquid width')).toBeGreaterThan(2 * coated)
  expect(await reading(page, 'On glass')).toBeCloseTo(7.24, 1)
  await button(page, 'Maximum spread').click()
  expect(await reading(page, 'Liquid width')).toBe(peak)
  await button(page, '2.4 mm reference').click()
  await page.getByLabel('Release height (mm)').fill('40')
  await button(page, 'Apply release').click()
  await button(page, 'Maximum spread').click()
  await expect(slide).toContainText('Experimental')
  expect(await reading(page, 'Liquid width')).toBeLessThan(peak)
})

test('the side view keeps a single continuous silhouette above the slide', async ({ page }) => {
  await reference(page)
  await button(page, 'Laboratory').click()
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 430, y: 250, width: 420, height: 200 },
  }))
  const dry = await capture()
  // At 720p the reference side camera resolves ~49 px/mm. The contact
  // plane projects to row 159 in this crop, with a small perspective shift.
  function silhouette(frame: PNG) {
    const top = Array<number>(frame.width).fill(frame.height)
    let bottom = 0
    for (let y = 0; y < frame.height; y++) {
      for (let x = 0; x < frame.width; x++) {
        const i = (y * frame.width + x) * 4
        if ([0, 1, 2].some(c => Math.abs(frame.data[i + c] - dry.data[i + c]) > 16)) {
          bottom = y
          top[x] = Math.min(top[x], y)
        }
      }
    }
    expect(bottom).toBeGreaterThan(150)
    expect(bottom).toBeLessThan(170)
    return top
  }
  await button(page, 'Jump to contact').click()
  await page.getByLabel('Step size').selectOption('50')
  await button(page, 'Step backward').click()
  for (let i = 0; i < 3; i++) {
    const frame = await capture()
    const top = silhouette(frame)
    expect(top[210]).toBeGreaterThan(32)
    expect(top[210]).toBeLessThan(58)
    expect(top.filter(y => y < 120).length).toBeGreaterThan(100)
    expect(top.filter(y => y < 120).length).toBeLessThan(132)
    // The broad lab highlight follows the upper left of the same bead.
    expect(frame.data.some((v, index) => index % 4 === 1 && v > 225 &&
      Math.floor(index / 4) % frame.width < 210 && index < 4 * frame.width * 95)).toBeTruthy()
    // Refraction at the lower pole must not switch off at first contact.
    expect(frame.data[(144 * frame.width + 210) * 4 + 1]).toBeGreaterThan(155)
    await button(page, 'Step forward').click()
  }
  await button(page, 'Jump to contact').click()
  await page.getByLabel('Step size').selectOption('1000')
  await button(page, 'Step forward').click()
  const compressed = await capture()
  // At +1 ms the original bead must have cleared the region above the
  // sheet. Check the middle stays filled all the way down to the glass.
  const profile = silhouette(compressed)
  expect(Math.min(...profile)).toBeGreaterThan(125)
  expect(profile.filter(y => y < 150).length).toBeGreaterThan(190)
  for (let y = 140; y < 159; y++) {
    let filled = 0
    for (let x = 190; x < 230; x++) {
      const i = (y * compressed.width + x) * 4 + 1
      if (compressed.data[i] - dry.data[i] > 16) filled++
    }
    expect(filled).toBeGreaterThan(30)
  }
  await button(page, 'Maximum spread').click()
  const rim = silhouette(await capture())
  // At grazing incidence the near rim hides the thinner centre.
  for (const x of [60, 210, 360]) {
    expect(rim[x]).toBeGreaterThan(130)
    expect(rim[x]).toBeLessThan(146)
  }
  await page.getByRole('slider').press('End')
  const settled = silhouette(await capture())
  expect(settled[210]).toBeLessThan(100)
  expect(settled[60]).toBeGreaterThan(150)
})

test('the top view reproduces a centred rim and its recoil at both speeds', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await reference(page)
  await button(page, 'Laboratory').click()
  await page.getByLabel('Inspection view').selectOption('Top-down')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 460, y: 180, width: 360, height: 360 },
  }))
  // Compare with bare glass beside the impact on the same scan line.
  function diameters(frame: PNG) {
    const changed = (x: number, y: number) => {
      const i = (y * frame.width + x) * 4 + 1
      return Math.abs(frame.data[i] - frame.data[y * frame.width * 4 + 1]) > 20
    }
    const indices = Array.from({ length: frame.width }, (_, i) => i)
    return [indices.filter(x => changed(x, 180)), indices.filter(y => changed(180, y))].map(line => {
      expect(Math.abs(line[0] + line.at(-1)! - 359)).toBeLessThan(6)
      return line.at(-1)! - line[0] + 1
    })
  }
  // Keep the prescribed release in front of the camera during replay.
  const release = await capture()
  const green = (x: number) => release.data[(180 * release.width + x) * 4 + 1]
  expect(Math.abs(green(180) - green(0))).toBeGreaterThan(20)
  await button(page, 'Maximum spread').click()
  // 6.75 mm at ~39 pixels/mm. Allow several pixels for edge contrast.
  for (const pixels of diameters(await capture())) {
    expect(pixels).toBeGreaterThan(245)
    expect(pixels).toBeLessThan(278)
  }
  await page.clock.pauseAt(new Date(60_000))
  let first: number[] | undefined
  for (const rate of [1, 16]) {
    await page.getByRole('slider').press('End')
    await page.getByLabel('Playback speed').selectOption(String(rate))
    await button(page, 'Replay').click()
    await page.clock.fastForward(16)
    await page.clock.fastForward(167 * rate)
    await button(page, 'Pause').click()
    await page.clock.fastForward(30_000)
    await expect(page.getByLabel('Time from contact')).toHaveText('+10.082 ms')
    const widths = diameters(await capture())
    for (const pixels of widths) {
      expect(pixels).toBeGreaterThan(130)
      expect(pixels).toBeLessThan(220)
    }
    if (first) widths.forEach((pixels, axis) => expect(Math.abs(first![axis] - pixels)).toBeLessThan(3))
    first = widths
  }
})
