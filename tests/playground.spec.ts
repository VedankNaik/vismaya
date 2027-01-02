import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

// Keep surface choices distinct from the similarly named camera presets.
function buttons(page: Page) {
  return (name: string) => page.getByRole('button', { name, exact: true })
}

function captureRegion(page: Page, clip: { x: number, y: number, width: number, height: number }) {
  return async () => PNG.sync.read(await page.screenshot({ clip }))
}

// Just below the bead in Overview. A shadow alone cannot brighten the sky.
const stoneStrip = { x: 400, y: 499, width: 128, height: 6 }
const puddleStrip = { x: 715, y: 509, width: 200, height: 48 }
const darkens = (delta: number) => delta < -35
const brightens = (delta: number) => delta > 12

function countChangedPixels(before: PNG, after: PNG, {
  left = 0, right = before.width, matches = (delta: number) => Math.abs(delta) > 20,
} = {}) {
  let count = 0
  for (let y = 0; y < before.height; y++) {
    for (let x = left; x < right; x++) {
      // Compare the green channel within the same browser run.
      const i = (y * before.width + x) * 4 + 1
      if (matches(after.data[i] - before.data[i])) count++
    }
  }
  return count
}

// In a fixed view with only the drop moving, include differences in hue.
// Transparent water can carry the same luminance as its background.
function silhouette(before: PNG, after: PNG) {
  let left = before.width
  let right = 0
  let pixels = 0
  for (let i = 0; i < before.data.length; i += 4) {
    if ([0, 1, 2].every(k => Math.abs(before.data[i + k] - after.data[i + k]) < 15)) continue
    const x = (i / 4) % before.width
    left = Math.min(left, x)
    right = Math.max(right, x)
    pixels++
  }
  return { pixels, center: (left + right) / 2 }
}

test('opens the comparison view and reports the active renderer', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /stone and puddle/i })).toBeVisible()
  const graphics = page.getByLabel('Graphics')
  await expect(graphics).toContainText(/WebGPU|WebGL 2/)
  await expect(graphics).toContainText('1280 × 720')
  await expect(graphics).toContainText(/\d+\.\d ms/)
})

test('each close-up magnifies the suspended drop and returns to the same instant', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  const time = page.getByLabel('Scene time', { exact: true })
  const capture = captureRegion(page, { x: 360, y: 100, width: 560, height: 460 })
  for (const surface of ['Stone', 'Puddle']) {
    await button(surface).click()
    const initial = await capture()
    const slider = page.getByRole('slider')
    for (let i = 0; i < 13; i++) await slider.press('ArrowRight')
    const overview = await capture()
    const bead = silhouette(initial, overview).pixels
    expect(bead).toBeGreaterThan(200)
    const close = button(surface + ' close-up')
    await expect(close).toBeVisible()
    await close.click()
    const suspended = await capture()
    await button(surface === 'Stone' ? 'Puddle close-up' : 'Stone close-up').click()
    expect(countChangedPixels(suspended, await capture())).toBeGreaterThan(10000)
    await button('Overview').click()
    expect(countChangedPixels(overview, await capture())).toBeLessThan(10)
    await close.click()
    expect(countChangedPixels(suspended, await capture())).toBeLessThan(10)
    await expect(time).toHaveText('130.000 ms')
    await expect(button(surface)).toHaveAttribute('aria-pressed', 'true')
    await slider.press('Home')
    const released = await capture()
    const closeUp = silhouette(released, suspended)
    expect(closeUp.pixels).toBeGreaterThan(2 * bead)
    expect(Math.abs(closeUp.center - suspended.width / 2)).toBeLessThan(5)
    await button('Overview').click()
  }
})

async function dragView(page: Page, dx: number, dy: number) {
  await page.mouse.move(640, 360)
  await page.mouse.down()
  await page.mouse.move(640 + dx, 360 + dy)
  await page.mouse.up()
}

async function inspectDripContact(page: Page) {
  const button = buttons(page)
  await page.getByText('Inspector', { exact: true }).click()
  await button('4.7 mm drip').click()
  await button('Jump to contact').click()
}

test('the prescribed drip alternates long and flat while retaining its supplied water', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  const flight = page.getByLabel('Flight measurements')
  await expect(flight).toContainText('Flight modelExperimental')
  for (const surface of ['Stone', 'Puddle']) {
    await buttons(page)(surface).click()
    await buttons(page)('4.7 mm drip').click()
    await expect(flight).toContainText('Flight modelApproximated')
    await expect(flight).toContainText('Mode period29.63 ms')
    await expect(flight).toContainText('Width4.587 mm')
    await expect(flight).toContainText('Height4.935 mm')
    await expect(flight).toContainText('Airborne volume54.36 µL')
    const slider = page.getByRole('slider')
    await page.getByLabel('Step size').selectOption('10000')
    await slider.press('ArrowRight')
    await page.getByLabel('Step size').selectOption('1000')
    for (let i = 0; i < 5; i++) await slider.press('ArrowRight')
    await expect(flight).toContainText('Width4.820 mm')
    await expect(flight).toContainText('Height4.468 mm')
    await expect(flight).toContainText('Airborne volume54.36 µL')
    await page.getByLabel('Step size').selectOption('10000')
    await slider.press('Home')
    for (let i = 0; i < 3; i++) await slider.press('ArrowRight')
    await expect(flight).toContainText('Height4.928 mm')
    await expect(flight).toContainText('Airborne volume54.36 µL')
  }
})

