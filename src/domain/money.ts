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
