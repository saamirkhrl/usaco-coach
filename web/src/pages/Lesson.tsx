import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useApi } from '../lib/useApi'
import Difficulty from '../components/Difficulty'
import ErrorState from '../components/ErrorState'
import { SkeletonText } from '../components/Loading'
import Markdown from '../components/Markdown'
import NotFound from '../components/NotFound'
import SolvedTick from '../components/SolvedTick'

export default function Lesson() {
  const { id = '' } = useParams()
  const lesson = useApi(() => api.lesson(id), [id])
  const problems = useApi(() => api.problems(), [])

  if (lesson.error?.status === 404) {
    return (
      <div className="page">
        <NotFound message="That lesson doesn't exist." />
      </div>
    )
  }

  let body
  if (lesson.error) {
    body = <ErrorState error={lesson.error} onRetry={lesson.reload} />
  } else if (!lesson.data) {
    body = (
      <>
        <div className="h-8 w-2/3 uc-skeleton" aria-hidden="true" />
        <div className="mt-6">
          <SkeletonText lines={8} />
        </div>
      </>
    )
  } else {
    const l = lesson.data
    const byId = new Map((problems.data ?? []).map((p) => [p.id, p]))
    const practice = l.problemIds.map((pid) => byId.get(pid)).filter((p) => p !== undefined)
    body = (
      <>
        <h1>{l.title}</h1>
        {l.videoUrl && (
          <video
            controls
            preload="metadata"
            src={l.videoUrl}
            className="mt-6 aspect-video w-full rounded-[10px] bg-black"
          />
        )}
        <Markdown className="mt-6">{l.bodyMd}</Markdown>
        {l.problemIds.length > 0 && (
          <section className="mt-10">
            <h2>Practice</h2>
            {problems.error ? (
              <ErrorState error={problems.error} onRetry={problems.reload} />
            ) : !problems.data ? (
              <div className="mt-3">
                <SkeletonText lines={2} />
              </div>
            ) : (
              <ul className="m-0 mt-3 list-none p-0">
                {practice.map((p) => (
                  <li key={p.id} className="flex items-center gap-4 border-t border-line py-3 first:border-t-0">
                    <SolvedTick solved={p.solved} />
                    <Link to={`/problems/${p.id}`} className="flex-1 text-[15px] font-semibold no-underline hover:underline">
                      {p.title}
                    </Link>
                    <span className="text-[14px] text-muted">{p.topic}</span>
                    <Difficulty d={p.difficulty} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </>
    )
  }

  return (
    <div className="page">
      <Link to="/" className="mb-4 inline-block text-[13px] text-muted no-underline hover:underline">
        Bronze path
      </Link>
      {body}
    </div>
  )
}
