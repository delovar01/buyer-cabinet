import { useEffect, useRef, type MouseEvent } from 'react'
import { DEFAULT_SCENARIO, SCENARIOS, type ScenarioId } from '../demo/scenarios'
import styles from './DemoBar.module.css'

interface Props {
  value: ScenarioId
  onChange: (id: ScenarioId) => void
}

/**
 * Переключатель состояний для проверяющего. Это обычные ссылки с ?demo=...,
 * поэтому любое состояние можно открыть в новой вкладке или переслать.
 */
export function DemoBar({ value, onChange }: Props) {
  const scrollerRef = useRef<HTMLElement>(null)

  // На телефоне список прокручивается вбок: держим выбранный пункт в поле зрения.
  // scrollIntoView тут не подходит, он заодно двигает всю страницу.
  // Пересчитываем после загрузки шрифта и при смене ширины: с другим шрифтом пункты шире.
  useEffect(() => {
    const center = () => {
      const scroller = scrollerRef.current
      const active = scroller?.querySelector<HTMLElement>('[aria-current="true"]')
      if (!scroller || !active) return
      scroller.scrollLeft = active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2
    }
    center()
    let alive = true
    void document.fonts?.ready.then(() => alive && center())
    window.addEventListener('resize', center)
    return () => {
      alive = false
      window.removeEventListener('resize', center)
    }
  }, [value])

  const hrefFor = (id: ScenarioId) => (id === DEFAULT_SCENARIO ? '?' : `?demo=${id}`)

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, id: ScenarioId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    onChange(id)
  }

  return (
    <div className={styles.bar}>
      <div className={styles.inner}>
        <p className={styles.caption}>
          <span className={styles.badge}>Демо</span>
          <span>Состояние заявки. В настоящем кабинете этого переключателя нет.</span>
        </p>
        <nav aria-label="Демо-сценарии" className={styles.scroller} ref={scrollerRef}>
          <ol className={styles.list}>
            {SCENARIOS.map((s, i) => (
              <li key={s.id}>
                <a
                  href={hrefFor(s.id)}
                  className={styles.option}
                  aria-current={s.id === value ? 'true' : undefined}
                  onClick={(e) => handleClick(e, s.id)}
                >
                  <span className={styles.index} aria-hidden>
                    {i + 1}
                  </span>
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </div>
  )
}
