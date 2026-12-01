import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const screenshotWidths = [375, 768, 1440]

test('W2/W3/W4/E2E-1 partial: response plan, responsive shell and data downloads', async ({ page }, testInfo) => {
  const browserErrors: string[] = []
  page.on('pageerror', (error) => browserErrors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text())
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Coastal Flood Watch' })).toBeVisible()
  await expect(page.getByText('SYNTHETIC DEMO')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', 'Tamil Nadu Response Desk home')

  for (const width of screenshotWidths) {
    await page.setViewportSize({ width, height: 900 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.screenshot({ path: testInfo.outputPath(`viewport-${width}.png`), fullPage: true })
  }

  await page.getByRole('button', { name: 'Generate response plan' }).click()
  await expect(page.getByText('Plan generated')).toBeVisible()

  const geoJsonDownloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'GeoJSON' }).click()
  const geoJsonDownload = await geoJsonDownloadPromise
  const geoJsonPath = await geoJsonDownload.path()
  expect(geoJsonPath).not.toBeNull()
  const geoJson = JSON.parse(await readFile(geoJsonPath!, 'utf8'))
  expect(geoJson.type).toBe('FeatureCollection')
  expect(geoJson.features.length).toBeGreaterThan(0)

  const csvDownloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'CSV' }).click()
  const csvDownload = await csvDownloadPromise
  const csvPath = await csvDownload.path()
  expect(csvPath).not.toBeNull()
  const csv = await readFile(csvPath!, 'utf8')
  expect(csv.split('\n')[0]).toContain('source')
  expect(csv.trim().split('\n').slice(1).every((row) => row.endsWith('"synthetic-demo"'))).toBe(true)

  await page.screenshot({ path: testInfo.outputPath('plan-and-exports.png'), fullPage: true })
  expect(browserErrors).toEqual([])
})
