import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { api } from '../api/client'

const ScenarioListContext = createContext(null)

export function ScenarioListProvider({ children }) {
  const [scenarios, setScenarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const list = await api.listScenarios()
      setScenarios(list)
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let alive = true
    api.listScenarios()
      .then((list) => { if (alive) { setScenarios(list); setError(null) } })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [])

  const value = useMemo(() => ({ scenarios, loading, error, refresh }), [scenarios, loading, error, refresh])
  return <ScenarioListContext.Provider value={value}>{children}</ScenarioListContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useScenarioList() {
  const ctx = useContext(ScenarioListContext)
  if (!ctx) throw new Error('useScenarioList must be used inside ScenarioListProvider')
  return ctx
}