test('the faucet comparison follows the applied release, apart from the flight model', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await page.getByText('Inspector', { exact: true }).click()
  const flight = page.getByLabel('Flight measurements')
  const status = (comparable: boolean) =>
    page.getByText(comparable ? 'Comparable inputs' : 'Outside comparison', { exact: true })
  // From rest there is no incoming speed to compare, so the label itself says so.
  const unavailable = page.getByText('Faucet comparison unavailable', { exact: true })
  const apply = async (values: Record<string, string>, dragOn = true) => {
    for (const [label, value] of Object.entries(values)) await page.getByLabel(label).fill(value)
    await page.getByLabel('Still-air drag').setChecked(dragOn)
    await button('Apply release').click()
  }
  await expect(page.getByText('Faucet comparison', { exact: true })).toHaveCount(0)
  await expect(unavailable).toBeVisible()
  await button('4.7 mm drip').click()
  // The 4.7 mm preset starts at rest with 5% stretch, so it is outside the faucet release.
  await expect(status(false)).toBeVisible()
  await expect(flight).toContainText('Flight modelApproximated')
  await apply({ 'Release speed (m/s)': '0.35' })
  await expect(status(true)).toBeVisible()
  await expect(page.getByText('Faucet comparison', { exact: true })).toBeVisible()
  await expect(status(false)).toHaveCount(0)
  await expect(flight).toContainText('Flight modelApproximated')
  await expect(flight).toContainText('Period vs reference29.63 vs ≈30 ms')
  for (const edge of ['0.30', '0.40']) {
    await apply({ 'Release speed (m/s)': edge })
    await expect(status(true)).toBeVisible()
  }
  for (const edge of ['4.3', '5.1']) {
    await apply({ 'Diameter (mm)': edge })
    await expect(status(true)).toBeVisible()
    await expect(flight).toContainText('Flight modelApproximated')
  }
  const outside: Record<string, string>[] = [
    { 'Diameter (mm)': '4.2' }, { 'Diameter (mm)': '5.2' },
    { 'Diameter (mm)': '4.7', 'Release speed (m/s)': '0.29' }, { 'Release speed (m/s)': '0.4' , 'Elongation (%)': '4.9' },
  ]
  for (const values of outside) {
    await apply({ 'Diameter (mm)': '4.7', 'Release speed (m/s)': '0.35', 'Elongation (%)': '5', ...values })
    await expect(status(false)).toBeVisible()
    await expect(flight).toContainText('Period vs referenceUnavailable')
  }
  // Drag off leaves the comparison but the diameter is still measured.
  await apply({ 'Diameter (mm)': '4.7', 'Release speed (m/s)': '0.35', 'Elongation (%)': '5' }, false)
  await expect(status(false)).toBeVisible()
  await expect(flight).toContainText('Flight modelExperimental')
  // Rest with 5% stretch is outside. Rest with no stretch has nothing to compare.
  await apply({ 'Release speed (m/s)': '0', 'Elongation (%)': '5' })
  await expect(status(false)).toBeVisible()
  // Rest with no elongation has nothing to compare.
  await apply({ 'Release speed (m/s)': '0', 'Elongation (%)': '0' })
  await expect(unavailable).toBeVisible()
  await expect(flight).toContainText('Period vs referenceUnavailable')
  // Presets and reset follow the same rule.
  await apply({ 'Release speed (m/s)': '0.35', 'Elongation (%)': '5' })
  await expect(status(true)).toBeVisible()
  await button('8 mm original').click()
  await expect(unavailable).toBeVisible()
  await apply({ 'Diameter (mm)': '4.7', 'Release speed (m/s)': '0.35', 'Elongation (%)': '5' })
  await button('4.7 mm drip').click()
  await expect(status(false)).toBeVisible()
  await apply({ 'Release speed (m/s)': '0.35' })
  await expect(status(true)).toBeVisible()
  await button('Reset').click()
  await expect(unavailable).toBeVisible()
})

test('the moving lower pole sets the same first response on both targets', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await page.getByText('Inspector', { exact: true }).click()
  await button('4.7 mm drip').click()
  const inspector = page.getByLabel('Drop measurements')
  const flight = page.getByLabel('Flight measurements')
  const time = page.getByLabel('Scene time')
  await page.getByLabel('Release speed (m/s)').fill('0.35')
  await button('Apply release').click()
  // Independent 1 µs RK4 integration for the midrange faucet speed.
  for (const surface of ['Stone', 'Puddle']) {
    await button(surface).click()
    await expect(inspector).toContainText('Speed0.3500 m/s')
    await button('Jump to contact').click()
    await expect(time).toHaveText('118.911 ms')
    await expect(inspector).toContainText('Impact speed1.5019 m/s')
    await expect(inspector).toContainText('Gap0.000 mm')
    await expect(flight).toContainText('Height4.910 mm')
    const stone = surface === 'Stone'
    await expect(flight).toContainText(stone ? 'Airborne volume0.00 µL' : 'Airborne volume54.36 µL')
    const capture = captureRegion(page, stone ? stoneStrip : puddleStrip)
    // At the instant of contact the footprint still has zero area. The
    // first measurable spread in Overview follows the geometric event.
    const contact = await capture()
    await page.getByLabel('Step size').selectOption('1000')
    for (let i = 0; i < 4; i++) await button('Step forward').click()
    const spread = await capture()
    expect(countChangedPixels(contact, spread, { matches: stone ? darkens : brightens })).toBeGreaterThan(40)
    await button('Jump to contact').click()
    expect(countChangedPixels(contact, await capture())).toBeLessThan(5)
    await page.getByLabel('Step size').selectOption('50')
    await button('Step backward').click()
    expect(countChangedPixels(await capture(), contact, { matches: stone ? darkens : brightens })).toBeLessThan(5)
    await expect(inspector).toContainText('Gap0.074 mm')
    await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
  }
  await page.getByLabel('Release speed (m/s)').fill('0')
  await page.getByLabel('Elongation (%)').fill('0')
  await button('Apply release').click()
  await button('Jump to contact').click()
  await expect(time).toHaveText('150.396 ms')
  await expect(flight).toContainText('Height4.700 mm')
})

