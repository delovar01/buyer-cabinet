import { pluralPositions } from './format'
import { formatKopecks } from './money'
import type { OrderSummary } from './summary'
import type { Order, PaymentStatus, ProcessingStatus } from './types'

/**
 * Статусы глазами покупателя. У менеджеров внутри этапов больше
 * (проверка, запросы поставщикам, согласование цен), а покупатель хочет знать
 * другое: приняли ли заявку, нашли ли товары, сколько платить, собирают ли
 * заказ и уехал ли он. Оплата идёт отдельной осью.
 */

export type Tone = 'neutral' | 'info' | 'attention' | 'success'
export type StepState = 'done' | 'current' | 'upcoming'

export interface Stage {
  id: ProcessingStatus
  title: string
  /** Что происходит, пока заявка на этом этапе. */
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
  /**
   * Этап пройден, но не целиком: например, счёт выставили на 9 позиций,
   * а десятую ещё ищут. Такой этап рисуем иначе и подписываем.
   */
  partial: boolean
  /** Подпись под этапом. У текущего это hint, у частично пройденного пояснение. */
  note: string | null
}

export interface BuyerAction {
  title: string
  text: string
  /**
   * Действие про оплату: рядом кнопки «Скачать счёт» и «Сообщить об оплате»
   * (вторая переводит заявку в «Оплата проверяется»). false, когда платить сейчас не нужно.
   */
  canReportPayment: boolean
}

export interface StatusView {
  steps: StepView[]
  current: Stage
  /** Цвет значка «Обработка» в шапке. Жёлтый цвет отдан оплате, тут его нет. */
  stageTone: Tone
  headline: string
  description: string
  /** Что нужно сделать покупателю. null, если сейчас ход за нами. */
  action: BuyerAction | null
  next: string | null
  payment: PaymentView
  /** Все позиции обработаны и заказ отгружен: процесс закончен. */
  finished: boolean
}

export interface PaymentView {
  label: string
  tone: Tone
}

function stageIndex(status: ProcessingStatus): number {
  const index = STAGES.findIndex((s) => s.id === status)
  if (index === -1) throw new Error(`Неизвестный этап ${status}`)
  return index
}

export function describePayment(status: PaymentStatus, hasInvoice: boolean): PaymentView {
  if (status === 'paid') return { label: 'Оплачен', tone: 'success' }
  if (status === 'pending') return { label: 'Оплата проверяется', tone: 'info' }
  if (!hasInvoice) return { label: 'Счёта пока нет', tone: 'neutral' }
  return { label: 'Не оплачен', tone: 'attention' }
}

