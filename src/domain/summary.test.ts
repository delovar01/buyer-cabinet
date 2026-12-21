import { describe, expect, it } from 'vitest'
import { loadOrder } from '../test/fixture'
import { summarizeOrder } from './summary'
import type { MatchedItem } from './types'

describe('summarizeOrder', () => {
  it('итог по подобранным позициям ровно 131 786,00 ₽ и сходится с данными', () => {
    const summary = summarizeOrder(loadOrder())
    expect(summary.pricedTotalKopecks).toBe(13_178_600)
    expect(summary.moneyIssues).toEqual([])
    expect(summary.dataIssues).toEqual([])
  })

  it('9 позиций подобраны, одна ждёт подбора и в итог не входит', () => {
    const summary = summarizeOrder(loadOrder())
    expect(summary.matched).toHaveLength(9)
    expect(summary.pending.map((i) => i.id)).toEqual([10])
  })

  it('каждая строка: количество × цена = сумма', () => {
    for (const item of summarizeOrder(loadOrder()).matched) {
      expect(item.quantity * item.unitPriceKopecks).toBe(item.lineTotalKopecks)
    }
  })

  it('замечает, если сумма строки не сходится с ценой и количеством', () => {
    const order = loadOrder()
    const first = order.items[0] as MatchedItem
    first.lineTotalKopecks += 100
    const summary = summarizeOrder(order)
    // показываем сумму сервера, пересчёт не меняется, расхождение попадает в денежные
    expect(summary.recalculatedKopecks).toBe(13_178_600)
    expect(summary.moneyIssues[0]).toMatch(/Позиция 1/)
  })

  it('замечает, если итог с сервера не сходится со строками', () => {
    const order = { ...loadOrder(), totalKopecks: 13_178_500 }
    const summary = summarizeOrder(order)
    expect(summary.moneyIssues).toHaveLength(1)
    // цифру не подменяем: покупатель видит то же, что в счёте, и предупреждение
    expect(summary.pricedTotalKopecks).toBe(13_178_500)
  })

  it('несовпадение счётчиков не считает денежной ошибкой', () => {
    const summary = summarizeOrder({ ...loadOrder(), processedCount: 8 })
    expect(summary.moneyIssues).toEqual([])
    expect(summary.dataIssues).toHaveLength(1)
  })

  it('дробное количество: сумма строки округляется до копейки', () => {
    const order = loadOrder()
    const first = order.items[0] as MatchedItem
    // 12,5 м по 2 038,00 ₽ = 25 475,00 ₽
    first.quantity = 12.5
    first.lineTotalKopecks = 2_547_500
    const summary = summarizeOrder({ ...order, totalKopecks: 13_178_600 - 1_630_400 + 2_547_500 })
    expect(summary.moneyIssues).toEqual([])
  })
})