test('replaying the oscillating drip at both speeds restores its flight and impact', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  await page.getByText('Inspector', { exact: true }).click()
  await button('4.7 mm drip').click()
  await page.getByLabel('Release speed (m/s)').fill('0.35')
  await button('Apply release').click()
  await page.getByLabel('Inspection view').selectOption('Tracking')
  const capture = captureRegion(page, { x: 520, y: 240, width: 240, height: 240 })
  const time = page.getByLabel('Scene time')
  const flight = page.getByLabel('Flight measurements')
  const inspector = page.getByLabel('Drop measurements')
  await page.clock.pauseAt(new Date(60_000))
  let firstImpact: PNG | undefined
  for (const rate of [1, 16]) {
    await page.getByRole('slider').press('End')
    await page.getByLabel('Playback speed').selectOption(String(rate))
    await button('Replay').click()
    await page.clock.fastForward(16)
    await page.clock.fastForward(20 * rate)
    await expect(time).toHaveText('20.000 ms')
    await expect(flight).toContainText('Mode period29.63 ms')
    await expect(flight).toContainText('Height4.594 mm')
    await expect(flight).toContainText('Airborne volume54.36 µL')
    await expect(inspector).toContainText('Speed0.5455 m/s')
    await page.clock.fastForward(99 * rate)
    await expect(time).toHaveText('119.000 ms')
    await expect(page.getByLabel('Time from contact')).toHaveText('+0.089 ms')
    await expect(inspector).toContainText('Impact speed1.5019 m/s')
    const impact = await capture()
    if (firstImpact) expect(countChangedPixels(firstImpact, impact)).toBeLessThan(10)
    firstImpact = impact
  }
})

// Side view in Lab: sky above the horizon is a plain backdrop, so the bead's top
// and side edges differ from the same row beyond it. The lower edge is the
// brightest step down in the rim. Values are in rendered pixels.
function beadSize(image: PNG) {
  const at = (x: number, y: number) => image.data[(y * image.width + x) * 4 + 1]
  let top = 0
  for (let y = 200; y < 500; y++) if (Math.abs(at(640, y) - at(420, y)) > 20) { top = y; break }
  let bottom = 0
  let steepest = 0
  for (let y = 420; y < 470; y++) {
    if (at(640, y) - at(640, y + 1) > steepest) { steepest = at(640, y) - at(640, y + 1); bottom = y }
  }
  let left = 0
  for (let x = 400; x < 640; x++) if (Math.abs(at(x, 360) - at(400, 360)) > 20) { left = x; break }
  let right = 0
  for (let x = 880; x > 640; x--) if (Math.abs(at(x, 360) - at(880, 360)) > 20) { right = x; break }
  return { top, height: bottom - top, width: right - left }
}

test('the 0.35 m/s drip over both targets shows the same flatten and recovery at both speeds', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  await page.getByText('Inspector', { exact: true }).click()
  await button('4.7 mm drip').click()
  await page.getByLabel('Release speed (m/s)').fill('0.35')
  await button('Apply release').click()
  await page.getByLabel('Inspection view').selectOption('Tracking')
  await page.getByText('Inspector', { exact: true }).click()
  await button('Laboratory').click()
  // Drag straight up about 95 pixels to look across the path.
  await dragView(page, 0, -95)
  const time = page.getByLabel('Scene time')
  const capture = captureRegion(page, { x: 0, y: 0, width: 1280, height: 720 })
  await page.clock.pauseAt(new Date(60_000))
  type Size = ReturnType<typeof beadSize>
  const runs: Record<string, Record<number, Size>> = {}
  for (const surface of ['Stone', 'Puddle']) {
    await button(surface).click()
    for (const rate of [1, 16]) {
      await page.getByRole('slider').press('Home')
      await page.getByLabel('Playback speed').selectOption(String(rate))
      await button('Play').click()
      // The browser draws every 16 ms of its clock. At 1× that grid is 0, 16 and 32 ms of
      // scene time, the nearest frames to 15 and 30 ms. At 1/16× the grid reaches them exactly.
      await page.clock.fastForward(16)
      const sizes: Record<number, Size> = {}
      let previous = 0
      for (const ms of rate === 1 ? [0, 16, 32] : [0, 10, 15, 20, 30]) {
        await page.clock.fastForward((ms - previous) * rate)
        previous = ms
        await expect(time).toHaveText(`${ms}.000 ms`)
        sizes[ms] = beadSize(await capture())
        // The same paused instant renders the same silhouette again.
        await page.getByRole('slider').focus()
        expect(beadSize(await capture())).toEqual(sizes[ms])
      }
      await button('Pause').click()
      runs[`${surface} ${rate}×`] = sizes
    }
  }
  const reference = runs['Stone 16×']
  for (const [name, sizes] of Object.entries(runs)) {
    const slow = name.endsWith('16×')
    const start = sizes[0]
    const middle = sizes[slow ? 15 : 16]
    const end = sizes[slow ? 30 : 32]
    // Relative to the release, in rendered pixels at 1280 × 720.
    expect(start.height, name).toBeGreaterThan(120)
    expect(Math.abs(end.height / start.height - 1), name).toBeLessThan(0.02)
    expect(Math.abs(end.width / start.width - 1), name).toBeLessThan(0.02)
    expect(middle.height / start.height, name).toBeLessThan(0.96)
    expect(middle.height / start.height, name).toBeGreaterThan(0.85)
    expect(middle.width / start.width, name).toBeGreaterThan(1.03)
    if (slow) {
      for (const ms of [10, 20]) {
        expect(middle.height, name).toBeLessThan(sizes[ms].height)
        expect(middle.width, name).toBeGreaterThan(sizes[ms].width)
        expect(sizes[ms].height, name).toBeLessThan(start.height)
      }
    }
    // Both speeds and both targets share the same upper and side edges.
    expect(Math.abs(start.top - reference[0].top), name).toBeLessThanOrEqual(1)
    expect(Math.abs(middle.top - reference[15].top), name).toBeLessThanOrEqual(1)
    expect(Math.abs(middle.width - reference[15].width), name).toBeLessThanOrEqual(1)
    expect(Math.abs(end.top - reference[30].top), name).toBeLessThanOrEqual(1)
    expect(Math.abs(end.width - reference[30].width), name).toBeLessThanOrEqual(1)
  }
})

