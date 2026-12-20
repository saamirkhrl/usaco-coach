import { createContext, useContext } from 'react'
import type { Health } from './types'

export interface HealthState {
  health: Health | null
  offline: boolean
}

export const HealthContext = createContext<HealthState>({ health: null, offline: false })

export function useHealth(): HealthState {
  return useContext(HealthContext)
}
