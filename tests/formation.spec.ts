import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function feed(page: Page, source: string, rate: number) {
  await page.getByLabel('Water source').selectOption(source)
  await page.getByLabel('Supply rate').fill(String(rate))
  await button(page, 'Start feed').click()
}

function reading(page: Page, name: string) {
  return page.getByText(name, { exact: true }).locator('+ dd').innerText().then(parseFloat)
}

test('one bounded feed becomes residue and a moving, stretched drop', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await feed(page, 'Dispenser', 50)
  const state = page.getByLabel('Drop state')
  await expect(state).toHaveText('Collecting')
  expect(await reading(page, 'Supplied')).toBe(0)
  await button(page, 'Step forward').click()
  expect(await reading(page, 'On source')).toBe(0.5)
  expect(await reading(page, 'Airborne volume')).toBe(0)

  await button(page, 'Jump to detachment').click()
  await expect(state).toHaveText('Airborne')
  const interval = await reading(page, 'Release interval')
  const supplied = await reading(page, 'Supplied')
  const residue = await reading(page, 'On source')
  const volume = await reading(page, 'Airborne volume')
  expect(supplied).toBeCloseTo(interval * 0.05, 1)
  expect(residue).toBeGreaterThan(0)
  expect(volume).toBeGreaterThan(residue)
  expect(Math.abs(volume + residue - supplied) / supplied).toBeLessThan(0.01)
  expect(await reading(page, 'Height')).toBeGreaterThan(await reading(page, 'Width'))
  const gap = await reading(page, 'Gap')
  const width = await reading(page, 'Width')
  const speed = await reading(page, 'Speed')
  expect(speed).toBeGreaterThan(0)
  await page.getByLabel('Step size').selectOption('50')
  await button(page, 'Step backward').click()
  await expect(state).toHaveText('Necking')
  expect(await reading(page, 'Airborne volume')).toBe(0)
  expect(await reading(page, 'On source')).toBeCloseTo(supplied, 1)
  const descent = await reading(page, 'Gap') - gap
  expect(descent).toBeGreaterThan(0)
  expect(descent).toBeLessThan(0.04)
  expect(Math.abs(await reading(page, 'Speed') - speed)).toBeLessThan(0.02)
  expect(Math.abs(await reading(page, 'Width') - width)).toBeLessThan(0.01)
  await button(page, 'Step forward').click()
  expect(await reading(page, 'Gap')).toBe(gap)
  await button(page, 'Step forward').click()
  expect(await reading(page, 'Gap')).toBeLessThan(gap)
  expect(await reading(page, 'Speed')).toBeCloseTo(speed, 2)
  expect(await reading(page, 'On source')).toBe(residue)
  await button(page, 'Jump to contact').click()
  await expect(state).toHaveText('Stone contact')
  expect(await reading(page, 'Gap')).toBe(0)
  expect(await reading(page, 'Airborne volume')).toBe(0)
  expect(await reading(page, 'Delivered')).toBe(volume)
})

test('a rebounding feed moves the delivered water back into flight until return', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByLabel('Stone sample').selectOption('Repellent')
  await feed(page, 'Dispenser', 50)
  await button(page, 'Jump to contact').click()
  const delivered = await reading(page, 'Delivered')
  const residue = await reading(page, 'On source')
  expect(delivered).toBeGreaterThan(0)
  const slider = page.getByRole('slider')
  await slider.fill(String(Number(await slider.inputValue()) + 50000))
  expect(await reading(page, 'Delivered')).toBe(0)
  expect(await reading(page, 'Airborne volume')).toBe(delivered)
  expect(await reading(page, 'On source')).toBe(residue)
  await slider.press('End')
  expect(await reading(page, 'Airborne volume')).toBe(0)
  expect(await reading(page, 'Delivered')).toBe(delivered)
})

test('the tile holds a narrowing neck, then a small residue above a visible gap', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await feed(page, 'Terracotta', 50)
  await page.getByLabel('Inspection view').selectOption('Source macro')
  await button(page, 'Laboratory').click()
  // Side view at 720p, about 45 px/mm. Compare with the empty source
  // in this run so lighting and GPU variations cancel.
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 500, y: 180, width: 280, height: 360 },
  }))
  const empty = await capture()
  function span(frame: PNG, from: number, to: number) {
    let left = frame.width
    let right = -1
    for (let y = from; y < to; y++) {
      for (let x = 0; x < frame.width; x++) {
        const i = (y * frame.width + x) * 4
        if ([0, 1, 2].every(c => Math.abs(frame.data[i + c] - empty.data[i + c]) < 15)) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
      }
    }
    return Math.max(0, right - left + 1)
  }
  await button(page, 'Jump to detachment').click()
  await page.getByLabel('Step size').selectOption('1000')
  await button(page, 'Step backward').click()
  const neck = await capture()
  expect(span(neck, 43, 50)).toBeGreaterThan(8)
  expect(span(neck, 43, 50)).toBeLessThan(70)
  expect(span(neck, 120, 180)).toBeGreaterThan(140)
  await button(page, 'Step forward').click()
  await page.getByLabel('Step size').selectOption('10000')
  await button(page, 'Step forward').click()
  const separated = await capture()
  expect(span(separated, 6, 16)).toBeGreaterThan(50)
  expect(span(separated, 43, 85)).toBe(0)
  expect(span(separated, 165, 260)).toBeGreaterThan(140)
})