test('inspection views revisit the same drip and restore frozen contact after orbit', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  const views = page.getByLabel('Inspection view')
  await inspectDripContact(page)
  const capture = captureRegion(page, { x: 420, y: 150, width: 440, height: 400 })
  const overview = await capture()
  let previous = overview
  for (const label of ['Profile', 'Top-down', 'Surface-level', 'Macro']) {
    await views.selectOption({ label })
    const current = await capture()
    expect(countChangedPixels(previous, current)).toBeGreaterThan(10000)
    await expect(page.getByLabel('Scene time')).toHaveText('150.414 ms')
    await expect(page.getByLabel('Drop measurements')).toContainText('Impact speed1.4617 m/s')
    previous = current
  }
  await dragView(page, 220, 45)
  expect(countChangedPixels(previous, await capture())).toBeGreaterThan(10000)
  await views.selectOption({ label: 'Macro' })
  expect(countChangedPixels(previous, await capture())).toBeLessThan(10)
  await button('4.7 mm drip').click()
  await button('Jump to contact').click()
  expect(countChangedPixels(previous, await capture())).toBeLessThan(10)
  await button('Overview').click()
  expect(countChangedPixels(overview, await capture())).toBeLessThan(10)
})

test('tracking holds the drip at a constant scale through flight, pause and replay', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await button('Puddle').click()
  await page.getByText('Inspector', { exact: true }).click()
  await button('4.7 mm drip').click()
  const views = page.getByLabel('Inspection view')
  await views.selectOption({ label: 'Tracking' })
  const center = captureRegion(page, { x: 590, y: 310, width: 100, height: 100 })
  const scene = captureRegion(page, { x: 390, y: 160, width: 500, height: 390 })
  const released = await center()
  const start = await scene()
  // This crop stays inside the silhouette. A horizontal orbit changes the
  // light paths through the paused drop while preserving its projected shape.
  await dragView(page, 230, 0)
  expect(countChangedPixels(released, await center())).toBeGreaterThan(300)
  await expect(page.getByLabel('Scene time')).toHaveText('0.000 ms')
  await views.selectOption('Tracking')
  expect(countChangedPixels(released, await center())).toBeLessThan(10)
  await button('Jump to contact').click()
  await button('Step backward').click()
  expect(countChangedPixels(released, await center())).toBeGreaterThan(300)
  expect(countChangedPixels(start, await scene())).toBeGreaterThan(1000)
  await button('Step forward').click()
  const impact = await scene()
  await page.waitForTimeout(300)
  expect(countChangedPixels(impact, await scene())).toBeLessThan(10)
  await dragView(page, -190, 75)
  expect(countChangedPixels(impact, await scene())).toBeGreaterThan(1000)
  await views.selectOption({ label: 'Tracking' })
  expect(countChangedPixels(impact, await scene())).toBeLessThan(10)
  await page.getByRole('slider').press('Home')
  expect(countChangedPixels(start, await scene())).toBeLessThan(10)
  await page.getByRole('slider').press('End')
  expect(countChangedPixels(released, await center())).toBeGreaterThan(2000)
})

test('laboratory lighting and the scale at the drop follow the view without changing the release', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await inspectDripContact(page)
  const views = page.getByLabel('Inspection view')
  await views.selectOption({ label: 'Macro' })
  const capture = captureRegion(page, { x: 450, y: 180, width: 380, height: 360 })
  const daylight = await capture()
  const scale = page.getByLabel('Scale at drop')
  await expect(scale).toBeHidden()
  await button('Laboratory').click()
  await expect(scale).toHaveText('2 mm')
  const width = (await scale.boundingBox())!.width
  expect(width).toBeGreaterThan(70)
  expect(width).toBeLessThan(74)
  expect(countChangedPixels(daylight, await capture())).toBeGreaterThan(20000)
  await views.selectOption({ label: 'Profile' })
  await expect(scale).toHaveText('20 mm')
  await expect(page.getByLabel('Scene time')).toHaveText('150.414 ms')
  await expect(page.getByLabel('Drop measurements')).toContainText('Initial mass54.25 mg')
  await button('Laboratory').click()
  await views.selectOption({ label: 'Macro' })
  expect(countChangedPixels(daylight, await capture())).toBeLessThan(10)
})

test('a small horizontal orbit preserves the side view elevation', async ({ page }) => {
  await page.goto('/')
  await buttons(page)('Laboratory').click()
  await buttons(page)('Jump to contact').click()
  await page.getByLabel('Inspection view').selectOption('Profile')
  const sky = captureRegion(page, { x: 400, y: 300, width: 480, height: 50 })
  const before = await sky()
  await dragView(page, 1, 0)
  expect(countChangedPixels(before, await sky())).toBeLessThan(100)
})

test('returning to orbit after leaving tracking in flight aims at the landing', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await page.getByLabel('Inspection view').selectOption('Tracking')
  await button('Free flight').click()
  await dragView(page, 120, 0)
  await button('Jump to contact').click()
  await button('Orbit').click()
  const center = captureRegion(page, { x: 590, y: 310, width: 100, height: 100 })
  const impact = await center()
  await page.getByRole('slider').press('End')
  expect(countChangedPixels(impact, await center())).toBeGreaterThan(500)
})

test('orbit keeps the paused landing point in place as the ground turns', async ({ page }) => {
  await page.goto('/')
  const close = buttons(page)('Stone close-up')
  await close.click()
  const slider = page.getByRole('slider')
  for (let i = 0; i < 13; i++) await slider.press('ArrowRight')
  const capture = captureRegion(page, { x: 440, y: 340, width: 400, height: 220 })
  const paused = await capture()
  await dragView(page, 230, 0)
  const turned = await capture()
  expect(countChangedPixels(paused, turned)).toBeGreaterThan(10000)
  await expect(close).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByLabel('Scene time')).toHaveText('130.000 ms')
  // A horizontal orbit keeps the entire vertical path over the landing point.
  await slider.press('Home')
  const bead = landingPoint(await capture(), turned)
  expect(Math.abs(bead.x - turned.width / 2)).toBeLessThan(3)
})

test('tilting a close-up keeps the suspended release visible above its landing', async ({ page }) => {
  await page.goto('/')
  await buttons(page)('Stone close-up').click()
  await dragView(page, 100, -90)
  const capture = captureRegion(page, { x: 550, y: 82, width: 180, height: 270 })
  const released = await capture()
  await page.getByRole('slider').press('End')
  expect(silhouette(released, await capture()).pixels).toBeGreaterThan(500)
})

