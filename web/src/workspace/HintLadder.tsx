import Markdown from '../components/Markdown'
import type { HintState } from './types'

const STEPS: { level: 1 | 2 | 3; name: string }[] = [
  { level: 1, name: 'A nudge' },
  { level: 2, name: 'First steps' },
  { level: 3, name: 'Full answer' },
]

interface Props {
  hints: HintState
  onShow: (level: 1 | 2 | 3) => void
}

export default function HintLadder({ hints, onShow }: Props) {
  let next = 1
  while (hints.texts[next] !== undefined) next++
  const busy = hints.loadingLevel !== null

  return (
    <section className="mt-8">
      <h3>Hints</h3>
      <ol className="m-0 mt-3 list-none p-0">
        {STEPS.map((s) => {
          const text = hints.texts[s.level]
          const loading = hints.loadingLevel === s.level
          const err = hints.errorByLevel[s.level]
          const isNext = s.level === next
          return (
            <li key={s.level} className="flex gap-3 border-t border-line py-3 first:border-t-0">
              <span
                className={`mt-[1px] inline-flex size-[22px] shrink-0 items-center justify-center rounded-full border text-[12px] font-semibold ${
                  text !== undefined ? 'border-ink bg-ink text-white' : 'border-line text-muted'
                }`}
              >
                {s.level}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex min-h-[28px] items-center justify-between gap-3">
                  <span className="text-[14px] font-semibold">{s.name}</span>
                  {text === undefined && isNext && !loading && (
                    <button type="button" className="btn btn-sm" disabled={busy} onClick={() => onShow(s.level)}>
                      Show
                    </button>
                  )}
                  {text === undefined && loading && <span className="text-[13px] text-muted">Loading...</span>}
                  {text === undefined && !isNext && (
                    <span className="text-[13px] text-muted">Opens after hint {s.level - 1}</span>
                  )}
                </div>
                {text !== undefined && (
                  <div className="uc-expand mt-1">
                    <Markdown>{text}</Markdown>
                  </div>
                )}
                {err && text === undefined && (
                  <p className="m-0 mt-1 text-[13px] text-fail">
                    {err}{' '}
                    <button
                      type="button"
                      className="border-0 bg-transparent p-0 text-[13px] text-bronze underline disabled:opacity-45"
                      disabled={busy}
                      onClick={() => onShow(s.level)}
                    >
                      Try again
                    </button>
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
