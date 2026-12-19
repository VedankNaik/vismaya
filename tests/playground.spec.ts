import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

// Keep surface choices distinct from the similarly named camera presets.
function buttons(page: Page) {
  return (name: string) => page.getByRole('button', { name, exact: true })
}

function captureRegion(page: Page, clip: { x: number, y: number, width: number, height: number }) {
  return async () => PNG.sync.read(await page.screenshot({ clip }))
}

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
    for (let i = 0; i < 16; i++) await slider.press('ArrowRight')
    const overview = await capture()
    const bead = countChangedPixels(initial, overview)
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
    await expect(time).toHaveText('0.133 s')
    await expect(button(surface)).toHaveAttribute('aria-pressed', 'true')
    await slider.press('Home')
    const released = await capture()
    expect(countChangedPixels(released, suspended)).toBeGreaterThan(2 * bead)
    expect(Math.abs(landingPoint(released, suspended).x - suspended.width / 2)).toBeLessThan(5)
    await button('Overview').click()
  }
})

async function dragView(page: Page, dx: number, dy: number) {
  await page.mouse.move(640, 360)
  await page.mouse.down()
  await page.mouse.move(640 + dx, 360 + dy)
  await page.mouse.up()
}

test('orbit keeps the paused landing point in place as the ground turns', async ({ page }) => {
  await page.goto('/')
  const close = buttons(page)('Stone close-up')
  await close.click()
  const slider = page.getByRole('slider')
  for (let i = 0; i < 16; i++) await slider.press('ArrowRight')
  const capture = captureRegion(page, { x: 440, y: 340, width: 400, height: 220 })
  const paused = await capture()
  await dragView(page, 230, 0)
  const turned = await capture()
  expect(countChangedPixels(paused, turned)).toBeGreaterThan(10000)
  await expect(close).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByLabel('Scene time')).toHaveText('0.133 s')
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
  expect(countChangedPixels(released, await capture())).toBeGreaterThan(500)
})

test('free flight moves and looks independently during a long pause, then resumes from the drop', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  const time = page.getByLabel('Scene time')
  const capture = captureRegion(page, { x: 380, y: 120, width: 520, height: 430 })
  await button('Puddle').click()
  await button('Puddle close-up').click()
  await button('Slow motion').click()
  await page.clock.pauseAt(new Date(60_000))
  await button('Play').click()
  await page.clock.runFor(16)
  await page.clock.fastForward(1920)
  await button('Pause').click()
  await expect(time).toHaveText('0.120 s')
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
  await expect(time).toHaveText('0.120 s')
  expect(countChangedPixels(paused, await capture())).toBeLessThan(10)
  await button('Play').click()
  await page.clock.runFor(32)
  await expect(time).toHaveText('0.121 s')
  await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
})

test('orbit, flight and a preset leave a playing fall on its timeline', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  const button = buttons(page)
  // Ground to the left of the flight path stays still in the overview.
  const ground = captureRegion(page, { x: 200, y: 270, width: 220, height: 240 })
  await button('Slow motion').click()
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
  await expect(page.getByLabel('Scene time')).toHaveText('0.068 s')
  await expect(button('Pause')).toBeVisible()
  await page.keyboard.down('a')
  await button('Overview').click()
  await page.clock.fastForward(96)
  await page.keyboard.up('a')
  expect(countChangedPixels(original, await ground())).toBeGreaterThan(1000)
})

