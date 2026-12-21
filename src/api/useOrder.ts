import { useCallback, useEffect, useState } from 'react'
import type { Order } from '../domain/types'
import { fetchOrder } from './orderApi'
import { OrderDataError } from './parseOrder'

export type OrderState =
  | { kind: 'loading' }
  /** badData: сервер ответил, но данные не прошли проверку. Тогда «проверьте соединение» было бы неправдой. */
  | { kind: 'error'; message: string; badData: boolean }
  | { kind: 'ready'; order: Order }

export function useOrder(number: string): { state: OrderState; retry: () => void } {
  const [state, setState] = useState<OrderState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchOrder(number, controller.signal)
      .then((order) => setState({ kind: 'ready', order }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setState({
          kind: 'error',
          message: error instanceof Error ? error.message : String(error),
          badData: error instanceof OrderDataError,
        })
      })
    return () => controller.abort()
  }, [number, attempt])

  const retry = useCallback(() => {
    setState({ kind: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { state, retry }
}
