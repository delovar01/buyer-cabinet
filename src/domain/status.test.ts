import { describe, expect, it } from 'vitest'
import { getScenario, SCENARIOS, type ScenarioId } from '../demo/scenarios'
import { loadOrder } from '../test/fixture'
import { describePayment, describeStatus, pluralPositions } from './status'
import { summarizeOrder } from './summary'

function viewFor(id: ScenarioId) {
  const order = getScenario(id).apply(loadOrder())
  return describeStatus(order, summarizeOrder(order))
}

describe('describeStatus', () => {
  it('исходные данные: счёт выставлен, от покупателя нужна оплата', () => {
    const view = viewFor('invoice')
    expect(view.current.id).toBe('invoice_issued')
    expect(view.action?.title).toBe('Оплатите счёт')
    expect(view.payment.label).toBe('Не оплачен')
    expect(view.description.replace(/\s/g, ' ')).toContain('131 786,00 ₽')
  })

  it('этапы до текущего пройдены, после него впереди', () => {
    const states = viewFor('invoice').steps.map((s) => s.state)
    expect(states).toEqual(['done', 'done', 'current', 'upcoming', 'upcoming'])
  })

  it.each(['received', 'matching', 'payment-check', 'assembling', 'shipped'] as const)(
    'в состоянии %s от покупателя ничего не требуется',
    (id) => {
      expect(viewFor(id).action).toBeNull()
    },
  )

  it('пока оплата проверяется, этап прежний, а подпись меняется', () => {
    const view = viewFor('payment-check')
    expect(view.current.id).toBe('invoice_issued')
    expect(view.steps[2].hint).toBe('Проверяем оплату')
    expect(view.payment.label).toBe('Оплата проверяется')
  })

  it('у каждого сценария свой заголовок', () => {
    const headlines = SCENARIOS.map((s) => viewFor(s.id).headline)
    expect(new Set(headlines).size).toBe(SCENARIOS.length)
  })
})

describe('describePayment', () => {
  it('без счёта не пишет «не оплачен»', () => {
    expect(describePayment('unpaid', false).label).toBe('Счёта пока нет')
    expect(describePayment('unpaid', true).label).toBe('Не оплачен')
    expect(describePayment('paid', true).tone).toBe('success')
  })
})

describe('pluralPositions', () => {
  it.each([
    [1, 'позиция'],
    [2, 'позиции'],
    [5, 'позиций'],
    [9, 'позиций'],
    [11, 'позиций'],
    [21, 'позиция'],
    [22, 'позиции'],
  ])('%i → %s', (n, word) => {
    expect(pluralPositions(n)).toBe(`${n} ${word}`)
  })
})
