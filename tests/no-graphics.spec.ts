import { expect, test } from '@playwright/test'

test.use({ launchOptions: { args: ['--disable-gpu', '--disable-webgl', '--disable-features=WebGPU'] } })

test('explains how to recover when graphics cannot start', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText(/WebGPU.*WebGL 2.*hardware acceleration/i)
})
