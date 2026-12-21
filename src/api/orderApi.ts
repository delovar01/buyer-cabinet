import type { Order } from '../domain/types'
import { parseOrder } from './parseOrder'

/**
 * Единственное место, которое знает, откуда берутся данные.
 * Сейчас это статический JSON рядом с сайтом. Для настоящего API достаточно
 * задать VITE_API_BASE (например, https://api.example.ru/v1/) при сборке:
 * экраны и тесты при этом не меняются.
 */

const API_BASE: string = import.meta.env.VITE_API_BASE ?? `${import.meta.env.BASE_URL}api/`

export const DEMO_ORDER_NUMBER = '853933'

export async function fetchOrder(number: string, signal?: AbortSignal): Promise<Order> {
  const response = await fetch(`${API_BASE}orders/${encodeURIComponent(number)}.json`, {
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`Сервер ответил ${response.status}`)
  }
  return parseOrder(await response.json())
}

/** Ссылки из данных вида /materials/x.pdf привязываем к базовому пути сайта. */
export function resolveAssetUrl(url: string): string {
  if (/^https?:\/\//.test(url)) return url
  return `${import.meta.env.BASE_URL}${url.replace(/^\/+/, '')}`
}
