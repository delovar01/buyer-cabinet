import { describe, expect, it } from 'vitest'
import { getScenario, SCENARIOS, type ScenarioId } from '../demo/scenarios'
import { loadOrder } from '../test/fixture'
import { pluralPositions } from './format'
import { describePayment, describeStatus } from './status'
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

  it('подбор отмечен пройденным частично, пока позиция 10 не подобрана', () => {
    const matching = viewFor('invoice').steps[1]
    expect(matching?.partial).toBe(true)
    expect(matching?.note).toBe('9 из 10, позиция 10 ещё в подборе')
    expect(viewFor('invoice').steps[0]?.partial).toBe(false)
  })

  it('отгруженный заказ с неподобранной позицией не считается законченным', () => {
    const view = viewFor('shipped')
    expect(view.finished).toBe(false)
    expect(view.next).toMatch(/Позиция 10 ещё в подборе/)
    expect(view.stageTone).toBe('info')
  })

  it('из состояния «счёт выставлен» можно сообщить об оплате', () => {
    expect(viewFor('invoice').action?.canReportPayment).toBe(true)
  })

  it('значок обработки никогда не жёлтый: жёлтый цвет у оплаты и действия', () => {
    for (const s of SCENARIOS) expect(viewFor(s.id).stageTone).not.toBe('attention')
  })

  it.each(['received', 'matching', 'payment-check', 'assembling', 'shipped'] as const)(
    'в состоянии %s от покупателя ничего не требуется',
    (id) => {
      expect(viewFor(id).action).toBeNull()
    },
  )

  it('счёт оплачен, а сборка не началась: оплату больше не просим', () => {
    const order = { ...loadOrder(), paymentStatus: 'paid' as const }
    const view = describeStatus(order, summarizeOrder(order))
    expect(view.current.id).toBe('invoice_issued')
    expect(view.action).toBeNull()
    expect(view.headline).toBe('Оплата получена')
    expect(view.steps[2]?.note).toBe('Оплата получена')
  })

  it('если суммы не сходятся, оплату не просим, а просим подождать', () => {
    const order = { ...loadOrder(), totalKopecks: 13_178_500 }
    const view = describeStatus(order, summarizeOrder(order))
    expect(view.action?.title).toBe('Подождите с оплатой')
    expect(view.action?.canReportPayment).toBe(false)
  })

  it('пока оплата проверяется, этап прежний, а подпись меняется', () => {
    const view = viewFor('payment-check')
    expect(view.current.id).toBe('invoice_issued')
    expect(view.steps[2]?.note).toBe('Проверяем оплату')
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
