import type { RunResponse } from '../lib/types'

export type RunState =
  | { phase: 'idle' }
  | { phase: 'running' }
  | { phase: 'done'; result: RunResponse }
  | { phase: 'error'; message: string }

export type LeftTab = 'problem' | 'result' | 'coach'

export interface HintState {
  texts: Record<number, string>
  loadingLevel: number | null
  errorByLevel: Record<number, string>
}

export interface ChatMsg {
  role: 'user' | 'assistant'
  text: string
  /** Error turn, or the question that failed: shown but never sent as history. */
  error?: boolean
  skip?: boolean
}
