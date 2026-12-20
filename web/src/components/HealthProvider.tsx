import { useEffect, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import { HealthContext, type HealthState } from '../lib/healthContext'

// Health is fetched once at app start, and again every 15 s while it is failing.
export default function HealthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HealthState>({ health: null, offline: false })

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const check = () => {
      api.health().then(
        (health) => {
          if (!cancelled) setState({ health, offline: false })
        },
        () => {
          if (cancelled) return
          setState({ health: null, offline: true })
          timer = setTimeout(check, 15000)
        },
      )
    }
    check()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [])

  return <HealthContext.Provider value={state}>{children}</HealthContext.Provider>
}