test('free flight moves and looks independently during a long pause, then resumes from the drop', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  const time = page.getByLabel('Scene time')
  const capture = captureRegion(page, { x: 380, y: 120, width: 520, height: 430 })
  await button('Puddle').click()
  await button('Puddle close-up').click()
  await page.getByLabel('Playback speed').selectOption('16')
  await page.clock.pauseAt(new Date(60_000))
  await button('Play').click()
  await page.clock.runFor(16)
  await page.clock.fastForward(1920)
  await button('Pause').click()
  await expect(time).toHaveText('120.000 ms')
  const paused = await capture()
  await dragView(page, 160, -90)
  await page.clock.runFor(16)
  const orbit = await capture()
  await expect(button('Free flight')).toBeVisible()
  await button('Free flight').click()
  await page.clock.runFor(16)
  expect(countChangedPixels(orbit, await capture())).toBeLessThan(10)
  await page.keyboard.down('d')
  await page.clock.fastForward(96)
  await page.keyboard.up('d')
  const moved = await capture()
  expect(countChangedPixels(orbit, moved)).toBeGreaterThan(1000)
  await dragView(page, 30, 20)
  await page.clock.runFor(16)
  expect(countChangedPixels(moved, await capture())).toBeGreaterThan(1000)
  await button('Puddle close-up').click()
  await page.clock.fastForward(300_000)
  await expect(time).toHaveText('120.000 ms')
  expect(countChangedPixels(paused, await capture())).toBeLessThan(10)
  await button('Play').click()
  await page.clock.runFor(32)
  await expect(time).toHaveText('121.000 ms')
  await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
})

test('orbit, flight and a preset leave a playing fall on its timeline', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  // Ground to the left of the flight path stays still in the overview.
  const ground = captureRegion(page, { x: 200, y: 270, width: 220, height: 240 })
  await page.getByLabel('Playback speed').selectOption('16')
  await page.clock.pauseAt(new Date(60_000))
  await button('Play').click()
  await page.clock.runFor(16)
  await page.clock.fastForward(960)
  const original = await ground()
  await dragView(page, -180, 20)
  await page.clock.runFor(16)
  const turned = await ground()
  expect(countChangedPixels(original, turned)).toBeGreaterThan(1000)
  await button('Free flight').click()
  await page.keyboard.down('w')
  await page.clock.fastForward(96)
  await page.keyboard.up('w')
  expect(countChangedPixels(turned, await ground())).toBeGreaterThan(1000)
  await button('Overview').click()
  await page.clock.runFor(16)
  expect(countChangedPixels(original, await ground())).toBeLessThan(10)
  await expect(button('Free flight')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Scene time')).toHaveText('68.000 ms')
  await expect(button('Pause')).toBeVisible()
  await page.keyboard.down('a')
  await button('Overview').click()
  await page.clock.fastForward(96)
  await page.keyboard.up('a')
  expect(countChangedPixels(original, await ground())).toBeGreaterThan(1000)
})

async function revisitContact(page: Page, capture: () => Promise<PNG>, impact: PNG,
  matches: (delta: number) => boolean, minimum: number) {
  const interval = page.getByLabel('Step size')
  const slider = page.getByRole('slider')
  await interval.selectOption({ label: '0.05 ms' })
  await slider.press('ArrowLeft')
  expect(countChangedPixels(await capture(), impact, { matches })).toBeGreaterThan(minimum)
  await slider.press('ArrowRight')
  expect(countChangedPixels(impact, await capture())).toBeLessThan(5)
  await interval.selectOption({ label: '10 ms' })
}

test('the stone rim breaks symmetry, then the short waves subside', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const slider = page.getByRole('slider')
  const capture = captureRegion(page, { x: 500, y: 348, width: 280, height: 90 })
  const dry = await capture()
  // Compare opposite sides of the waterline against the same dry ground.
  function unevenColumns(frame: PNG) {
    const outline = Array.from({ length: frame.width }, (_, x) => {
      for (let y = 0; y < frame.height; y++) {
        const i = (y * frame.width + x) * 4 + 1
        if (Math.abs(frame.data[i] - dry.data[i]) > 20) return y
      }
      return frame.height
    })
    // Water must still rise above the stone across most of the crop.
    expect(outline.filter(y => y < 60).length).toBeGreaterThan(frame.width / 2)
    return outline.filter((y, x) => Math.abs(y - outline[frame.width - x - 1]) > 3).length
  }
  await slider.fill('159000')
  const early = await capture()
  expect(unevenColumns(early)).toBeGreaterThan(60)
  // Late sections are still recoiling at +38 ms. Check settling at +100 ms.
  await slider.fill('250000')
  expect(unevenColumns(await capture())).toBeLessThan(30)
  await slider.fill('159000')
  expect(countChangedPixels(early, await capture())).toBeLessThan(10)
})

test('the default stone stays dry around first touch and the compressed drop rises again', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const slider = page.getByRole('slider')
  const sides = captureRegion(page, { x: 380, y: 410, width: 520, height: 80 })
  // Compare against the incoming shadow immediately before contact.
  await slider.fill('149950')
  const dry = await sides()
  const waterline = captureRegion(page, { x: 475, y: 403, width: 330, height: 12 })
  const dryShoulders = await waterline()
  const outside = (frame: PNG) => countChangedPixels(dry, frame, { right: 145 }) +
    countChangedPixels(dry, frame, { left: 375 })
  await buttons(page)('Jump to contact').click()
  expect(outside(await sides())).toBeLessThan(10)
  await slider.fill('151000')
  expect(outside(await sides())).toBeLessThan(10)
  // The recoil travels just above the rock. The old dome reached up
  // into the incoming sphere's upper half, which should now stay clear.
  const crown = captureRegion(page, { x: 610, y: 307, width: 60, height: 50 })
  const wave = captureRegion(page, { x: 610, y: 375, width: 60, height: 40 })
  await slider.fill('163000')
  expect(outside(await sides())).toBeGreaterThan(100)
  const flat = await crown()
  const rim = await wave()
  await slider.fill('190000')
  expect(countChangedPixels(flat, await crown())).toBeLessThan(10)
  expect(countChangedPixels(rim, await wave())).toBeGreaterThan(500)
  // Daylight reflected by shallow water on either side of the rising
  // centre. A bare dark stain here would still pass the crown check.
  // The moving rim now lifts this reflection above the wet mark.
  const shoulders = await waterline()
  for (const start of [0, 285]) {
    function sky(frame: PNG) {
      let pixels = 0
      for (let y = 0; y < frame.height; y++) {
        for (let x = start; x < start + 45; x++) {
          const i = (y * frame.width + x) * 4
          if (frame.data[i + 2] - frame.data[i] > 8) pixels++
        }
      }
      return pixels
    }
    expect(sky(dryShoulders)).toBeLessThan(10)
    expect(sky(shoulders)).toBeGreaterThan(100)
  }
  await slider.fill('163000')
  expect(countChangedPixels(flat, await crown())).toBeLessThan(10)
  expect(countChangedPixels(rim, await wave())).toBeLessThan(10)
})

