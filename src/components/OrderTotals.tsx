import { CircleAlert, Info } from 'lucide-react'
import { formatKopecks } from '../domain/money'
import { formatQuantity, pluralPositions } from '../domain/format'
import type { OrderSummary } from '../domain/summary'
import type { Order } from '../domain/types'
import styles from './OrderTotals.module.css'

interface Props {
  order: Order
  summary: OrderSummary
}

/**
 * Итог показываем только по позициям с ценой. Позиции без подбора перечислены
 * отдельно, и словами объяснено, почему итог ещё может вырасти. Если пересчёт
 * в браузере не сошёлся с данными сервера, сумму не подменяем, а предупреждаем.
 */
export function OrderTotals({ order, summary }: Props) {
  const { matched, pending, pricedTotalKopecks, moneyIssues } = summary

  if (matched.length === 0) {
    return (
      <div className={styles.totals}>
        <p className={styles.note}>
          <Info size={16} aria-hidden className={styles.noteIcon} />
          <span>
            Итог появится, когда подберём товары. Пока ни у одной позиции нет цены, поэтому сумму не показываем.
          </span>
        </p>
      </div>
    )
  }

  const pendingIds = pending.map((p) => p.id).join(', ')

  return (
    <div className={styles.totals} data-testid="order-totals">
      <dl className={styles.lines}>
        <div className={styles.line}>
          <dt>
            Итого по подобранным позициям
            <span className={styles.sub}>
              {matched.length} из {order.items.length}, без отдельного начисления НДС
            </span>
          </dt>
          <dd className={`${styles.total} num`} data-testid="priced-total">
            {formatKopecks(pricedTotalKopecks)}
          </dd>
        </div>
        {pending.map((item) => (
          <div className={`${styles.line} ${styles.pendingLine}`} key={item.id}>
            <dt>
              Позиция {item.id}: {item.clientName}, {formatQuantity(item.quantity)} {item.unit}
            </dt>
            <dd>цена после подбора</dd>
          </div>
        ))}
      </dl>

      {moneyIssues.length > 0 && (
        <p className={`${styles.note} ${styles.warning}`} role="alert" data-testid="totals-mismatch">
          <CircleAlert size={16} aria-hidden className={styles.noteIcon} />
          <span>
            <strong>Сумма уточняется.</strong> Цены в строках не сходятся с итогом, менеджер перепроверяет расчёт и
            пришлёт исправленный счёт. Пожалуйста, не оплачивайте счёт, пока мы не подтвердим сумму.
          </span>
        </p>
      )}

      {pending.length > 0 && (
        <p className={styles.note}>
          <Info size={16} aria-hidden className={styles.noteIcon} />
          <span>
            <strong>Итог по заявке может вырасти.</strong>{' '}
            {pending.length === 1 ? `Позицию ${pendingIds}` : `Позиции ${pendingIds}`} ещё подбираем, поэтому{' '}
            {pending.length === 1 ? 'её' : 'их'} нет в итоге
            {order.invoice ? ' и в счёте' : ''}.{' '}
            {order.invoice
              ? `Когда найдём товар, пришлём цену на согласование и отдельный счёт. Счёт ${order.invoice.number} на ${formatKopecks(pricedTotalKopecks)} при этом не изменится.`
              : `Когда найдём товар, покажем цену здесь, и итог за ${pluralPositions(order.items.length)} пересчитается.`}
          </span>
        </p>
      )}
    </div>
  )
}
