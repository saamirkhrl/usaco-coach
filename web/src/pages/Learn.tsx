import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useApi } from '../lib/useApi'
import ErrorState from '../components/ErrorState'
import { SkeletonRows } from '../components/Loading'
import SolvedTick from '../components/SolvedTick'

export default function Learn() {
  const lessons = useApi(() => api.lessons(), [])
  const problems = useApi(() => api.problems(), [])

  const error = lessons.error ?? problems.error
  const reload = () => {
    lessons.reload()
    problems.reload()
  }

  let body
  if (error) {
    body = <ErrorState error={error} onRetry={reload} />
  } else if (!lessons.data || !problems.data) {
    body = <SkeletonRows count={4} height={96} />
  } else if (lessons.data.length === 0) {
    body = <p className="text-muted">No lessons yet.</p>
  } else {
    const byId = new Map(problems.data.map((p) => [p.id, p]))
    const sorted = [...lessons.data].sort((a, b) => a.order - b.order)
    body = (
      <ol className="m-0 list-none p-0">
        {sorted.map((l) => (
          <li key={l.id} className="flex gap-5 border-t border-line py-5 first:border-t-0">
            <span className="w-9 shrink-0 text-[28px] font-semibold leading-none text-faint">{l.order}</span>
            <div className="min-w-0 flex-1">
              <h2>
                <Link to={`/lessons/${l.id}`} className="no-underline hover:underline">
                  {l.title}
                </Link>
              </h2>
              <p className="m-0 mt-1 truncate text-[15px] text-muted">{l.summary}</p>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                {l.problemIds.map((pid) => {
                  const p = byId.get(pid)
                  if (!p) return null
                  return (
                    <Link key={pid} to={`/problems/${pid}`} className="flex items-center gap-2 text-[14px] no-underline hover:underline">
                      <SolvedTick solved={p.solved} />
                      {p.title}
                    </Link>
                  )
                })}
              </div>
            </div>
          </li>
        ))}
      </ol>
    )
  }

  const total = problems.data?.length ?? 0
  const solved = problems.data?.filter((p) => p.solved).length ?? 0

  return (
    <div className="page">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1>Bronze path</h1>
        {problems.data && (
          <div className="flex items-center gap-3 text-[14px] text-muted">
            <span>
              {solved} of {total} solved
            </span>
            <div className="h-[6px] w-[160px] rounded-full bg-bronze-soft" role="presentation">
              <div
                className="h-full rounded-full bg-bronze"
                style={{ width: total ? `${(solved / total) * 100}%` : '0%' }}
              />
            </div>
          </div>
        )}
      </div>
      {body}
    </div>
  )
}
