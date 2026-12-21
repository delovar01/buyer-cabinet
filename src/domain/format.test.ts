import { describe, expect, it } from 'vitest'
import { formatEta } from './format'

describe('formatEta', () => {
  it('ставит короткое тире в диапазоне дней', () => {
    expect(formatEta('2-3 рабочих дня после оплаты')).toBe('2–3 рабочих дня после оплаты')
    expect(formatEta('завтра')).toBe('завтра')
  })
})
