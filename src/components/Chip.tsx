import type { ReactNode } from 'react'
import type { Tone } from '../domain/status'
import styles from './Chip.module.css'

export function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={styles.chip} data-tone={tone}>
      <span className={styles.dot} aria-hidden />
      {children}
    </span>
  )
}
