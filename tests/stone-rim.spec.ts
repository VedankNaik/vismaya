import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

test('parts of the stone rim hold while others pull back, including after a seek', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByRole('button', { name: 'Peak spread' }).click()
  const slider = page.getByRole('slider')
  const rim = page.getByLabel('Contact radii').locator('dd')
  await expect(rim).toHaveCount(4)
  async function radii() {
    return (await rim.allInnerTexts()).map(value => parseFloat(value))
  }
  const peak = await radii()
  await slider.fill('172000')
  const early = await radii()
  const travel = peak.map((radius, i) => radius - early[i])
  // At +22 ms at least one sector is still pinned and another
  // has moved several pixels at surface level.
  expect(Math.min(...travel)).toBe(0)
  expect(Math.max(...travel)).toBeGreaterThan(0.2)
  await slider.fill('188000')
  const kick = await radii()
  expect(kick.some((radius, i) => travel[i] === 0 && early[i] - radius > 0.1)).toBe(true)
  await slider.fill('205000')
  const late = await radii()
  expect(late.some((radius, i) => kick[i] - radius > 0.1)).toBe(true)
  await page.getByLabel('Inspection view').selectOption('Macro')
  await slider.fill('172000')
  expect(await radii()).toEqual(early)
})

test('a short run against the grain stops while other sections are still advancing', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  const slider = page.getByRole('slider')
  const rim = page.getByLabel('Contact radii').locator('dd')
  await slider.fill('162000')
  const advancing = (await rim.allInnerTexts()).map(value => parseFloat(value))
  await page.getByRole('button', { name: 'Peak spread' }).click()
  const travel = (await rim.allInnerTexts()).map((value, i) => parseFloat(value) - advancing[i])
  expect(Math.min(...travel)).toBe(0)
  expect(Math.max(...travel)).toBeGreaterThan(0.05)
})

test('the recoil lifts water near the edge as the centre kicks up', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Inspection view').selectOption('Surface-level')
  const capture = async () => PNG.sync.read(await page.screenshot({
    clip: { x: 440, y: 355, width: 400, height: 66 },
  }))
  const dry = await capture()
  await page.getByRole('slider').fill('188000')
  const kick = await capture()
  // At 720p these strips sit above the rock and away from the
  // shadow. Compare the centre to the water 6–7.5 mm either side.
  function raised(start: number) {
    let pixels = 0
    for (let y = 0; y < dry.height; y++) {
      for (let x = start; x < start + 40; x++) {
        const i = 4 * (y * dry.width + x) + 1
        if (Math.abs(kick.data[i] - dry.data[i]) > 15) pixels++
      }
    }
    return pixels / 40
  }
  const centre = raised(180)
  expect(centre).toBeGreaterThan(28)
  // Require a resolved lip on both shoulders. The old central bulge
  // left only about 12 pixels over this part of the rock.
  expect(Math.min(raised(10), raised(350))).toBeGreaterThan(14)
})

test('the stone stays in recoil while late sections are still moving', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Inspector', { exact: true }).click()
  await page.getByRole('slider').fill('195000')
  await expect(page.getByLabel('Stone measurements')).toContainText('Recoiling')
  await page.getByRole('slider').fill('250000')
  await expect(page.getByLabel('Stone measurements')).toContainText('Settling')
})
