import { describe, expect, it } from 'vitest'
import { summarizeOrder } from '../domain/summary'
import { loadOrder } from '../test/fixture'
import { DEFAULT_SCENARIO, getScenario, isScenarioId, SCENARIOS } from './scenarios'

describe('демо-сценарии', () => {
  it('по умолчанию показываются учебные данные без изменений', () => {
    const order = loadOrder()
    expect(getScenario(DEFAULT_SCENARIO).apply(order)).toEqual(order)
  })

  it.each(SCENARIOS.map((s) => [s.id]))('сценарий %s даёт непротиворечивые данные', (id) => {
    const order = getScenario(id).apply(loadOrder())
    const { moneyIssues, dataIssues } = summarizeOrder(order)
    expect([...moneyIssues, ...dataIssues]).toEqual([])
  })

  it('в сценариях после подбора итог всегда 131 786,00 ₽', () => {
    for (const id of ['matching', 'invoice', 'payment-check', 'assembling', 'shipped'] as const) {
      expect(summarizeOrder(getScenario(id).apply(loadOrder())).pricedTotalKopecks).toBe(13_178_600)
    }
  })

  it('счёт есть только начиная с этапа «счёт выставлен»', () => {
    expect(getScenario('received').apply(loadOrder()).invoice).toBeNull()
    expect(getScenario('matching').apply(loadOrder()).invoice).toBeNull()
    expect(getScenario('payment-check').apply(loadOrder()).invoice).not.toBeNull()
  })

  it('проверяет идентификатор из адреса', () => {
    expect(isScenarioId('shipped')).toBe(true)
    expect(isScenarioId('hacker')).toBe(false)
    expect(isScenarioId(null)).toBe(false)
  })
})