export function describeStatus(order: Order, summary: OrderSummary): StatusView {
  const index = stageIndex(order.processingStatus)
  const matchingIndex = stageIndex('matching')
  const matched = summary.matched.length
  const total = order.items.length
  const pendingIds = summary.pending.map((p) => p.id)
  const pendingLabel = pendingIds.length === 1 ? `позиция ${pendingIds[0]}` : `позиции ${pendingIds.join(', ')}`
  const finished = order.processingStatus === 'shipped' && pendingIds.length === 0
  // Пока оплата проверяется, этап тот же, но подпись должна говорить правду.
  const atInvoice = order.processingStatus === 'invoice_issued'
  const paymentInReview = atInvoice && order.paymentStatus === 'pending'
  // Деньги пришли, а склад заказ ещё не взял: обычное дело на настоящем API.
  const paidAwaitingAssembly = atInvoice && order.paymentStatus === 'paid'

  const steps: StepView[] = STAGES.map((stage, i) => {
    const state: StepState = i < index ? 'done' : i === index ? 'current' : 'upcoming'
    const partial = i === matchingIndex && state === 'done' && pendingIds.length > 0
    let note: string | null = null
    if (state === 'current') {
      note = paymentInReview ? 'Проверяем оплату' : paidAwaitingAssembly ? 'Оплата получена' : stage.hint
    }
    if (partial) note = `${matched} из ${total}, ${pendingLabel} ещё в подборе`
    return { ...stage, state, partial, note }
  })

  const payment = describePayment(order.paymentStatus, order.invoice !== null)
  const sum = formatKopecks(summary.pricedTotalKopecks)
  const invoiceNo = order.invoice?.number ?? ''
  // Хвост про неподобранные позиции: пока он есть, процесс не закончен ни на каком этапе.
  const pendingTail =
    pendingIds.length > 0
      ? ` ${pendingLabel.charAt(0).toUpperCase()}${pendingLabel.slice(1)} ещё в подборе: цену и отдельный счёт пришлём сюда.`
      : ''

  const base = {
    steps,
    current: STAGES[index] as Stage,
    payment,
    finished,
    stageTone: (finished ? 'success' : 'info') as Tone,
  }

  switch (order.processingStatus) {
    case 'received':
      return {
        ...base,
        headline: 'Заявка получена',
        description: `Менеджер проверяет список из ${pluralPositions(total)} и передаёт его в подбор. Цены появятся по мере подбора.`,
        action: null,
        next: 'Подберём товары у поставщиков и покажем цену по каждой позиции.',
      }
    case 'matching':
      return {
        ...base,
        headline: 'Подбираем товары у поставщиков',
        description: `Подобрано ${matched} из ${total}. Цены по подобранным позициям уже видны ниже, они попадут в счёт.`,
        action: null,
        next: 'Выставим счёт на подобранные позиции, он появится на этой странице.',
      }
    case 'invoice_issued':
      if (order.paymentStatus === 'pending') {
        return {
          ...base,
          headline: 'Проверяем оплату',
          description: `Вы сообщили об оплате счёта ${invoiceNo} на ${sum}. Ждём, когда деньги поступят на наш расчётный счёт.`,
          action: null,
          next: 'Как только платёж зачислят, начнём собирать заказ. Платить повторно не нужно.',
        }
      }
      if (paidAwaitingAssembly) {
        return {
          ...base,
          headline: 'Оплата получена',
          description: `Счёт ${invoiceNo} на ${sum} оплачен. Передаём заказ на склад.`,
          action: null,
          next: `Начнём собирать заказ и сообщим об отгрузке.${pendingTail}`,
        }
      }
      if (summary.moneyIssues.length > 0) {
        // Сумма под вопросом: просить оплату нельзя, иначе бухгалтерия заплатит не ту цифру.
        return {
          ...base,
          headline: 'Уточняем сумму счёта',
          description: `Цены в счёте ${invoiceNo} не сошлись с итогом, менеджер перепроверяет расчёт.`,
          action: {
            title: 'Подождите с оплатой',
            text: 'Пришлём исправленный счёт сюда же. Если уже оплатили, ничего не делайте, разницу учтём.',
            canReportPayment: false,
          },
          next: `После проверки обновим счёт и сумму на этой странице.${pendingTail}`,
        }
      }
      return {
        ...base,
        headline: 'Счёт готов, ждём оплату',
        description: `Счёт ${invoiceNo}: ${pluralPositions(matched)} на ${sum}.`,
        action: {
          title: 'Оплатите счёт',
          text: 'Скачайте счёт и передайте его в бухгалтерию. Когда оплатите, сообщите нам, чтобы мы быстрее нашли платёж.',
          canReportPayment: true,
        },
        next: `После оплаты соберём заказ и сообщим об отгрузке.${pendingTail}`,
      }
    case 'assembling':
      return {
        ...base,
        headline: 'Оплата получена, собираем заказ',
        description: `Комплектуем ${pluralPositions(matched)} по счёту ${invoiceNo}. Сроки отгрузки считаются от даты оплаты.`,
        action: null,
        next: `Сообщим, когда заказ будет отгружен.${pendingTail}`,
      }
    case 'shipped':
      return {
        ...base,
        headline: 'Заказ отгружен',
        description: `${pluralPositions(matched)} по счёту ${invoiceNo} переданы в доставку.`,
        action: null,
        next: pendingTail ? pendingTail.trim() : null,
      }
  }
}
