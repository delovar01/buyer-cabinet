import { CornerDownRight, Search } from 'lucide-react'
import { formatEta } from '../domain/format'
import { formatKopecks } from '../domain/money'
import type { OrderSummary } from '../domain/summary'
import type { MatchedItem, Order, OrderItem, PendingItem } from '../domain/types'
import styles from './ItemsTable.module.css'
import { OrderTotals } from './OrderTotals'

interface Props {
  order: Order
  summary: OrderSummary
}

/**
 * Позиции заявки. На широком экране это таблица, на телефоне каждая строка
 * превращается в карточку (это делает CSS, разметка одна).
 * В каждой строке сверху то, что написал покупатель, под ним то, что подобрали:
 * так связь видна, даже когда названия совсем разные.
 */
export function ItemsTable({ order, summary }: Props) {
  const total = order.items.length
  const matched = summary.matched.length

  return (
    <section className={styles.card} aria-labelledby="items-title">
      <header className={styles.head}>
        <h2 id="items-title" className={styles.title}>
          Позиции заявки
        </h2>
        <p className={styles.counter}>
          Подобрано <strong className="num">{matched}</strong> из <span className="num">{total}</span>
        </p>
      </header>

      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.colNo}>
              №
            </th>
            <th scope="col">
              Ваша позиция <span aria-hidden>→</span> подобранный товар
            </th>
            <th scope="col" className={styles.colNum}>
              Кол-во
            </th>
            <th scope="col" className={styles.colNum}>
              Цена за ед.
            </th>
            <th scope="col" className={styles.colNum}>
              Сумма
            </th>
            <th scope="col" className={styles.colEta}>
              Отгрузка
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) =>
            item.status === 'matched' ? (
              <MatchedRow key={item.id} item={item} />
            ) : (
              <PendingRow
                key={item.id}
                item={item}
                queued={order.processingStatus === 'received'}
                hasTotal={matched > 0}
              />
            ),
          )}
        </tbody>
      </table>
      <OrderTotals order={order} summary={summary} />
    </section>
  )
}

function Quantity({ item }: { item: OrderItem }) {
  return (
    <td className={styles.colNum} data-label="Кол-во">
      <span>
        <span className="num">{item.quantity}</span> {item.unit}
      </span>
    </td>
  )
}

function MatchedRow({ item }: { item: MatchedItem }) {
  return (
    <tr className={styles.row} data-testid={`item-${item.id}`} data-status="matched">
      <td className={styles.colNo}>
        <span className="num">{item.id}</span>
      </td>
      <td className={styles.colName}>
        <p className={styles.client}>
          <span className={styles.tag}>Вы запросили</span>
          {item.clientName}
        </p>
        <p className={styles.supplier}>
          <CornerDownRight size={15} className={styles.link} aria-hidden />
          <span>
            <span className={styles.tagStrong}>Подобрали</span>
            <span className={styles.supplierName}>{item.supplierName}</span>
            <span className={styles.sku}>
              <span className="visually-hidden">Артикул </span>
              {item.supplierSku}
            </span>
          </span>
        </p>
      </td>
      <Quantity item={item} />
      <td className={`${styles.colNum} num`} data-label="Цена за ед.">
        {formatKopecks(item.unitPriceKopecks)}
      </td>
      <td className={`${styles.colNum} ${styles.sum} num`} data-label="Сумма">
        {/* сумму строки считаем из цены и количества, как и итог; lineTotalKopecks идёт в сверку */}
        {formatKopecks(item.quantity * item.unitPriceKopecks)}
      </td>
      <td className={styles.colEta} data-label="Отгрузка">
        {item.shippingEta ? formatEta(item.shippingEta) : <span className={styles.muted}>Уточним</span>}
      </td>
    </tr>
  )
}

interface PendingRowProps {
  item: PendingItem
  /** Заявку ещё не передали в подбор: позиция стоит в очереди, а не ищется. */
  queued: boolean
  /** Есть ли у заявки итог, из которого эту позицию надо явно исключить. */
  hasTotal: boolean
}

function PendingRow({ item, queued, hasTotal }: PendingRowProps) {
  return (
    <tr className={`${styles.row} ${styles.pending}`} data-testid={`item-${item.id}`} data-status="pending">
      <td className={styles.colNo}>
        <span className="num">{item.id}</span>
      </td>
      <td className={styles.colName}>
        <p className={styles.client}>
          <span className={styles.tag}>Вы запросили</span>
          {item.clientName}
        </p>
        <p className={styles.searching}>
          <Search size={14} aria-hidden />
          <span>{queued ? 'Ждёт подбора' : 'Ищем товар у поставщиков'}</span>
        </p>
      </td>
      <Quantity item={item} />
      <td className={`${styles.colNum} ${styles.noPrice}`} data-label="Цена за ед.">
        Цена после подбора
      </td>
      <td className={`${styles.colNum} ${styles.noPrice}`} data-label="Сумма">
        {hasTotal ? 'Не входит в итог' : 'После подбора'}
      </td>
      <td className={`${styles.colEta} ${styles.muted}`} data-label="Отгрузка">
        После подбора
      </td>
    </tr>
  )
}
