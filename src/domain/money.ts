const rub = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Все суммы в приложении хранятся в копейках целыми числами, в рубли переводим только при показе. */
export function formatKopecks(kopecks: number): string {
  if (!Number.isSafeInteger(kopecks)) {
    throw new Error(`Сумма в копейках должна быть целым числом, получено ${kopecks}`)
  }
  return rub.format(kopecks / 100)
}

export function sumKopecks(values: readonly number[]): number {
  return values.reduce((acc, value) => acc + value, 0)
}

/**
 * Сумма строки: количество × цена за единицу, округлённая до копейки.
 * Количество бывает дробным (12,5 м трубы, 3,2 кг), цена всегда в целых копейках.
 */
export function lineKopecks(quantity: number, unitPriceKopecks: number): number {
  return Math.round(quantity * unitPriceKopecks)
}
