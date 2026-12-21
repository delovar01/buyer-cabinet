import type { Order, PendingItem } from '../domain/types'

/**
 * Демо-сценарии. Учебные данные описывают одно состояние заявки, а интерфейс
 * нужно показать в нескольких. Каждый сценарий делает из исходной заявки то,
 * что вернул бы сервер на этом этапе. В настоящем кабинете этого слоя нет:
 * состояние приходит с сервера.
 */

export type ScenarioId = 'received' | 'matching' | 'invoice' | 'payment-check' | 'assembling' | 'shipped'

export interface Scenario {
  id: ScenarioId
  label: string
  apply: (order: Order) => Order
}

export const DEFAULT_SCENARIO: ScenarioId = 'invoice'

const nothingMatchedYet = (order: Order): Order => ({
  ...order,
  processingStatus: 'received',
  paymentStatus: 'unpaid',
  invoice: null,
  processedCount: 0,
  totalKopecks: 0,
  items: order.items.map(
    (item): PendingItem => ({
      id: item.id,
      clientName: item.clientName,
      quantity: item.quantity,
      unit: item.unit,
      status: 'pending',
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    }),
  ),
})

export const SCENARIOS: readonly Scenario[] = [
  { id: 'received', label: 'Заявка получена', apply: nothingMatchedYet },
  {
    id: 'matching',
    label: 'Идёт подбор',
    apply: (o) => ({ ...o, processingStatus: 'matching', paymentStatus: 'unpaid', invoice: null }),
  },
  // Исходные учебные данные как есть: счёт выставлен, не оплачен, одна позиция в подборе.
  { id: 'invoice', label: 'Счёт выставлен', apply: (o) => o },
  {
    id: 'payment-check',
    label: 'Оплата проверяется',
    apply: (o) => ({ ...o, processingStatus: 'invoice_issued', paymentStatus: 'pending' }),
  },
  {
    id: 'assembling',
    label: 'Оплачен, сборка',
    apply: (o) => ({ ...o, processingStatus: 'assembling', paymentStatus: 'paid' }),
  },
  {
    id: 'shipped',
    label: 'Отгружен',
    apply: (o) => ({ ...o, processingStatus: 'shipped', paymentStatus: 'paid' }),
  },
]

export function isScenarioId(value: string | null): value is ScenarioId {
  return SCENARIOS.some((s) => s.id === value)
}

export function getScenario(id: ScenarioId): Scenario {
  const scenario = SCENARIOS.find((s) => s.id === id)
  if (!scenario) throw new Error(`Неизвестный сценарий ${id}`)
  return scenario
}