test('the original stone preview still darkens on the first contact frame', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByLabel('Stone sample').selectOption('Stone')
  await page.getByText('Inspector', { exact: true }).click()
  const button = buttons(page)
  await button('Stone').click()
  const capture = captureRegion(page, stoneStrip)
  const dry = await capture()
  const slider = page.getByRole('slider')
  await button('Jump to contact').click()
  await slider.press('ArrowLeft')
  await expect(page.getByLabel('Scene time', { exact: true })).toHaveText('140.000 ms')
  const before = await capture()
  await button('Step forward').click()
  await expect(page.getByLabel('Drop state')).toHaveText('Stone contact')
  const impact = await capture()
  const darkened = (shot: PNG) => countChangedPixels(dry, shot, { matches: darkens })
  expect(darkened(before)).toBeLessThan(5)
  expect(darkened(impact)).toBeGreaterThan(200)
  expect(Math.abs(landingPoint(dry, impact).x - dry.width / 2)).toBeLessThan(5)
  await revisitContact(page, capture, impact, darkens, 200)
  // At 25 ms the bead should have vanished from the wet center.
  const center = captureRegion(page, { x: 451, y: 495, width: 26, height: 8 })
  await slider.press('ArrowRight')
  await slider.press('ArrowRight')
  await page.getByLabel('Step size').selectOption({ label: '1 ms' })
  for (let i = 0; i < 5; i++) await slider.press('ArrowRight')
  const flattened = await center()
  await slider.press('End')
  const settled = await center()
  expect(countChangedPixels(flattened, settled, { matches: delta => Math.abs(delta) >= 30 })).toBe(0)
  expect(darkened(await capture())).toBeGreaterThan(darkened(impact))
})

test('the mark spreads, holds while paused and replays without disturbing the puddle', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  const slider = page.getByRole('slider')
  const time = page.getByLabel('Scene time', { exact: true })
  // Include dry stone on both sides of the impact and the reflected sky to its right.
  const capture = captureRegion(page, { x: 340, y: 470, width: 700, height: 64 })
  await button('Stone').click()
  const dry = await capture()
  await slider.press('End')
  await expect(time).toHaveText('250.000 ms')
  const soaked = await capture()
  expect(countChangedPixels(dry, soaked, { left: 70, right: 180 })).toBeGreaterThan(1000)
  expect(countChangedPixels(dry, soaked, { right: 70 }) +
    countChangedPixels(dry, soaked, { left: 180 })).toBeLessThan(10)
  await page.getByLabel('Playback speed').selectOption('16')
  // Keep Replay from replacing Pause mid-keypress on slow software renderers.
  await page.clock.pauseAt(new Date(60_000))
  await button('Replay').click()
  await page.clock.runFor(17)
  await page.clock.fastForward(2800) // 0.175 s at 1/16×
  await expect(page.getByLabel('Drop state')).toHaveText('Stone contact')
  await button('Pause').press('Enter')
  await page.clock.resume()
  await expect(button('Play')).toBeVisible()
  const paused = await capture()
  await page.waitForTimeout(300)
  expect(countChangedPixels(paused, await capture())).toBeLessThan(10)
  await button('Play').click()
  await expect(button('Replay')).toBeVisible()
  expect(countChangedPixels(soaked, await capture())).toBeLessThan(10)
  await button('Reset').click()
  expect(countChangedPixels(dry, await capture())).toBeLessThan(10)
})

test('the reflected sky first bends directly under the drop at puddle contact', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await button('Puddle').click()
  const capture = captureRegion(page, puddleStrip)
  const calm = await capture()
  const slider = page.getByRole('slider')
  await button('Jump to contact').click()
  await slider.press('ArrowLeft')
  expect(countChangedPixels(calm, await capture(), { matches: delta => Math.abs(delta) > 12 })).toBeLessThan(5)
  await button('Step forward').click()
  await expect(page.getByLabel('Scene time', { exact: true })).toHaveText('150.000 ms')
  const impact = await capture()
  expect(countChangedPixels(calm, impact, { matches: brightens })).toBeGreaterThan(40)
  expect(Math.abs(landingPoint(calm, impact).x - calm.width / 2)).toBeLessThan(6)
  expect(countChangedPixels(calm, impact, { right: 65 }) +
    countChangedPixels(calm, impact, { left: 135 })).toBeLessThan(5)
  await revisitContact(page, capture, impact, brightens, 40)
  for (let i = 0; i < 5; i++) await slider.press('ArrowRight')
  const spreading = await capture()
  expect(countChangedPixels(calm, spreading, { right: 65 })).toBeGreaterThan(40)
  expect(countChangedPixels(calm, spreading, { left: 135 })).toBeGreaterThan(40)
})

