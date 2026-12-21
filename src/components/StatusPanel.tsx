import { ArrowRight, CircleAlert, Download } from 'lucide-react'
import type { StatusView } from '../domain/status'
import { Stepper } from './Stepper'
import styles from './StatusPanel.module.css'

interface Props {
  view: StatusView
  invoiceHref: string | null
  invoiceFilename: string | null
}

/** Главный блок страницы: что происходит сейчас, нужно ли что-то от покупателя и что будет дальше. */
export function StatusPanel({ view, invoiceHref, invoiceFilename }: Props) {
  return (
    <section className={styles.panel} aria-labelledby="status-headline" data-tone={view.tone}>
      <div className={styles.body}>
        <p className={styles.overline}>Сейчас</p>
        <h2 id="status-headline" className={styles.headline}>
          {view.headline}
        </h2>
        <p className={styles.description}>{view.description}</p>

        {view.action ? (
          <div className={styles.action} role="note" aria-label="Нужно от вас">
            <CircleAlert className={styles.actionIcon} size={18} aria-hidden />
            <div className={styles.actionText}>
              <p className={styles.actionLabel}>Нужно от вас</p>
              <p className={styles.actionTitle}>{view.action.title}</p>
              <p>{view.action.text}</p>
            </div>
            {invoiceHref && invoiceFilename && (
              <a className={styles.actionButton} href={invoiceHref} download={invoiceFilename}>
                <Download size={16} aria-hidden />
                Скачать счёт
              </a>
            )}
          </div>
        ) : (
          <p className={styles.noAction}>От вас сейчас ничего не нужно.</p>
        )}

        {view.next && (
          <p className={styles.next}>
            <ArrowRight size={16} aria-hidden className={styles.nextIcon} />
            <span>
              <span className={styles.nextLabel}>Дальше: </span>
              {view.next}
            </span>
          </p>
        )}
      </div>

      <Stepper steps={view.steps} />
    </section>
  )
}