test('the stone darkens under the falling drop on the first contact frame', async ({ page }) => {
  await page.goto('/')
  const button = buttons(page)
  await button('Stone').click()
  // A narrow strip of ground just below the ball in the 1280 × 720 comparison view.
  const capture = captureRegion(page, { x: 400, y: 499, width: 128, height: 6 })
  const dry = await capture()
  const slider = page.getByRole('slider')
  for (let i = 0; i < 17; i++) await slider.press('ArrowRight')
  await expect(page.getByLabel('Scene time', { exact: true })).toHaveText('0.142 s')
  const before = await capture()
  await button('Step forward').click()
  await expect(page.getByLabel('Drop state')).toHaveText('Stone contact')
  const impact = await capture()
  const darkened = (shot: PNG) => countChangedPixels(dry, shot, { matches: delta => delta < -35 })
  expect(darkened(before)).toBeLessThan(5)
  expect(darkened(impact)).toBeGreaterThan(200)
  expect(Math.abs(landingPoint(dry, impact).x - dry.width / 2)).toBeLessThan(5)
  // Three ticks after contact, the bead should have vanished from the wet center.
  const center = captureRegion(page, { x: 451, y: 495, width: 26, height: 8 })
  for (let i = 0; i < 3; i++) await slider.press('ArrowRight')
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
  await expect(time).toHaveText('0.250 s')
  const soaked = await capture()
  expect(countChangedPixels(dry, soaked, { left: 70, right: 180 })).toBeGreaterThan(1000)
  expect(countChangedPixels(dry, soaked, { right: 70 }) +
    countChangedPixels(dry, soaked, { left: 180 })).toBeLessThan(10)
  await button('Slow motion').click()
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
  // Just below the bead in the comparison view. A shadow alone cannot brighten the sky.
  const capture = captureRegion(page, { x: 715, y: 509, width: 200, height: 48 })
  const calm = await capture()
  const slider = page.getByRole('slider')
  for (let i = 0; i < 17; i++) await slider.press('ArrowRight')
  expect(countChangedPixels(calm, await capture(), { matches: delta => Math.abs(delta) > 12 })).toBeLessThan(5)
  await button('Step forward').click()
  await expect(page.getByLabel('Scene time', { exact: true })).toHaveText('0.150 s')
  const impact = await capture()
  expect(countChangedPixels(calm, impact, { matches: delta => delta > 12 })).toBeGreaterThan(40)
  expect(Math.abs(landingPoint(calm, impact).x - calm.width / 2)).toBeLessThan(6)
  expect(countChangedPixels(calm, impact, { right: 65 }) +
    countChangedPixels(calm, impact, { left: 135 })).toBeLessThan(5)
  for (let i = 0; i < 6; i++) await slider.press('ArrowRight')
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
  // Step back 0.150 s from the 0.400 s endpoint at 120 ticks per second.
  await slider.press('End')
  for (let i = 0; i < 18; i++) await slider.press('ArrowLeft')
  await expect(page.getByLabel('Scene time', { exact: true })).toHaveText('0.250 s')
  // The dark foliage contrasts more strongly with the sky than the shading on the wave.
  const canopy = { matches: (delta: number) => delta < -50 }
  expect(countChangedPixels(nearSky, await near(), canopy)).toBeGreaterThan(20)
  expect(countChangedPixels(farSky, await far())).toBeLessThan(5)
  await slider.press('End')
  expect(countChangedPixels(nearSky, await near())).toBeLessThan(5)
  expect(countChangedPixels(farSky, await far(), canopy)).toBeGreaterThan(20)
})

test('steps through each approach to contact', async ({ page }) => {
  await page.goto('/')
  await page.setViewportSize({ width: 800, height: 500 })
  const button = buttons(page)
  const step = button('Step forward')
  const time = page.getByLabel('Scene time', { exact: true })
  const state = page.getByLabel('Drop state')
  for (const surface of ['Stone', 'Puddle']) {
    await button(surface).click()
    await expect(time).toHaveText('0.000 s')
    for (let i = 0; i < 17; i++) await step.press('Enter')
    await expect(time).toHaveText('0.142 s')
    await expect(state).toHaveText('Airborne')
    await step.click()
    await expect(time).toHaveText('0.150 s')
    await expect(state).toHaveText(`${surface} contact`)
    await expect(step).toBeEnabled()
    await step.click()
    await expect(time).toHaveText('0.158 s')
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
  await button('Slow motion').click()
  await button('Play').click()
  await expect(time).not.toHaveText('0.000 s')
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
  await button('Normal speed').click()
  await button('Replay').click()
  await expect(button('Replay')).toBeVisible()
  expect(countChangedPixels(spread, await capture())).toBeLessThan(10)
  await button('Slow motion').click()
  await button('Reset').click()
  await expect(button('Stone')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Normal speed')).toHaveAttribute('aria-pressed', 'true')
  await expect(time).toHaveText('0.000 s')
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

test('the visible landing stays in place at both speeds on a short screen', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto('/')
  const button = buttons(page)
  for (const surface of ['Stone', 'Puddle']) {
    const clip = { x: surface === 'Stone' ? 150 : 290, y: 160, width: 130, height: 58 }
    const capture = captureRegion(page, clip)
    await button(surface).click()
    const ground = await capture()
    await button('Normal speed').click()
    await button('Play').click()
    await expect(page.getByText(surface + ' contact')).toBeVisible()
    await expect(button('Replay')).toBeVisible()
    const normal = landingPoint(ground, await capture())
    await button('Slow motion').click()
    await button('Replay').click()
    await expect(page.getByText(surface + ' contact')).toBeVisible()
    await expect(button('Replay')).toBeVisible()
    const slow = landingPoint(ground, await capture())
    expect(Math.hypot(normal.x - slow.x, normal.y - slow.y)).toBeLessThan(2)
    const readout = await page.getByLabel('Scene time').boundingBox()
    expect(clip.y + slow.y + 6).toBeLessThan(readout!.y)
  }
})
