import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useApi } from '../lib/useApi'
import Difficulty from '../components/Difficulty'
import ErrorState from '../components/ErrorState'
import { SkeletonRows } from '../components/Loading'
import SolvedTick from '../components/SolvedTick'

export default function Problems() {
  const { data, error, reload } = useApi(() => api.problems(), [])
  const [params, setParams] = useSearchParams()
  const topic = params.get('topic') ?? ''
  const dRaw = Number(params.get('d'))
  const d = Number.isInteger(dRaw) && dRaw >= 1 && dRaw <= 5 ? dRaw : 0

  const update = (next: { topic?: string; d?: number }) => {
    const p = new URLSearchParams(params)
    const t = next.topic ?? topic
    const dd = next.d ?? d
    if (t) p.set('topic', t)
    else p.delete('topic')
    if (dd) p.set('d', String(dd))
    else p.delete('d')
    setParams(p)
  }

  let body
  if (error) {
    body = <ErrorState error={error} onRetry={reload} />
  } else if (!data) {
    body = <SkeletonRows count={6} height={44} />
  } else {
    const topics = [...new Set(data.map((p) => p.topic))]
    const shown = data.filter((p) => (!topic || p.topic === topic) && (!d || p.difficulty === d))
    body = (
      <>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Topic">
            <button type="button" className="chip" aria-pressed={!topic} onClick={() => update({ topic: '' })}>
              All
            </button>
            {topics.map((t) => (
              <button key={t} type="button" className="chip" aria-pressed={topic === t} onClick={() => update({ topic: t })}>
                {t}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Difficulty">
            <button type="button" className="chip" aria-pressed={!d} onClick={() => update({ d: 0 })}>
              Any
            </button>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={d === n} onClick={() => update({ d: n })}>
                {n}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <div className="mt-8">
            <p className="m-0 text-muted">No problems match these filters.</p>
            <button type="button" className="btn mt-3" onClick={() => setParams(new URLSearchParams())}>
              Clear filters
            </button>
          </div>
        ) : (
          <table className="mt-6 w-full border-collapse text-left">
            <thead className="sr-only">
              <tr>
                <th>Solved</th>
                <th>Title</th>
                <th>Topic</th>
                <th>Difficulty</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className="border-t border-line first:border-t-0">
                  <td className="w-8 py-3 pr-2">
                    <SolvedTick solved={p.solved} />
                  </td>
                  <td className="py-3 pr-4">
                    <Link to={`/problems/${p.id}`} className="font-semibold no-underline hover:underline">
                      {p.title}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 text-[14px] text-muted">{p.topic}</td>
                  <td className="py-3 text-right">
                    <Difficulty d={p.difficulty} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </>
    )
  }

  return (
    <div className="page">
      <h1 className="mb-6">Problems</h1>
      {body}
    </div>
  )
}
