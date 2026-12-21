import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

// Те же тесты гоняются и по собранной версии в CI, и по живому сайту после деплоя.

const plain = (s: string | null) => (s ?? '').replace(/\s/g, ' ')

async function open(page: Page, query = '') {
  await page.goto(`./${query}`)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('853933')
}

test.describe('кабинет покупателя', () => {
  test('сверху номер заявки, статус обработки, статус оплаты и что делать', async ({ page }) => {
    await open(page)
    await expect(page.getByRole('heading', { name: 'Счёт готов, ждём оплату' })).toBeVisible()
    await expect(page.getByRole('note', { name: 'Нужно от вас' })).toContainText('Оплатите счёт')
    await expect(page.getByText('Не оплачен').first()).toBeVisible()
    await expect(page.getByRole('region', { name: 'Плательщик' })).toContainText('ООО Учебный покупатель')
    await expect(page.getByRole('region', { name: 'Плательщик' })).toContainText('0000000000')
  })

  test('итог по подобранным позициям 131 786,00 ₽', async ({ page }) => {
    await open(page)
    expect(plain(await page.getByTestId('priced-total').textContent())).toBe('131 786,00 ₽')
    await expect(page.getByText('Итог по заявке может вырасти.')).toBeVisible()
  })

  test('девять позиций подобраны, десятая в подборе и без нулевой цены', async ({ page }) => {
    await open(page)
    await expect(page.locator('[data-status="matched"]')).toHaveCount(9)
    const pending = page.getByTestId('item-10')
    await expect(pending).toHaveAttribute('data-status', 'pending')
    await expect(pending).toContainText('Тройник DN160/110 45°')
    await expect(pending).toContainText('Ищем товар у поставщиков')
    expect(plain(await pending.textContent())).not.toMatch(/0,00/)
  })

  test('в строке видно и позицию покупателя, и товар поставщика', async ({ page }) => {
    await open(page)
    const row = page.getByTestId('item-1')
    await expect(row).toContainText('Труба НПВХ для наружной канализации SN4 Ду110, 3 м')
    await expect(row).toContainText('Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм')
    await expect(row).toContainText('8 шт.')
    expect(plain(await row.textContent())).toContain('16 304,00 ₽')
    await expect(row).toContainText('2–3 рабочих дня после оплаты')
  })

  test('счёт скачивается настоящим PDF-файлом', async ({ page }) => {
    await open(page)
    const downloadPromise = page.waitForEvent('download')
    await page
      .getByTestId('invoice-card')
      .getByRole('link', { name: /Скачать счёт/ })
      .click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('DEMO-853933.pdf')
    const bytes = await readFile(await download.path())
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
    expect(bytes.length).toBeGreaterThan(10_000)
  })

  const headlines = [
    ['received', 'Заявка получена'],
    ['matching', 'Подбираем товары у поставщиков'],
    ['invoice', 'Счёт готов, ждём оплату'],
    ['payment-check', 'Проверяем оплату'],
    ['assembling', 'Оплата получена, собираем заказ'],
    ['shipped', 'Заказ отгружен'],
  ] as const

  for (const [id, headline] of headlines) {
    test(`состояние ${id} открывается по ссылке и помещается в ширину экрана`, async ({ page }) => {
      await open(page, `?demo=${id}`)
      await expect(page.locator('#status-headline')).toHaveText(headline)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }

  test('«Сообщить об оплате» переводит заявку в проверку оплаты', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Сообщить об оплате' }).click()
    await expect(page.locator('#status-headline')).toHaveText('Проверяем оплату')
    // кнопка исчезла, фокус не теряется, а встаёт на новый заголовок
    await expect(page.locator('#status-headline')).toBeFocused()
    await expect(page.getByTestId('invoice-card')).toContainText('Сумма счёта')
    await expect(page).toHaveURL(/\?demo=payment-check/)
  })

  test('подбор отмечен пройденным частично', async ({ page }) => {
    await open(page)
    await expect(page.getByRole('list', { name: 'Этапы обработки заявки' })).toContainText(
      '9 из 10, позиция 10 ещё в подборе',
    )
  })

  test('переключатель демо меняет состояние, кнопка «назад» возвращает', async ({ page }) => {
    await open(page)
    await page
      .getByRole('navigation', { name: 'Демо-сценарии' })
      .getByRole('link', { name: /Подбор товаров/ })
      .click()
    await expect(page.locator('#status-headline')).toHaveText('Подбираем товары у поставщиков')
    await expect(page).toHaveURL(/\?demo=matching/)
    await expect(page.getByTestId('invoice-card')).toContainText('Счёт выставим на подобранные позиции')
    await page.goBack()
    await expect(page.locator('#status-headline')).toHaveText('Счёт готов, ждём оплату')
  })
})