test('feed changes alter the interval and size, and cancelling restores the prescribed fall', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await button(page, '4.7 mm drip').click()
  await feed(page, 'Dispenser', 10)
  const slow = await reading(page, 'Release interval')
  const size = await reading(page, 'Equivalent diameter')
  await feed(page, 'Dispenser', 100)
  const fast = await reading(page, 'Release interval')
  expect(fast).toBeLessThan(slow / 9)
  expect(await reading(page, 'Equivalent diameter')).toBeGreaterThan(size)
  await feed(page, 'Terracotta', 100)
  expect(await reading(page, 'Release interval')).toBeLessThan(fast)
  expect(await reading(page, 'Equivalent diameter')).toBeLessThan(size)
  await button(page, 'Jump to detachment').click()
  const time = page.getByLabel('Scene time')
  const instant = await time.innerText()
  await feed(page, 'Dispenser', 101)
  await expect(time).toHaveText(instant)
  await expect(page.getByLabel('Formation measurements')).toContainText('Terracotta')
  await page.getByLabel('Playback speed').selectOption('100')
  await button(page, 'Play').click()
  await button(page, 'Cancel feed').click()
  await expect(button(page, 'Play')).toBeVisible()
  await expect(time).toHaveText('0.000 ms')
  await expect(page.getByLabel('Formation measurements')).toBeHidden()
  await expect(page.getByLabel('Drop measurements')).toContainText('Equivalent diameter4.7 mm')
  await button(page, 'Jump to contact').click()
  await expect(time).toHaveText('150.414 ms')
})

test('replay at two speeds crosses the same tile separation as seeking', async ({ page }) => {
  await page.clock.install({ time: new Date(0) })
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await feed(page, 'Terracotta', 50)
  await button(page, 'Puddle').click()
  await page.getByLabel('Inspection view').selectOption('Source macro')
  await button(page, 'Jump to detachment').click()
  const interval = await reading(page, 'Release interval')
  const detach = page.getByLabel('Scene time')
  await expect(detach).toHaveText(`${interval.toFixed(3)} ms`)
  const ledger = page.getByLabel('Formation measurements')
  const released = await ledger.innerText()
  await page.clock.pauseAt(new Date(60_000))
  for (const rate of [1, 16]) {
    await page.getByLabel('Playback speed').selectOption(String(rate))
    await page.getByRole('slider').press('End')
    await button(page, 'Replay').click()
    await page.clock.fastForward(16)
    await page.clock.fastForward((Math.floor(interval) - 2) * rate)
    await expect(page.getByLabel('Drop state')).toHaveText('Necking')
    await page.clock.fastForward(4 * rate)
    await expect(page.getByLabel('Drop state')).toHaveText('Airborne')
    await expect(ledger).toHaveText(released, { useInnerText: true })
    await button(page, 'Jump to contact').click()
    await expect(page.getByLabel('Drop state')).toHaveText('Puddle contact')
  }
})

test('the source leaves the first contact visible from above', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByLabel('Inspection view').selectOption('Top-down')
  const center = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 620, y: 340, width: 40, height: 40 },
  }))
  for (const [source, target] of [['Dispenser', 'Stone'], ['Terracotta', 'Puddle']]) {
    await button(page, target).click()
    await feed(page, source, 50)
    const empty = await center()
    await button(page, 'Jump to contact').click()
    const impact = await center()
    let changed = 0
    for (let i = 0; i < empty.data.length; i += 4) {
      if ([0, 1, 2].some(c => Math.abs(empty.data[i + c] - impact.data[i + c]) > 15)) changed++
    }
    // The puddle and lens reflect much of the same sky. Even a narrow
    // visible arc distinguishes the contact from an opaque, stationary rim.
    expect(changed).toBeGreaterThan(100)
  }
})

test('a shallow cap covers the dispenser rim from below even at the slowest feed', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await feed(page, 'Dispenser', 10)
  await page.getByLabel('Inspection view').selectOption('Source macro')
  await button(page, 'Laboratory').click()
  await page.mouse.move(640, 510)
  await page.mouse.down()
  await page.mouse.move(640, 200)
  await page.mouse.up()
  // Look straight up at the 4 mm nozzle. Check the water reaches a
  // patch between 1 and 1.5 mm from its axis after the first 0.1 µL.
  const patch = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 685, y: 350, width: 15, height: 20 },
  }))
  const dry = await patch()
  await button(page, 'Step forward').click()
  const wet = await patch()
  let changed = 0
  for (let i = 1; i < wet.data.length; i += 4) {
    if (Math.abs(wet.data[i] - dry.data[i]) > 10) changed++
  }
  expect(changed).toBeGreaterThan(200)
})
