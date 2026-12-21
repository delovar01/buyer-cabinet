import { expect, test } from '@playwright/test'

test('страница заявки открывается', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('853933')
})
