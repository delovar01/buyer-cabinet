import { lineKopecks, sumKopecks } from './money'
import type { MatchedItem, Order, OrderItem, PendingItem } from './types'

export interface OrderSummary {
  matched: MatchedItem[]
  pending: PendingItem[]
  /** Итог по подобранным позициям, который показываем покупателю: сумма с сервера, в копейках. */
  pricedTotalKopecks: number
  /** Тот же итог, пересчитанный в браузере из цены и количества. Нужен только для сверки. */
  recalculatedKopecks: number
  /**
   * Денежные расхождения между сервером и пересчётом. Если они есть, покупатель
   * видит «Сумма уточняется», и оплату страница не просит. В учебных данных их нет.
   */
  moneyIssues: string[]
  /** Несовпадения счётчиков (processedCount, totalCount): на суммы не влияют, только в консоль. */
  dataIssues: string[]
}

export const isMatched = (item: OrderItem): item is MatchedItem => item.status === 'matched'
export const isPending = (item: OrderItem): item is PendingItem => item.status === 'pending'

/**
 * Суммы, которые видит покупатель, берутся с сервера: они же стоят в счёте.
 * Браузер пересчитывает их сам и сверяет. Если что-то не сошлось, страница
 * не подменяет цифры молча, а показывает предупреждение (см. OrderTotals).
 */
export function summarizeOrder(order: Order): OrderSummary {
  const matched = order.items.filter(isMatched)
  const pending = order.items.filter(isPending)
  const moneyIssues: string[] = []
  const dataIssues: string[] = []

  for (const item of matched) {
    const expected = lineKopecks(item.quantity, item.unitPriceKopecks)
    if (expected !== item.lineTotalKopecks) {
      moneyIssues.push(
        `Позиция ${item.id}: ${item.quantity} × ${item.unitPriceKopecks} = ${expected}, а в данных ${item.lineTotalKopecks}`,
      )
    }
  }

  const recalculatedKopecks = sumKopecks(matched.map((i) => lineKopecks(i.quantity, i.unitPriceKopecks)))

  if (recalculatedKopecks !== order.totalKopecks) {
    moneyIssues.push(`Итог по строкам ${recalculatedKopecks}, а в данных ${order.totalKopecks}`)
  }
  if (matched.length !== order.processedCount) {
    dataIssues.push(`Подобрано ${matched.length} позиций, а в данных processedCount = ${order.processedCount}`)
  }
  if (order.items.length !== order.totalCount) {
    dataIssues.push(`Позиций ${order.items.length}, а в данных totalCount = ${order.totalCount}`)
  }

  return { matched, pending, pricedTotalKopecks: order.totalKopecks, recalculatedKopecks, moneyIssues, dataIssues }
}