test('the reflected canopy travels across the sky patch and leaves calm water behind', async ({ page }) => {
  await page.goto('/')
  await buttons(page)('Puddle').click()
  // Two strips of open sky on the far side of the landing point at 1280 × 720.
  const near = captureRegion(page, { x: 735, y: 465, width: 140, height: 17 })
  const far = captureRegion(page, { x: 735, y: 420, width: 140, height: 26 })
  const nearSky = await near()
  const farSky = await far()
  const slider = page.getByRole('slider')
  // Step back 0.150 s from the 0.400 s endpoint in 10 ms steps.
  await slider.press('End')
  for (let i = 0; i < 15; i++) await slider.press('ArrowLeft')
  await expect(page.getByLabel('Scene time', { exact: true })).toHaveText('250.000 ms')
  // The dark foliage contrasts more strongly with the sky than the shading on the wave.
  const canopy = { matches: (delta: number) => delta < -50 }
  expect(countChangedPixels(nearSky, await near(), canopy)).toBeGreaterThan(20)
  expect(countChangedPixels(farSky, await far())).toBeLessThan(5)
  await slider.press('End')
  expect(countChangedPixels(nearSky, await near())).toBeLessThan(5)
  expect(countChangedPixels(farSky, await far(), canopy)).toBeGreaterThan(20)
})

test('steps through first contact in either direction at every inspection interval', async ({ page }) => {
  await page.goto('/')
  await page.setViewportSize({ width: 800, height: 500 })
  const button = buttons(page)
  const interval = page.getByLabel('Step size')
  const offset = page.getByLabel('Time from contact')
  const time = page.getByLabel('Scene time', { exact: true })
  const state = page.getByLabel('Drop state')
  for (const surface of ['Stone', 'Puddle']) {
    await button(surface).click()
    await expect(button('Step backward')).toBeDisabled()
    await button('Jump to contact').click()
    for (const ms of ['10', '1', '0.5', '0.1', '0.05']) {
      await interval.selectOption({ label: ms + ' ms' })
      await button('Step backward').click()
      await expect(offset).toHaveText(`−${Number(ms).toFixed(3)} ms`)
      await expect(state).toHaveText('Airborne')
      await button('Step forward').click()
      await expect(time).toHaveText('150.000 ms')
      await expect(offset).toHaveText('0.000 ms')
      await expect(state).toHaveText(`${surface} contact`)
      await button('Step forward').click()
      await expect(offset).toHaveText(`+${Number(ms).toFixed(3)} ms`)
      await button('Step backward').click()
      await expect(time).toHaveText('150.000 ms')
    }
  }
})

test('the optional inspector measures the 8 mm release down to first contact', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  const inspector = page.getByLabel('Drop measurements')
  await expect(inspector).toBeHidden()
  await page.getByText('Inspector', { exact: true }).click()
  await expect(inspector).toContainText('Equivalent diameter8.0 mm')
  await expect(inspector).toContainText(/Gap110\.36[23] mm/)
  await expect(inspector).toContainText('Speed0.0000 m/s')
  await expect(inspector).toContainText('Landing surfaceStone')
  await button('Puddle').click()
  await button('Stone close-up').click()
  await expect(inspector).toContainText('Landing surfacePuddle')
  await page.getByLabel('Step size').selectOption({ label: '0.05 ms' })
  await button('Jump to contact').click()
  await button('Step backward').click()
  await expect(inspector).toContainText('Gap0.074 mm')
  await expect(inspector).toContainText('Speed1.4710 m/s')
  await button('Step forward').click()
  await expect(inspector).toContainText('Gap0.000 mm')
  await expect(inspector).toContainText('Impact speed1.4715 m/s')
  await page.getByRole('slider').press('End')
  await expect(inspector).toContainText('Impact speed1.4715 m/s')
  await button('Reset').click()
  await expect(inspector).toContainText('Speed0.0000 m/s')
  await expect(page.getByLabel('Step size')).toHaveValue('10000')
})

test('a prescribed release sets initial water quantities and the contact clock', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await page.getByText('Inspector', { exact: true }).click()
  const inspector = page.getByLabel('Drop measurements')
  await expect(inspector).toContainText('Initial volume268.08 µL')
  await expect(inspector).toContainText('Initial mass267.55 mg')
  await button('4.7 mm drip').click()
  await expect(inspector).toContainText('Equivalent diameter4.7 mm')
  await expect(inspector).toContainText('Initial volume54.36 µL')
  await expect(inspector).toContainText('Initial mass54.25 mg')
  await button('Jump to contact').click()
  const time = page.getByLabel('Scene time')
  await expect(time).toHaveText('150.414 ms')
  await page.getByLabel('Diameter (mm)').fill('5')
  await page.getByLabel('Release height (mm)').fill('49.05')
  await button('Apply release').click()
  await expect(time).toHaveText('0.000 ms')
  await expect(inspector).toContainText('Gap49.050 mm')
  await expect(inspector).toContainText('Speed0.0000 m/s')
  await expect(inspector).toContainText('Initial volume65.45 µL')
  await button('Puddle').click()
  await button('Jump to contact').click()
  await expect(time).toHaveText('100.152 ms')
  await expect(inspector).toContainText('Impact speed0.9780 m/s')
  await expect(page.getByLabel('Flight measurements')).toContainText('Mode period32.51 ms')
  await expect(inspector).toContainText('Gap0.000 mm')
  await button('Step backward').click()
  await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
  await page.getByRole('slider').press('End')
  await expect(time).toHaveText('350.152 ms')
  await button('Reset').click()
  await expect(inspector).toContainText('Equivalent diameter8.0 mm')
  await expect(page.getByLabel('Time from contact')).toHaveText('−150.000 ms')
})

test('switching speed in flight advances on the very next frame', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  const speed = page.getByLabel('Playback speed')
  await button('Jump to contact').click()
  await button('Step backward').click()
  await speed.selectOption('16')
  await page.clock.pauseAt(new Date(60_000))
  await button('Play').click()
  await page.clock.fastForward(16)
  await page.clock.fastForward(96)
  await expect(page.getByLabel('Scene time')).toHaveText('146.000 ms')
  await speed.selectOption('4')
  await page.clock.fastForward(16)
  await expect(page.getByLabel('Scene time')).toHaveText('150.000 ms')
  await expect(page.getByLabel('Drop state')).toHaveText('Stone contact')
})

