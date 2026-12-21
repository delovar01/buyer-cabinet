import { sumKopecks } from './money'
import type { MatchedItem, Order, OrderItem, PendingItem } from './types'

export interface OrderSummary {
  matched: MatchedItem[]
  pending: PendingItem[]
  /** Сумма по подобранным позициям, посчитанная заново из строк, в копейках. */
  pricedTotalKopecks: number
  /** Расхождения между тем, что прислал сервер, и пересчётом. В учебных данных их нет. */
  issues: string[]
  /** Сроки отгрузки: какой срок и у скольких позиций, в порядке появления. */
  shippingGroups: { eta: string; count: number }[]
}

export const isMatched = (item: OrderItem): item is MatchedItem => item.status === 'matched'
export const isPending = (item: OrderItem): item is PendingItem => item.status === 'pending'

/**
 * Итог считаем сами из строк, а сумму с сервера используем как сверку.
 * Если они разошлись, показываем пересчитанную и пишем в консоль:
 * покупатель не должен видеть итог, который не сходится со строками.
 */
export function summarizeOrder(order: Order): OrderSummary {
  const matched = order.items.filter(isMatched)
  const pending = order.items.filter(isPending)
  const issues: string[] = []

  for (const item of matched) {
    const expected = item.quantity * item.unitPriceKopecks
    if (expected !== item.lineTotalKopecks) {
      issues.push(
        `Позиция ${item.id}: ${item.quantity} × ${item.unitPriceKopecks} = ${expected}, а в данных ${item.lineTotalKopecks}`,
      )
    }
  }

  const pricedTotalKopecks = sumKopecks(matched.map((i) => i.quantity * i.unitPriceKopecks))

  if (pricedTotalKopecks !== order.totalKopecks) {
    issues.push(`Итог по строкам ${pricedTotalKopecks}, а в данных ${order.totalKopecks}`)
  }
  if (matched.length !== order.processedCount) {
    issues.push(`Подобрано ${matched.length} позиций, а в данных processedCount = ${order.processedCount}`)
  }
  if (order.items.length !== order.totalCount) {
    issues.push(`Позиций ${order.items.length}, а в данных totalCount = ${order.totalCount}`)
  }

  const groups = new Map<string, number>()
  for (const item of matched) {
    if (item.shippingEta) groups.set(item.shippingEta, (groups.get(item.shippingEta) ?? 0) + 1)
  }
  const shippingGroups = [...groups].map(([eta, count]) => ({ eta, count }))

  return { matched, pending, pricedTotalKopecks, issues, shippingGroups }
}
