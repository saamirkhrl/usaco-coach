import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from './errors'

export interface UseApi<T> {
  data?: T
  error?: ApiError
  loading: boolean
  reload: () => void
}

export function useApi<T>(fn: () => Promise<T>, deps: unknown[]): UseApi<T> {
  const [state, setState] = useState<{ data?: T; error?: ApiError; loading: boolean }>({
    loading: true,
  })
  const counter = useRef(0)
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })

  const run = useCallback(() => {
    const id = ++counter.current
    setState({ loading: true })
    fnRef.current().then(
      (data) => {
        if (id === counter.current) setState({ data, loading: false })
      },
      (e: unknown) => {
        if (id !== counter.current) return
        const error = e instanceof ApiError ? e : new ApiError(0, 'NETWORK', "Can't reach the server.")
        setState({ error, loading: false })
      },
    )
  }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => run(), deps)

  return { ...state, reload: run }
}
