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

  // После «Сообщить об оплате» блок «Сейчас» меняется, а кнопка исчезает.
  // Фокус переводим на новый заголовок, чтобы клавиатура и читалка не потеряли место.
  const reportPayment = () => {
    setScenario('payment-check')
    requestAnimationFrame(() => document.getElementById('status-headline')?.focus())
  }

  return (
    <>
      <a className={styles.skip} href="#main">
        Перейти к заявке
      </a>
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

      <main className={styles.main} id="main" tabIndex={-1}>
        {state.kind === 'loading' && <LoadingState />}
        {state.kind === 'error' && <ErrorState message={state.message} badData={state.badData} onRetry={retry} />}
        {order && <OrderPage order={order} onReportPayment={reportPayment} />}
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

function ErrorState({ message, badData, onRetry }: { message: string; badData: boolean; onRetry: () => void }) {
  return (
    <div className={styles.error} role="alert">
      <h1 className={styles.errorTitle}>Не получилось загрузить заявку</h1>
      <p className={styles.errorText}>
        {badData
          ? 'Данные заявки пришли с ошибкой, мы уже разбираемся. Попробуйте открыть страницу позже.'
          : 'Проверьте соединение и попробуйте ещё раз.'}{' '}
        Техническая причина: {message}
      </p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        Повторить
      </button>
    </div>
  )
}
