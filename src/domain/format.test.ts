import { describe, expect, it } from 'vitest'
import { formatEta, initials } from './format'

describe('formatEta', () => {
  it('ставит короткое тире в диапазоне дней', () => {
    expect(formatEta('2-3 рабочих дня после оплаты')).toBe('2–3 рабочих дня после оплаты')
    expect(formatEta('завтра')).toBe('завтра')
  })
})

describe('initials', () => {
  it('берёт инициалы из названия без организационной формы', () => {
    expect(initials('ООО Учебный покупатель')).toBe('УП')
    expect(initials('АО «Ромашка»')).toBe('Р')
    expect(initials('Иван Петров')).toBe('ИП')
  })
})
