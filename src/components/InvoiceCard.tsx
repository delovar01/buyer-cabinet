import { Download, ExternalLink, FileText } from 'lucide-react'
import { formatKopecks } from '../domain/money'
import type { PaymentView } from '../domain/status'
import type { OrderSummary } from '../domain/summary'
import type { Order } from '../domain/types'
import { Chip } from './Chip'
import styles from './SideCard.module.css'

interface Props {
  order: Order
  summary: OrderSummary
  payment: PaymentView
  invoiceHref: string | null
  invoiceFilename: string | null
}

export function InvoiceCard({ order, summary, payment, invoiceHref, invoiceFilename }: Props) {
  const { invoice } = order
  const hasPrices = summary.matched.length > 0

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
              <p className={styles.label}>{order.paymentStatus === 'paid' ? 'Оплачено' : 'К оплате'}</p>
              <p className={`${styles.amount} num`}>{formatKopecks(summary.pricedTotalKopecks)}</p>
              <p className={styles.muted}>
                За {summary.matched.length} из {order.items.length} позиций
                {summary.pending.length > 0 && ', остальные войдут в отдельный счёт после подбора'}
              </p>
            </div>
            <div className={styles.actions}>
              <a className={styles.primary} href={invoiceHref} download={invoiceFilename}>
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
            {hasPrices && (
              <div>
                <p className={styles.label}>Предварительно</p>
                <p className={`${styles.amount} num`}>{formatKopecks(summary.pricedTotalKopecks)}</p>
                <p className={styles.muted}>
                  За {summary.matched.length} из {order.items.length} подобранных позиций
                </p>
              </div>
            )}
            <p className={styles.placeholder}>
              {hasPrices
                ? 'Счёт выставим на подобранные позиции. Он появится здесь, и его можно будет скачать.'
                : 'Счёт появится здесь после подбора товаров.'}
            </p>
          </>
        )}
      </div>
    </section>
  )
}
