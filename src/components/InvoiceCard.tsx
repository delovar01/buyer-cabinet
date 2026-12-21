import { Download, ExternalLink, FileText } from 'lucide-react'
import { pluralPositions } from '../domain/format'
import { formatKopecks } from '../domain/money'
import type { PaymentView } from '../domain/status'
import type { OrderSummary } from '../domain/summary'
import type { Order, PaymentStatus } from '../domain/types'
import { Chip } from './Chip'
import { PayerDetails } from './PayerDetails'
import styles from './SideCard.module.css'

interface Props {
  order: Order
  summary: OrderSummary
  payment: PaymentView
  invoiceHref: string | null
  invoiceFilename: string | null
}

const AMOUNT_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'К оплате',
  // покупатель уже заплатил: «К оплате» и яркая кнопка подталкивали бы заплатить второй раз
  pending: 'Сумма счёта',
  paid: 'Оплачено',
}

/**
 * Счёт и реквизиты плательщика в одной карточке: бухгалтерии они нужны вместе,
 * и на телефоне карточка стоит сразу под статусом.
 */
export function InvoiceCard({ order, summary, payment, invoiceHref, invoiceFilename }: Props) {
  const { invoice } = order
  const matched = summary.matched.length
  const total = order.items.length

  return (
    <section className={styles.card} aria-labelledby="invoice-title" data-testid="invoice-card">
      <header className={styles.head}>
        <h2 id="invoice-title" className={styles.title}>
          <FileText size={16} aria-hidden className={styles.titleIcon} />
          {invoice ? `Счёт ${invoice.number}` : 'Счёт'}
        </h2>
        <Chip tone={payment.tone}>{payment.label}</Chip>
      </header>

      <div className={styles.body}>
        {invoice && invoiceHref && invoiceFilename ? (
          <>
            <div>
              <p className={styles.label}>{AMOUNT_LABEL[order.paymentStatus]}</p>
              <p className={`${styles.amount} num`}>{formatKopecks(summary.pricedTotalKopecks)}</p>
              <p className={styles.muted}>
                {pluralPositions(matched)} из {total}
                {summary.pending.length > 0 && ', остальные войдут в отдельный счёт после подбора'}
              </p>
            </div>
            <div className={styles.actions}>
              <a
                className={order.paymentStatus === 'unpaid' ? styles.primary : styles.secondaryWide}
                href={invoiceHref}
                download={invoiceFilename}
              >
                <Download size={16} aria-hidden />
                Скачать счёт, PDF
              </a>
              <a className={styles.secondary} href={invoiceHref} target="_blank" rel="noreferrer">
                <ExternalLink size={14} aria-hidden />
                Открыть в браузере
              </a>
            </div>
            {invoice.isTraining && (
              <p className={styles.fine}>{invoice.note || 'Учебный счёт. Не для реальных платежей.'}</p>
            )}
          </>
        ) : (
          <>
            {matched > 0 && (
              <div>
                <p className={styles.label}>Предварительно</p>
                <p className={`${styles.amount} num`}>{formatKopecks(summary.pricedTotalKopecks)}</p>
                <p className={styles.muted}>
                  За {pluralPositions(matched)} из {total}, которые уже подобрали
                </p>
              </div>
            )}
            <p className={styles.placeholder}>
              {matched > 0
                ? 'Счёт выставим на подобранные позиции. Он появится здесь, и его можно будет скачать.'
                : 'Счёт появится здесь после подбора товаров.'}
            </p>
          </>
        )}
      </div>

      <PayerDetails payer={order.payer} />
    </section>
  )
}
