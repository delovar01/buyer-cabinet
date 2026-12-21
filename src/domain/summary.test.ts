import { describe, expect, it } from 'vitest'
import { loadOrder } from '../test/fixture'
import { summarizeOrder } from './summary'
import type { MatchedItem } from './types'

describe('summarizeOrder', () => {
  it('итог по подобранным позициям ровно 131 786,00 ₽ и сходится с данными', () => {
    const summary = summarizeOrder(loadOrder())
    expect(summary.pricedTotalKopecks).toBe(13_178_600)
    expect(summary.issues).toEqual([])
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

  it('группирует сроки отгрузки', () => {
    expect(summarizeOrder(loadOrder()).shippingGroups).toEqual([
      { eta: '2-3 рабочих дня после оплаты', count: 7 },
      { eta: '5-7 рабочих дней после оплаты', count: 2 },
    ])
  })

  it('замечает, если сумма строки не сходится с ценой и количеством', () => {
    const order = loadOrder()
    const first = order.items[0] as MatchedItem
    first.lineTotalKopecks += 100
    const summary = summarizeOrder(order)
    // итог считается из цены и количества, поэтому не меняется
    expect(summary.pricedTotalKopecks).toBe(13_178_600)
    expect(summary.issues[0]).toMatch(/Позиция 1/)
  })

  it('замечает, если итог с сервера не сходится со строками', () => {
    const order = { ...loadOrder(), totalKopecks: 13_178_500 }
    expect(summarizeOrder(order).issues).toHaveLength(1)
  })
})
