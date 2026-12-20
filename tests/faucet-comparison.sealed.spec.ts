import { expect, test, type Page } from '@playwright/test'

// Covers only the Inspector's Faucet comparison status (Comparable inputs / Outside comparison /
// Faucet comparison unavailable) and its separation from the Flight model row, at the running Studio.
// Does NOT cover: the visual replay recipe (tests/visual/13.json), removal of the initial wet patch/ring,
// the RK4 reference, repeatability at 1/16 speed, timing/performance, or any rendering appearance.
// Exact wording is taken from the Task: "Comparable inputs", "Outside comparison", "Faucet comparison unavailable".
// Upper speed 0.41 and other out-of-control-range values cannot be entered, so the upper speed edge is 0.40 only.

const buttons = (page: Page) => (name: string) => page.getByRole('button', { name, exact: true })

type Inputs = { diameter: number, speed: number, stretch: number, drag: boolean }
const faucet: Inputs = { diameter: 4.7, speed: 0.35, stretch: 5, drag: true }

async function apply(page: Page, inputs: Inputs) {
  await page.getByLabel('Diameter (mm)').fill(String(inputs.diameter))
  await page.getByLabel('Release speed (m/s)').fill(String(inputs.speed))
  await page.getByLabel('Elongation (%)').fill(String(inputs.stretch))
  await page.getByLabel('Still-air drag').setChecked(inputs.drag)
  await buttons(page)('Apply release').click()
}

async function expectStatus(page: Page, status: 'comparable' | 'outside' | 'unavailable') {
  const texts = {
    comparable: /Comparable inputs/,
    outside: /Outside comparison/,
    unavailable: /Faucet comparison unavailable/,
  }
  for (const [name, pattern] of Object.entries(texts)) {
    const match = page.getByText(pattern)
    if (name === status) await expect(match.first()).toBeVisible()
    else await expect(match).toHaveCount(0)
  }
}

async function openInspector(page: Page) {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
}

test('matching window and its boundaries are comparable, everything beside it is outside', async ({ page }) => {
  await openInspector(page)
  await expect(page.getByText('Faucet comparison').first()).toBeVisible()
  await apply(page, faucet)
  await expectStatus(page, 'comparable')

  const comparable: Partial<Inputs>[] = [
    { diameter: 4.3 }, { diameter: 5.1 }, { speed: 0.3 }, { speed: 0.4 }, { diameter: 4.3, speed: 0.3 }, { diameter: 5.1, speed: 0.4 },
  ]
  for (const change of comparable) {
    await apply(page, { ...faucet, ...change })
    await expectStatus(page, 'comparable')
  }
  const outside: Partial<Inputs>[] = [
    { drag: false }, { diameter: 4.2 }, { diameter: 5.2 }, { diameter: 8 }, { speed: 0.29 }, { speed: 0.1 },
    { stretch: 4.9 }, { stretch: 0 }, { speed: 0, stretch: 4 },
  ]
  for (const change of outside) {
    await apply(page, { ...faucet, ...change })
    await expectStatus(page, 'outside')
  }
  // Worst false pass: speed zero with 5% stretch is only outside, never unavailable or comparable.
  await apply(page, { ...faucet, speed: 0 })
  await expectStatus(page, 'outside')
  // Zero stretch with a real speed is likewise outside.
  await apply(page, { ...faucet, stretch: 0 })
  await expectStatus(page, 'outside')
  // Comparable again: status follows the applied settings, not history.
  await apply(page, faucet)
  await expectStatus(page, 'comparable')
})

test('zero speed and zero stretch together are unavailable at any size', async ({ page }) => {
  await openInspector(page)
  for (const diameter of [4.7, 1, 8]) {
    for (const drag of [true, false]) {
      await apply(page, { diameter, speed: 0, stretch: 0, drag })
      await expectStatus(page, 'unavailable')
    }
  }
  await apply(page, faucet)
  await expectStatus(page, 'comparable')
  await apply(page, { ...faucet, speed: 0, stretch: 0 })
  await expectStatus(page, 'unavailable')
})

test('presets and Reset classify like the equivalent manual inputs, apart from the Flight model row', async ({ page }) => {
  await openInspector(page)
  const flight = page.getByLabel('Flight measurements')
  // The 8 mm original starts at rest with no stretch.
  await expectStatus(page, 'unavailable')
  await expect(flight).toContainText('Flight modelExperimental')

  await buttons(page)('4.7 mm drip').click()
  await expectStatus(page, 'outside')
  await expect(flight).toContainText('Flight modelApproximated')
  // The same applied inputs entered by hand classify identically and keep the flight row.
  await apply(page, { diameter: 4.7, speed: 0, stretch: 5, drag: true })
  await expectStatus(page, 'outside')
  await expect(flight).toContainText('Flight modelApproximated')

  await apply(page, faucet)
  await expectStatus(page, 'comparable')
  await expect(flight).toContainText('Flight modelApproximated')
  await buttons(page)('8 mm original').click()
  await expectStatus(page, 'unavailable')
  await expect(flight).toContainText('Flight modelExperimental')

  await buttons(page)('4.7 mm drip').click()
  await expectStatus(page, 'outside')
  await apply(page, faucet)
  await buttons(page)('Reset').click()
  await expectStatus(page, 'unavailable')
  await expect(flight).toContainText('Flight modelExperimental')

  // Surface choice never changes the classification.
  await apply(page, faucet)
  for (const surface of ['Puddle', 'Stone']) {
    await buttons(page)(surface).click()
    await expectStatus(page, 'comparable')
  }
})

test('the status stays reachable and correct on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await openInspector(page)
  await expectStatus(page, 'unavailable')
  await page.getByText('Faucet comparison').first().scrollIntoViewIfNeeded()
  await expect(page.getByText('Faucet comparison').first()).toBeInViewport()
  await apply(page, faucet)
  await expectStatus(page, 'comparable')
  await buttons(page)('4.7 mm drip').click()
  await expectStatus(page, 'outside')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})
