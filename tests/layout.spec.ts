import { test, expect } from '@playwright/test'
test('live desktop and narrow layouts', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.locator('.status')).toContainText('00:00:01')
  await page.screenshot({ path: info.outputPath('desktop.png') })
  await page.getByText('4×').click()
  await expect(page.locator('.status')).toContainText(/00:00:2/, { timeout: 30000 })
  await page.screenshot({ path: info.outputPath('later.png') })
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await page.screenshot({ path: info.outputPath(width + '.png'), fullPage: true })
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
  }
})
