import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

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
    expect(changedOutsideDrop(await capture())).toBeLessThan(10)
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
    expect(changedOutsideDrop(await capture())).toBeLessThan(10)
    for (let step = 0; step < 3; step++) await button('Step forward').click()
    expect(changedOutsideDrop(await capture())).toBeGreaterThan(40)
    await button('Jump to contact').click()
    await page.getByLabel('Step size').selectOption('10000')
    await button('Step forward').click()
    expect(changedOutsideDrop(await capture())).toBeGreaterThan(40)
  })
}
