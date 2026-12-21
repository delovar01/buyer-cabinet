import raw from '../../public/api/orders/853933.json'
import { parseOrder } from '../api/parseOrder'
import type { Order } from '../domain/types'

/** Учебная заявка в том виде, в каком её отдаёт «сервер». */
export const rawOrder: unknown = raw

export function loadOrder(): Order {
  return parseOrder(structuredClone(raw))
}
