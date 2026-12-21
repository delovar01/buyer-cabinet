import { formatKopecks } from './money'
import type { OrderSummary } from './summary'
import type { Order, PaymentStatus, ProcessingStatus } from './types'

/**
 * Статусы глазами покупателя. Внутри у менеджеров этапов больше
 * (проверка, запрос поставщикам, согласование цен), но покупателю важно
 * пять вещей: приняли ли заявку, нашли ли товары, сколько платить,
 * собирают ли заказ и когда он уедет. Оплата идёт отдельной осью.
 */

export type Tone = 'neutral' | 'info' | 'attention' | 'success'
export type StepState = 'done' | 'current' | 'upcoming'

export interface Stage {
  id: ProcessingStatus
  title: string
  /** Кто сейчас действует на этом этапе: мы или покупатель. */
  hint: string
}

export const STAGES: readonly Stage[] = [
  { id: 'received', title: 'Заявка получена', hint: 'Проверяем список позиций' },
  { id: 'matching', title: 'Подбор товаров', hint: 'Ищем товары у поставщиков' },
  { id: 'invoice_issued', title: 'Счёт выставлен', hint: 'Ждём оплату' },
  { id: 'assembling', title: 'Сборка заказа', hint: 'Комплектуем на складе' },
  { id: 'shipped', title: 'Отгружен', hint: 'Передан в доставку' },
]

export interface StepView extends Stage {
  state: StepState
}

export interface BuyerAction {
  title: string
  text: string
}

export interface StatusView {
  steps: StepView[]
  current: Stage
  tone: Tone
  headline: string
  description: string
  /** Что нужно сделать покупателю. null, если сейчас ход за нами. */
  action: BuyerAction | null
  next: string | null
  payment: PaymentView
}

export interface PaymentView {
  label: string
  tone: Tone
}

export function stageIndex(status: ProcessingStatus): number {
  return STAGES.findIndex((s) => s.id === status)
}

export function describePayment(status: PaymentStatus, hasInvoice: boolean): PaymentView {
  if (status === 'paid') return { label: 'Оплачен', tone: 'success' }
  if (status === 'pending') return { label: 'Оплата проверяется', tone: 'info' }
  if (!hasInvoice) return { label: 'Счёта пока нет', tone: 'neutral' }
  return { label: 'Не оплачен', tone: 'attention' }
}

export function pluralPositions(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  // неразрывный пробел, чтобы число не отрывалось от слова при переносе
  if (mod10 === 1 && mod100 !== 11) return `${n} позиция`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} позиции`
  return `${n} позиций`
}


export function describeStatus(order: Order, summary: OrderSummary): StatusView {
  const index = stageIndex(order.processingStatus)
  // Пока оплата проверяется, этап тот же, но подпись должна говорить правду.
  const paymentInReview = order.processingStatus === 'invoice_issued' && order.paymentStatus === 'pending'
  const steps: StepView[] = STAGES.map((stage, i) => ({
    ...stage,
    hint: paymentInReview && i === index ? 'Проверяем оплату' : stage.hint,
    state: i < index ? 'done' : i === index ? 'current' : 'upcoming',
  }))
  const payment = describePayment(order.paymentStatus, order.invoice !== null)
  const matched = summary.matched.length
  const total = order.items.length
  const sum = formatKopecks(summary.pricedTotalKopecks)
  const invoiceNo = order.invoice?.number ?? ''

  const base = { steps, current: STAGES[index], payment }

  switch (order.processingStatus) {
    case 'received':
      return {
        ...base,
        tone: 'info',
        headline: 'Заявка получена',
        description: `Менеджер проверяет список из ${pluralPositions(total)} и передаёт его в подбор. Цены появятся по мере подбора.`,
        action: null,
        next: 'Подберём товары у поставщиков и покажем цену по каждой позиции.',
      }
    case 'matching':
      return {
        ...base,
        tone: 'info',
        headline: 'Подбираем товары у поставщиков',
        description: `Подобрано ${matched} из ${total}. Цены по подобранным позициям уже видны ниже, они попадут в счёт.`,
        action: null,
        next: 'Выставим счёт на подобранные позиции, он появится на этой странице.',
      }
    case 'invoice_issued':
      if (order.paymentStatus === 'pending') {
        return {
          ...base,
          tone: 'info',
          headline: 'Проверяем оплату',
          description: `Платёж по счёту ${invoiceNo} на ${sum} поступил в обработку. Ждём подтверждения от банка.`,
          action: null,
          next: 'Как только банк подтвердит оплату, начнём собирать заказ.',
        }
      }
      return {
        ...base,
        tone: 'attention',
        headline: 'Счёт готов, ждём оплату',
        description: `Выставили счёт ${invoiceNo} на ${pluralPositions(matched)} на сумму ${sum}.`,
        action: {
          title: 'Оплатите счёт',
          text: 'Скачайте счёт и передайте его в бухгалтерию. Сборку начнём, когда оплата поступит.',
        },
        next: 'После оплаты соберём заказ и сообщим об отгрузке.',
      }
    case 'assembling':
      return {
        ...base,
        tone: 'info',
        headline: 'Оплата получена, собираем заказ',
        description: `Комплектуем ${pluralPositions(matched)} по счёту ${invoiceNo}. Сроки отгрузки считаются от даты оплаты.`,
        action: null,
        next: 'Сообщим, когда заказ будет отгружен.',
      }
    case 'shipped':
      return {
        ...base,
        tone: 'success',
        headline: 'Заказ отгружен',
        description: `${pluralPositions(matched)} по счёту ${invoiceNo} переданы в доставку.`,
        action: null,
        next: null,
      }
  }
}
