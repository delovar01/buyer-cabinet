import { describe, expect, it } from 'vitest'
import { loadOrder, rawOrder } from '../test/fixture'
import { inferProcessingStatus, OrderDataError, parseOrder } from './parseOrder'

const clone = () =>
  structuredClone(rawOrder) as Record<string, unknown> & {
    items: [Record<string, unknown>, ...Record<string, unknown>[]]
  }

describe('parseOrder', () => {
  it('принимает учебную заявку без изменений в данных', () => {
    const order = loadOrder()
    expect(order.number).toBe('853933')
    expect(order.items).toHaveLength(10)
    expect(order.payer.inn).toBe('0000000000')
    expect(order.invoice?.number).toBe('DEMO-853933')
    expect(order.paymentStatus).toBe('unpaid')
  })

  it('выводит этап «счёт выставлен», раз в данных есть счёт, а оплаты нет', () => {
    expect(loadOrder().processingStatus).toBe('invoice_issued')
  })

  it('позиция без подбора остаётся без цены, а не с нулём', () => {
    const pending = loadOrder().items.find((i) => i.id === 10)
    expect(pending?.status).toBe('pending')
    expect(pending?.unitPriceKopecks).toBeNull()
    expect(pending?.lineTotalKopecks).toBeNull()
  })

  it('берёт этап из данных, если сервер его прислал', () => {
    const data = clone()
    data.processingStatus = 'matching'
    data.invoice = null
    expect(parseOrder(data).processingStatus).toBe('matching')
  })

  it('принимает дробное количество: трубу и кабель продают метрами', () => {
    const data = clone()
    data.items[0].quantity = 12.5
    expect(parseOrder(data).items[0]?.quantity).toBe(12.5)
  })

  it.each([
    ['цена строкой', (d: ReturnType<typeof clone>) => (d.items[0].unitPriceKopecks = '2038.00')],
    ['дробные копейки', (d: ReturnType<typeof clone>) => (d.items[0].lineTotalKopecks = 1630400.5)],
    ['нет плательщика', (d: ReturnType<typeof clone>) => delete d.payer],
    ['неизвестный статус оплаты', (d: ReturnType<typeof clone>) => (d.paymentStatus = 'maybe')],
    ['подобранная позиция без товара', (d: ReturnType<typeof clone>) => (d.items[0].supplierName = null)],
    ['нулевое количество', (d: ReturnType<typeof clone>) => (d.items[0].quantity = 0)],
  ])('отклоняет битые данные: %s', (_name, spoil) => {
    const data = clone()
    spoil(data)
    expect(() => parseOrder(data)).toThrow(OrderDataError)
  })
})

describe('согласованность этапа и оплаты', () => {
  it.each([
    ['сборка без оплаты', { processingStatus: 'assembling', paymentStatus: 'unpaid' }],
    ['отгрузка без оплаты', { processingStatus: 'shipped', paymentStatus: 'pending' }],
    ['«счёт выставлен» без счёта', { processingStatus: 'invoice_issued', invoice: null }],
    ['оплата без счёта', { processingStatus: 'matching', invoice: null, paymentStatus: 'paid' }],
    ['счёт на этапе подбора', { processingStatus: 'matching' }],
    ['счёт у только что полученной заявки', { processingStatus: 'received' }],
  ])('отклоняет: %s', (_name, patch) => {
    expect(() => parseOrder({ ...clone(), ...patch })).toThrow(OrderDataError)
  })

  it('принимает согласованное состояние', () => {
    expect(parseOrder({ ...clone(), processingStatus: 'shipped', paymentStatus: 'paid' }).processingStatus).toBe(
      'shipped',
    )
  })
})

describe('inferProcessingStatus', () => {
  it.each([
    ['paid', true, 9, 'assembling'],
    ['pending', true, 9, 'invoice_issued'],
    ['unpaid', true, 9, 'invoice_issued'],
    ['unpaid', false, 9, 'matching'],
    ['unpaid', false, 0, 'received'],
  ] as const)('оплата %s, счёт %s, подобрано %i → %s', (payment, hasInvoice, matched, expected) => {
    expect(inferProcessingStatus(payment, hasInvoice, matched)).toBe(expected)
  })
})
