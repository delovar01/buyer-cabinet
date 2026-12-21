import { describe, expect, it } from 'vitest'
import { formatKopecks, sumKopecks } from './money'

const plain = (s: string) => s.replace(/\s/g, ' ')

describe('formatKopecks', () => {
  it('переводит копейки в рубли с двумя знаками', () => {
    expect(plain(formatKopecks(13178600))).toBe('131 786,00 ₽')
    expect(plain(formatKopecks(203800))).toBe('2 038,00 ₽')
    expect(plain(formatKopecks(5))).toBe('0,05 ₽')
  })

  it('не принимает дробные копейки', () => {
    expect(() => formatKopecks(10.5)).toThrow()
  })
})

describe('sumKopecks', () => {
  it('складывает целые копейки без потерь', () => {
    expect(sumKopecks([1, 2, 3])).toBe(6)
    expect(sumKopecks([])).toBe(0)
  })
})
