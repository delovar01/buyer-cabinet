/**
 * Модель заявки в том виде, в каком её отдаёт учётная система.
 * Поля повторяют учебный order.json один в один, чтобы прототип можно было
 * переключить на настоящий API без переписывания экранов.
 */

export type PaymentStatus = 'unpaid' | 'pending' | 'paid'

/**
 * Этап обработки заявки. Это отдельная ось от оплаты: заявка может быть
 * на этапе «счёт выставлен», а оплата при этом «не оплачен» или «проверяется».
 */
export type ProcessingStatus = 'received' | 'matching' | 'invoice_issued' | 'assembling' | 'shipped'

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
  isFictional: boolean
  note: string
}

export interface Invoice {
  number: string
  /** Имя файла в хранилище. Покупателю файл отдаём под номером счёта. */
  filename: string
  url: string
  isTraining: boolean
  note: string
}

interface ItemBase {
  id: number
  clientName: string
  quantity: number
  unit: string
}

export interface MatchedItem extends ItemBase {
  status: 'matched'
  supplierName: string
  supplierSku: string
  unitPriceKopecks: number
  lineTotalKopecks: number
  shippingEta: string | null
}

/** Позиция, под которую ещё не подобран товар: у неё нет ни цены, ни суммы, а не «ноль». */
export interface PendingItem extends ItemBase {
  status: 'pending'
  supplierName: null
  supplierSku: null
  unitPriceKopecks: null
  lineTotalKopecks: null
  shippingEta: null
}

export type OrderItem = MatchedItem | PendingItem

export interface Order {
  number: string
  /** В учебных данных поля нет, тогда этап выводится из данных (см. inferProcessingStatus). */
  processingStatus: ProcessingStatus
  paymentStatus: PaymentStatus
  processedCount: number
  totalCount: number
  currency: 'RUB'
  totalKopecks: number
  payer: Payer
  invoice: Invoice | null
  items: OrderItem[]
}
