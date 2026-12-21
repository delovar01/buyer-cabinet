import { Check } from 'lucide-react'
import type { StepView } from '../domain/status'
import styles from './Stepper.module.css'

const STATE_LABEL = { done: 'пройден', current: 'сейчас', upcoming: 'впереди' } as const

export function Stepper({ steps }: { steps: StepView[] }) {
  return (
    <ol className={styles.steps} aria-label="Этапы обработки заявки">
      {steps.map((step, i) => {
        // Последний этап, если до него дошли, это не «в процессе», а «готово».
        const finished = step.state === 'current' && i === steps.length - 1
        return (
          <li
            key={step.id}
            className={styles.step}
            data-state={step.state}
            data-finished={finished || undefined}
            aria-current={step.state === 'current' ? 'step' : undefined}
          >
            <span className={styles.marker} aria-hidden>
              {step.state === 'done' || finished ? <Check size={14} strokeWidth={2.5} /> : i + 1}
            </span>
            <span className={styles.text}>
              <span className={styles.title}>{step.title}</span>
              <span className="visually-hidden">, этап {STATE_LABEL[step.state]}</span>
              {step.state === 'current' && <span className={styles.hint}>{step.hint}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
