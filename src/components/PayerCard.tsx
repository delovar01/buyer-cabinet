import { Building2 } from 'lucide-react'
import type { Payer } from '../domain/types'
import styles from './SideCard.module.css'

export function PayerCard({ payer }: { payer: Payer }) {
  return (
    <section className={styles.card} aria-labelledby="payer-title">
      <header className={styles.head}>
        <h2 id="payer-title" className={styles.title}>
          <Building2 size={16} aria-hidden className={styles.titleIcon} />
          Плательщик
        </h2>
      </header>
      <div className={styles.body}>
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
      </div>
    </section>
  )
}
