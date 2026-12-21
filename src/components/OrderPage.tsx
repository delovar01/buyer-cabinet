import { useEffect, useMemo } from 'react'
import { resolveAssetUrl } from '../api/orderApi'
import { describeStatus } from '../domain/status'
import { summarizeOrder } from '../domain/summary'
import type { Order } from '../domain/types'
import { Chip } from './Chip'
import { InvoiceCard } from './InvoiceCard'
import { ItemsTable } from './ItemsTable'
import styles from './OrderPage.module.css'
import { PayerCard } from './PayerCard'
import { StatusPanel } from './StatusPanel'

export function OrderPage({ order }: { order: Order }) {
  const summary = useMemo(() => summarizeOrder(order), [order])
  const view = useMemo(() => describeStatus(order, summary), [order, summary])

  useEffect(() => {
    if (summary.issues.length > 0) {
      console.warn('Данные заявки не сходятся, показан пересчитанный итог:', summary.issues)
    }
  }, [summary])

  useEffect(() => {
    document.title = `Заявка № ${order.number}: ${view.headline.toLowerCase()}`
  }, [order.number, view.headline])

  const invoiceHref = order.invoice ? resolveAssetUrl(order.invoice.url) : null
  const invoiceFilename = order.invoice ? `${order.invoice.number}.pdf` : null

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.h1}>
            Заявка <span className="num">№ {order.number}</span>
          </h1>
          <p className={styles.meta}>
            {order.payer.name} · ИНН <span className="num">{order.payer.inn}</span>
          </p>
        </div>
        <dl className={styles.chips}>
          <div>
            <dt>Обработка</dt>
            <dd>
              <Chip tone={view.tone}>{view.current.title}</Chip>
            </dd>
          </div>
          <div>
            <dt>Оплата</dt>
            <dd>
              <Chip tone={view.payment.tone}>{view.payment.label}</Chip>
            </dd>
          </div>
        </dl>
      </header>

      <div className={styles.layout}>
        <div className={styles.status}>
          <StatusPanel view={view} invoiceHref={invoiceHref} invoiceFilename={invoiceFilename} />
        </div>
        <div className={styles.invoice}>
          <InvoiceCard
            order={order}
            summary={summary}
            payment={view.payment}
            invoiceHref={invoiceHref}
            invoiceFilename={invoiceFilename}
          />
        </div>
        <div className={styles.items}>
          <ItemsTable order={order} summary={summary} />
        </div>
        <div className={styles.payer}>
          <PayerCard payer={order.payer} />
        </div>
      </div>
    </div>
  )
}
