import type { ApiError } from '../lib/errors'

export default function ErrorState({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const title = error.code === 'NETWORK' ? "Can't reach the server." : error.message
  return (
    <div className="py-8" role="alert">
      <p className="m-0 text-[14px] font-semibold text-fail">{title}</p>
      <p className="m-0 mt-1 text-[13px] text-muted">{error.code}</p>
      <button type="button" className="btn mt-4" onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}
