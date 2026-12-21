import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_SCENARIO, isScenarioId, type ScenarioId } from './scenarios'

/**
 * Сценарий хранится в адресе (?demo=matching), поэтому любое состояние
 * можно открыть прямой ссылкой, а кнопка «назад» в браузере работает.
 */
const PARAM = 'demo'

function readFromUrl(): ScenarioId {
  const value = new URLSearchParams(window.location.search).get(PARAM)
  return isScenarioId(value) ? value : DEFAULT_SCENARIO
}

export function useScenario(): [ScenarioId, (id: ScenarioId) => void] {
  const [scenario, setScenario] = useState<ScenarioId>(readFromUrl)

  useEffect(() => {
    const onPop = () => setScenario(readFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const change = useCallback((id: ScenarioId) => {
    const url = new URL(window.location.href)
    if (id === DEFAULT_SCENARIO) url.searchParams.delete(PARAM)
    else url.searchParams.set(PARAM, id)
    window.history.pushState(null, '', url)
    setScenario(id)
  }, [])

  return [scenario, change]
}
