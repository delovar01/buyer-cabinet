import { Building2 } from 'lucide-react'
import type { Payer } from '../domain/types'
import styles from './SideCard.module.css'

/** Реквизиты плательщика. Стоят в карточке счёта: бухгалтерии они нужны вместе со счётом. */
export function PayerDetails({ payer }: { payer: Payer }) {
  return (
    <section className={styles.payer} aria-labelledby="payer-title">
      <h3 id="payer-title" className={styles.subtitle}>
        <Building2 size={15} aria-hidden className={styles.titleIcon} />
        Плательщик
      </h3>
      <p className={styles.payerName}>{payer.name}</p>
      <dl className={styles.details}>
        <div>
          <dt>ИНН</dt>
          <dd className="num">{payer.inn}</dd>
        </div>
        <div>
          <dt>КПП</dt>
          <dd className="num">{payer.kpp}</dd>
        </div>
        <div>
          <dt>Адрес</dt>
          <dd>{payer.address}</dd>
        </div>
        <div>
          <dt>Почта</dt>
          <dd>
            <a href={`mailto:${payer.email}`}>{payer.email}</a>
          </dd>
        </div>
      </dl>
      {payer.isFictional && <p className={styles.fine}>{payer.note || 'Вымышленные учебные реквизиты.'}</p>}
    </section>
  )
}
