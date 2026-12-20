import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useApi } from '../lib/useApi'
import ErrorState from '../components/ErrorState'
import { SkeletonRows } from '../components/Loading'

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function relativeTime(iso: string): string {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return iso
  const sec = Math.round((t - Date.now()) / 1000)
  const abs = Math.abs(sec)
  if (abs < 60) return rtf.format(sec, 'second')
  if (abs < 3600) return rtf.format(Math.round(sec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(sec / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(sec / 86400), 'day')
  if (abs < 86400 * 365) return rtf.format(Math.round(sec / (86400 * 30)), 'month')
  return rtf.format(Math.round(sec / (86400 * 365)), 'year')
}

export default function Progress() {
  const progress = useApi(() => api.progress(), [])
  const problems = useApi(() => api.problems(), [])

  const error = progress.error ?? problems.error
  let body
  if (error) {
    body = (
      <ErrorState
        error={error}
        onRetry={() => {
          progress.reload()
          problems.reload()
        }}
      />
    )
  } else if (!progress.data || !problems.data) {
    body = <SkeletonRows count={4} height={48} />
  } else {
    const pr = progress.data
    const habits = [...pr.bugHabits].sort((a, b) => b.count - a.count)
    const max = Math.max(1, ...habits.map((h) => h.count))
    const titleById = new Map(problems.data.map((p) => [p.id, p.title]))
    body = (
      <>
        <div className="flex flex-wrap gap-12">
          <div>
            <div className="text-[48px] font-semibold leading-none text-bronze">{pr.solved.length}</div>
            <div className="mt-1 text-[13px] text-muted">solved</div>
          </div>
          <div>
            <div className="text-[48px] font-semibold leading-none">{pr.attempts}</div>
            <div className="mt-1 text-[13px] text-muted">submissions</div>
          </div>
          <div>
            <div className="text-[48px] font-semibold leading-none">{pr.bugHabits.length}</div>
            <div className="mt-1 text-[13px] text-muted">bug habits</div>
          </div>
        </div>

        <section className="mt-12">
          <h2>Bug habits</h2>
          {habits.length === 0 ? (
            <p className="mt-3 text-muted">No bugs caught yet. Submit something.</p>
          ) : (
            <ul className="m-0 mt-3 list-none p-0">
              {habits.map((h) => (
                <li key={h.id} className="flex items-center gap-4 border-t border-line py-3 first:border-t-0">
                  <span className="w-[200px] shrink-0 text-[15px]">{h.label}</span>
                  <div className="h-[8px] flex-1" style={{ maxWidth: 240 }}>
                    <div className="h-full rounded-full bg-bronze" style={{ width: `${(h.count / max) * 100}%` }} />
                  </div>
                  <span className="w-6 text-[15px] font-semibold">{h.count}</span>
                  <span className="text-[13px] text-muted">last seen {relativeTime(h.lastSeen)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-12">
          <h2>Solved</h2>
          {pr.solved.length === 0 ? (
            <p className="mt-3 text-muted">
              Nothing solved yet.{' '}
              <Link to="/" className="text-bronze underline">
                Start with the first lesson
              </Link>
            </p>
          ) : (
            <ul className="m-0 mt-3 list-none p-0">
              {pr.solved.map((id) => (
                <li key={id} className="border-t border-line py-3 first:border-t-0">
                  <Link to={`/problems/${id}`} className="font-semibold no-underline hover:underline">
                    {titleById.get(id) ?? id}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </>
    )
  }

  return (
    <div className="page">
      <h1 className="mb-8">Progress</h1>
      {body}
    </div>
  )
}
