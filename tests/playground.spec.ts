import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

test('opens the comparison view and reports the active renderer', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /stone and puddle/i })).toBeVisible()
  const graphics = page.getByLabel('Graphics')
  await expect(graphics).toContainText(/WebGPU|WebGL 2/)
  await expect(graphics).toContainText('1280 × 720')
  await expect(graphics).toContainText(/\d+\.\d ms/)
})

test('steps through each approach and holds the drop at contact', async ({ page }) => {
  await page.goto('/')
  await page.setViewportSize({ width: 800, height: 500 })
  const step = page.getByRole('button', { name: 'Step forward' })
  const time = page.getByLabel('Scene time', { exact: true })
  const state = page.getByLabel('Drop state')
  for (const surface of ['Stone', 'Puddle']) {
    await page.getByRole('button', { name: surface }).click()
    await expect(time).toHaveText('0.000 s')
    for (let i = 0; i < 17; i++) await step.press('Enter')
    await expect(time).toHaveText('0.142 s')
    await expect(state).toHaveText('Airborne')
    await step.click()
    await expect(time).toHaveText('0.150 s')
    await expect(state).toHaveText(`${surface} contact`)
    await expect(step).toBeDisabled()
  }
})

test('pauses, reproduces contact at both speeds and resets the review', async ({ page }) => {
  await page.goto('/')
  await page.setViewportSize({ width: 800, height: 500 })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const time = page.getByLabel('Scene time', { exact: true })
  const state = page.getByLabel('Drop state')
  await button('Puddle').click()
  await button('Slow motion').click()
  await button('Play').click()
  await expect(time).not.toHaveText('0.000 s')
  await button('Pause').press('Enter')
  const paused = await time.innerText()
  await expect(state).toHaveText('Airborne')
  await page.waitForTimeout(300)
  await expect(time).toHaveText(paused)
  await button('Play').click()
  await expect(state).toHaveText('Puddle contact')
  await expect(time).toHaveText('0.150 s')
  await button('Normal speed').click()
  await button('Replay').click()
  await expect(state).toHaveText('Puddle contact')
  await expect(time).toHaveText('0.150 s')
  await button('Slow motion').click()
  await button('Reset').click()
  await expect(button('Stone')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Normal speed')).toHaveAttribute('aria-pressed', 'true')
  await expect(time).toHaveText('0.000 s')
  await expect(state).toHaveText('Airborne')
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
  for (const surface of ['Stone', 'Puddle']) {
    const clip = { x: surface === 'Stone' ? 150 : 290, y: 160, width: 130, height: 58 }
    const capture = async () => PNG.sync.read(await page.screenshot({ clip }))
    await page.getByRole('button', { name: surface }).click()
    const ground = await capture()
    await page.getByRole('button', { name: 'Normal speed' }).click()
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect(page.getByText(surface + ' contact')).toBeVisible()
    const normal = landingPoint(ground, await capture())
    await page.getByRole('button', { name: 'Slow motion' }).click()
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(page.getByText(surface + ' contact')).toBeVisible()
    const slow = landingPoint(ground, await capture())
    expect(Math.hypot(normal.x - slow.x, normal.y - slow.y)).toBeLessThan(2)
    const readout = await page.getByLabel('Scene time').boundingBox()
    expect(clip.y + slow.y + 6).toBeLessThan(readout!.y)
  }
})
