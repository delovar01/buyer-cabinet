import { Check } from 'lucide-react'
import type { StepView } from '../domain/status'
import styles from './Stepper.module.css'

const STATE_LABEL = { done: 'пройден', current: 'сейчас', upcoming: 'впереди' } as const

interface Props {
  steps: StepView[]
  /** Заказ отгружен и все позиции обработаны: последний этап рисуем галочкой, а не «в процессе». */
  finished: boolean
}

export function Stepper({ steps, finished }: Props) {
  return (
    <ol className={styles.steps} aria-label="Этапы обработки заявки">
      {steps.map((step, i) => {
        const isFinal = finished && step.state === 'current'
        return (
          <li
            key={step.id}
            className={styles.step}
            data-state={step.state}
            data-partial={step.partial || undefined}
            data-finished={isFinal || undefined}
            aria-current={step.state === 'current' ? 'step' : undefined}
          >
            <span className={styles.marker} aria-hidden>
              {step.state === 'done' || isFinal ? <Check size={14} strokeWidth={2.5} /> : i + 1}
            </span>
            <span className={styles.text}>
              <span className={styles.title}>{step.title}</span>
              <span className="visually-hidden">
                , этап {step.partial ? 'пройден частично' : STATE_LABEL[step.state]}
              </span>
              {step.note && <span className={styles.hint}>{step.note}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
