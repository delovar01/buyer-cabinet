import { useMemo } from 'react'
import { DEMO_ORDER_NUMBER } from './api/orderApi'
import { useOrder } from './api/useOrder'
import styles from './App.module.css'
import { DemoBar } from './components/DemoBar'
import { OrderPage } from './components/OrderPage'
import { initials } from './domain/format'
import { getScenario } from './demo/scenarios'
import { useScenario } from './demo/useScenario'

export default function App() {
  const { state, retry } = useOrder(DEMO_ORDER_NUMBER)
  const [scenarioId, setScenario] = useScenario()

  const order = useMemo(
    () => (state.kind === 'ready' ? getScenario(scenarioId).apply(state.order) : null),
    [state, scenarioId],
  )

  return (
    <>
      <DemoBar value={scenarioId} onChange={setScenario} />
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <span className={styles.brand}>
            <span className={styles.logo} aria-hidden />
            Кабинет покупателя
          </span>
          {order && (
            <span className={styles.account}>
              <span className={styles.avatar} aria-hidden>
                {initials(order.payer.name)}
              </span>
              <span className={styles.accountName}>{order.payer.name}</span>
            </span>
          )}
        </div>
      </header>

      <main className={styles.main}>
        {state.kind === 'loading' && <LoadingState />}
        {state.kind === 'error' && <ErrorState message={state.message} onRetry={retry} />}
        {order && <OrderPage order={order} onReportPayment={() => setScenario('payment-check')} />}
      </main>

      <footer className={styles.footer}>
        Прототип. Все реквизиты и документы учебные, счёт не предназначен для оплаты.
      </footer>
    </>
  )
}

function LoadingState() {
  return (
    <div className={styles.loading} role="status" aria-live="polite">
      <span className="visually-hidden">Загружаем заявку</span>
      <div className={styles.skeletonTitle} />
      <div className={styles.skeletonBlock} />
      <div className={styles.skeletonBlockTall} />
    </div>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={styles.error} role="alert">
      <h1 className={styles.errorTitle}>Не получилось загрузить заявку</h1>
      <p className={styles.errorText}>Проверьте соединение и попробуйте ещё раз. Техническая причина: {message}</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        Повторить
      </button>
    </div>
  )
}