test('each playback speed reaches the same contact after a seek and a long pause', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  const speed = page.getByLabel('Playback speed')
  const slider = page.getByRole('slider')
  const time = page.getByLabel('Scene time')
  await button('Puddle').click()
  await page.clock.pauseAt(new Date(60_000))
  for (const divisor of [1, 4, 16, 100, 500, 1000]) {
    await speed.selectOption({ label: divisor === 1 ? '1×' : `1/${divisor}×` })
    await slider.press('End')
    await button('Replay').click()
    await page.clock.fastForward(16)
    await page.clock.fastForward(120 * divisor)
    await button('Pause').click()
    await page.clock.fastForward(300_000)
    await expect(time).toHaveText('120.000 ms')
    await slider.press('ArrowRight')
    await expect(time).toHaveText('130.000 ms')
    await button('Play').click()
    await page.clock.fastForward(16)
    await page.clock.fastForward(20 * divisor)
    await expect(time).toHaveText('150.000 ms')
    await expect(page.getByLabel('Drop state')).toHaveText('Puddle contact')
    await button('Step backward').click()
    await expect(time).toHaveText('140.000 ms')
    await expect(button('Play')).toBeVisible()
  }
})

test('a paused ripple holds, replays at both speeds and resets without wetting stone', async ({ page }) => {
  await page.goto('/')
  await page.setViewportSize({ width: 800, height: 500 })
  const button = buttons(page)
  const time = page.getByLabel('Scene time', { exact: true })
  const state = page.getByLabel('Drop state')
  await button('Puddle').click()
  // Both landing sites, above the controls at 800 × 500.
  const capture = captureRegion(page, { x: 200, y: 300, width: 520, height: 80 })
  const calm = await capture()
  await page.getByLabel('Playback speed').selectOption('16')
  await button('Play').click()
  await expect(time).not.toHaveText('0.000 ms')
  await button('Pause').press('Enter')
  await expect(state).toHaveText('Airborne')
  const airborne = await time.innerText()
  await page.waitForTimeout(300)
  await expect(time).toHaveText(airborne)
  await button('Play').click()
  await expect(state).toHaveText('Puddle contact')
  await button('Pause').press('Enter')
  const paused = await time.innerText()
  const frozen = await capture()
  expect(countChangedPixels(calm, frozen, { left: 200 })).toBeGreaterThan(20)
  await page.waitForTimeout(300)
  await expect(time).toHaveText(paused)
  expect(countChangedPixels(frozen, await capture())).toBeLessThan(10)
  await button('Play').click()
  await expect(button('Replay')).toBeVisible()
  const spread = await capture()
  expect(countChangedPixels(calm, spread, { left: 200 })).toBeGreaterThan(300)
  expect(countChangedPixels(calm, spread, { right: 180 })).toBeLessThan(10)
  await page.getByLabel('Playback speed').selectOption('1')
  await button('Replay').click()
  await expect(button('Replay')).toBeVisible()
  expect(countChangedPixels(spread, await capture())).toBeLessThan(10)
  await page.getByLabel('Playback speed').selectOption('16')
  await button('Reset').click()
  await expect(button('Stone')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Playback speed')).toHaveValue('1')
  await expect(time).toHaveText('0.000 ms')
  await expect(state).toHaveText('Airborne')
  expect(countChangedPixels(calm, await capture())).toBeLessThan(10)
})


// Compare the changed region within this run. Colors can differ across GPUs.
function landingPoint(before: PNG, after: PNG) {
  let count = 0
  let x = 0
  let y = 0
  for (let i = 0; i < before.data.length; i += 4) {
    if (Math.abs(before.data[i + 1] - after.data[i + 1]) < 35) continue
    x += (i / 4) % before.width
    y += Math.floor(i / 4 / before.width)
    count++
  }
  expect(count).toBeGreaterThan(20)
  return { x: x / count, y: y / count }
}

test('the compact playback bar leaves first contact visible in Overview', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await button('Puddle').click()
  await page.getByText('Inspector', { exact: true }).click()
  for (const [width, height] of [[480, 320], [480, 400], [400, 500]]) {
    await page.setViewportSize({ width, height })
    await page.getByRole('slider').press('Home')
    const bar = await page.getByRole('region', { name: 'Drop playback' }).boundingBox()
    expect(bar!.y).toBeGreaterThan(height / 2)
    const panel = await page.getByLabel('Drop measurements').boundingBox()
    expect(panel!.y + panel!.height).toBeLessThan(bar!.y)
    const inspector = await page.getByText('Inspector', { exact: true }).boundingBox()
    const view = await page.getByLabel('Inspection view').boundingBox()
    expect(inspector!.x + inspector!.width <= view!.x || inspector!.y >= view!.y + view!.height).toBe(true)
    const capture = captureRegion(page, {
      x: width / 2, y: height / 2, width: width / 2, height: Math.floor(bar!.y - height / 2),
    })
    const calm = await capture()
    await button('Jump to contact').click()
    const impact = await capture()
    const point = landingPoint(calm, impact)
    expect(point.y + 6).toBeLessThan(impact.height)
  }
})

test('the visible landing stays in place at both speeds on a short screen', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto('/')
  const button = buttons(page)
  await page.getByText('Inspector', { exact: true }).click()
  for (const surface of ['Stone', 'Puddle']) {
    const clip = { x: surface === 'Stone' ? 150 : 290, y: 160, width: 130, height: 58 }
    const capture = captureRegion(page, clip)
    await button(surface).click()
    const measurements = await page.getByLabel('Drop measurements').boundingBox()
    expect(measurements!.x).toBeGreaterThan(clip.x + clip.width)
    const ground = await capture()
    await page.getByLabel('Playback speed').selectOption('1')
    await button('Play').click()
    await expect(page.getByText(surface + ' contact')).toBeVisible()
    await expect(button('Replay')).toBeVisible()
    const normal = landingPoint(ground, await capture())
    await page.getByLabel('Playback speed').selectOption('16')
    await button('Replay').click()
    await expect(page.getByText(surface + ' contact')).toBeVisible()
    await expect(button('Replay')).toBeVisible()
    const slow = landingPoint(ground, await capture())
    expect(Math.hypot(normal.x - slow.x, normal.y - slow.y)).toBeLessThan(2)
    const readout = await page.getByLabel('Scene time').boundingBox()
    expect(clip.y + slow.y + 6).toBeLessThan(readout!.y)
  }
})
