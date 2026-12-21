import type {
  Invoice,
  MatchedItem,
  Order,
  OrderItem,
  Payer,
  PaymentStatus,
  PendingItem,
  ProcessingStatus,
} from '../domain/types'

/**
 * Проверка ответа сервера на границе приложения. Всё, что пришло по сети,
 * считается неизвестным, пока не прошло через эту функцию. Ошибка в данных
 * падает здесь с понятным сообщением, а не где-то в разметке.
 */

export class OrderDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OrderDataError'
  }
}

type Json = Record<string, unknown>

const PAYMENT_STATUSES: readonly PaymentStatus[] = ['unpaid', 'pending', 'paid']
const PROCESSING_STATUSES: readonly ProcessingStatus[] = [
  'received',
  'matching',
  'invoice_issued',
  'assembling',
  'shipped',
]

function fail(path: string, expected: string): never {
  throw new OrderDataError(`Поле ${path}: ожидалось ${expected}`)
}

function obj(value: unknown, path: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(path, 'объект')
  return value as Json
}

function str(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim() === '') fail(path, 'непустая строка')
  return value
}

function bool(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') fail(path, 'true или false')
  return value
}

function int(value: unknown, path: string, min = 0): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min) {
    fail(path, `целое число не меньше ${min}`)
  }
  return value
}

/** Количество: положительное конечное число, дробное допустимо (метры, килограммы). */
function quantity(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) fail(path, 'положительное число')
  return value
}

function oneOf<T extends string>(value: unknown, options: readonly T[], path: string): T {
  if (typeof value !== 'string' || !options.includes(value as T)) fail(path, options.join(' | '))
  return value as T
}

function parsePayer(value: unknown): Payer {
  const p = obj(value, 'payer')
  return {
    name: str(p.name, 'payer.name'),
    inn: str(p.inn, 'payer.inn'),
    kpp: str(p.kpp, 'payer.kpp'),
    address: str(p.address, 'payer.address'),
    email: str(p.email, 'payer.email'),
    isFictional: bool(p.isFictional, 'payer.isFictional'),
    note: typeof p.note === 'string' ? p.note : '',
  }
}

function parseInvoice(value: unknown): Invoice | null {
  if (value === null || value === undefined) return null
  const inv = obj(value, 'invoice')
  return {
    number: str(inv.number, 'invoice.number'),
    url: str(inv.url, 'invoice.url'),
    isTraining: bool(inv.isTraining, 'invoice.isTraining'),
    note: typeof inv.note === 'string' ? inv.note : '',
  }
}

function parseItem(value: unknown, index: number): OrderItem {
  const path = `items[${index}]`
  const it = obj(value, path)
  const base = {
    id: int(it.id, `${path}.id`, 1),
    clientName: str(it.clientName, `${path}.clientName`),
    quantity: quantity(it.quantity, `${path}.quantity`),
    unit: str(it.unit, `${path}.unit`),
  }
  const status = oneOf(it.status, ['matched', 'pending'] as const, `${path}.status`)

  if (status === 'pending') {
    const pending: PendingItem = {
      ...base,
      status,
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    }
    return pending
  }

  const matched: MatchedItem = {
    ...base,
    status,
    supplierName: str(it.supplierName, `${path}.supplierName`),
    supplierSku: str(it.supplierSku, `${path}.supplierSku`),
    unitPriceKopecks: int(it.unitPriceKopecks, `${path}.unitPriceKopecks`),
    lineTotalKopecks: int(it.lineTotalKopecks, `${path}.lineTotalKopecks`),
    shippingEta: it.shippingEta == null ? null : str(it.shippingEta, `${path}.shippingEta`),
  }
  return matched
}

/**
 * В учебном order.json нет поля с этапом обработки. Пока сервер его не отдаёт,
 * выводим этап из того, что есть: оплата, наличие счёта, подобранные позиции.
 */
export function inferProcessingStatus(
  paymentStatus: PaymentStatus,
  hasInvoice: boolean,
  matchedCount: number,
): ProcessingStatus {
  if (paymentStatus === 'paid') return 'assembling'
  if (hasInvoice) return 'invoice_issued'
  if (matchedCount > 0) return 'matching'
  return 'received'
}

/**
 * Этап и оплата должны друг другу не противоречить. Иначе страница написала бы
 * «Оплата получена» при неоплаченном счёте или «Счёт выставлен» без счёта.
 */
function checkConsistency(processing: ProcessingStatus, payment: PaymentStatus, hasInvoice: boolean): void {
  const afterInvoice = processing === 'invoice_issued' || processing === 'assembling' || processing === 'shipped'
  if (afterInvoice && !hasInvoice) {
    throw new OrderDataError(`Этап ${processing} требует выставленного счёта, а invoice пуст`)
  }
  if ((processing === 'assembling' || processing === 'shipped') && payment !== 'paid') {
    throw new OrderDataError(`Этап ${processing} возможен только после оплаты, а paymentStatus = ${payment}`)
  }
  if (hasInvoice && (processing === 'received' || processing === 'matching')) {
    throw new OrderDataError(`На этапе ${processing} счёта ещё не может быть, а invoice заполнен`)
  }
  if (!hasInvoice && payment !== 'unpaid') {
    throw new OrderDataError(`Оплата ${payment} без выставленного счёта`)
  }
}

export function parseOrder(raw: unknown): Order {
  const o = obj(raw, 'order')
  if (!Array.isArray(o.items)) fail('items', 'массив')
  const items = o.items.map(parseItem)
  const paymentStatus = oneOf(o.paymentStatus, PAYMENT_STATUSES, 'paymentStatus')
  const invoice = parseInvoice(o.invoice)
  const matchedCount = items.filter((i) => i.status === 'matched').length

  const processingStatus =
    o.processingStatus === undefined
      ? inferProcessingStatus(paymentStatus, invoice !== null, matchedCount)
      : oneOf(o.processingStatus, PROCESSING_STATUSES, 'processingStatus')

  checkConsistency(processingStatus, paymentStatus, invoice !== null)

  return {
    number: str(o.number, 'number'),
    processingStatus,
    paymentStatus,
    processedCount: int(o.processedCount, 'processedCount'),
    totalCount: int(o.totalCount, 'totalCount'),
    currency: oneOf(o.currency, ['RUB'] as const, 'currency'),
    totalKopecks: int(o.totalKopecks, 'totalKopecks'),
    payer: parsePayer(o.payer),
    invoice,
    items,
  }
}
