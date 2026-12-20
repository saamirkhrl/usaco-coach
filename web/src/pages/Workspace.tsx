import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useApi } from '../lib/useApi'
import { useHealth } from '../lib/healthContext'
import * as storage from '../lib/storage'
import { ApiError } from '../lib/errors'
import type { Language, Problem, SubmitResponse } from '../lib/types'
import ErrorState from '../components/ErrorState'
import { CenteredLoading } from '../components/Loading'
import NotFound from '../components/NotFound'
import EditorPane from '../workspace/EditorPane'
import ProblemPane from '../workspace/ProblemPane'
import RunConsole from '../workspace/RunConsole'
import ResultPanel from '../workspace/ResultPanel'
import CoachChat from '../workspace/CoachChat'
import type { ChatMsg, HintState, LeftTab, RunState } from '../workspace/types'

const EMPTY_HINTS: HintState = { texts: {}, loadingLevel: null, errorByLevel: {} }

export default function Workspace() {
  const { id = '' } = useParams()
  const { data, error, reload } = useApi(() => api.problem(id), [id])

  if (error?.status === 404) {
    return (
      <div className="page">
        <NotFound message="That problem doesn't exist." linkText="Back to problems" to="/problems" />
      </div>
    )
  }
  if (error) {
    return (
      <div className="page">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  }
  if (!data) {
    return (
      <div className="h-[calc(100vh-52px)]">
        <CenteredLoading text="Loading problem..." />
      </div>
    )
  }
  return <WorkspaceView key={data.id} problem={data} />
}

const TABS: { id: LeftTab; label: string }[] = [
  { id: 'problem', label: 'Problem' },
  { id: 'result', label: 'Result' },
  { id: 'coach', label: 'Coach' },
]

function WorkspaceView({ problem }: { problem: Problem }) {
  const { health } = useHealth()
  const runnerOff = health?.sandbox === false

  const [tab, setTab] = useState<LeftTab>('problem')

  // Editor state: language, code, custom input.
  const [lang, setLangState] = useState<Language>(() => storage.getLang())
  const [code, setCodeState] = useState<string>(
    () => storage.getCode(problem.id, storage.getLang()) ?? problem.starterCode[storage.getLang()],
  )
  const [stdin, setStdinState] = useState<string>(
    () => storage.getStdin(problem.id) ?? problem.samples[0]?.input ?? '',
  )
  const stdinRef = useRef<HTMLTextAreaElement | null>(null)

  // Debounced code save (400 ms). `pending` holds the unsaved edit so a language switch or unmount can flush it.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pending = useRef<{ lang: Language; code: string } | null>(null)
  const flush = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = null
    if (pending.current) {
      storage.setCode(problem.id, pending.current.lang, pending.current.code)
      pending.current = null
    }
  }, [problem.id])
  useEffect(() => flush, [flush])

  const onCodeChange = (c: string) => {
    setCodeState(c)
    pending.current = { lang, code: c }
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(flush, 400)
  }

  const onLangChange = (l: Language) => {
    if (l === lang) return
    flush()
    storage.setLang(l)
    setLangState(l)
    setCodeState(storage.getCode(problem.id, l) ?? problem.starterCode[l])
  }

  const onReset = () => {
    flush()
    storage.clearCode(problem.id, lang)
    setCodeState(problem.starterCode[lang])
  }

  const onStdinChange = (s: string) => {
    setStdinState(s)
    storage.setStdin(problem.id, s)
  }

  // Run / submit state.
  const [runState, setRunState] = useState<RunState>({ phase: 'idle' })
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitResult, setSubmitResult] = useState<SubmitResponse | null>(null)
  const [submitError, setSubmitError] = useState<ApiError | null>(null)
  const [hintsById, setHintsById] = useState<Record<string, HintState>>({})
  const [turns, setTurns] = useState<ChatMsg[]>([])
  const [asking, setAsking] = useState(false)
  const [draft, setDraft] = useState('')

  // Latest values for handlers called from editor keybindings.
  const live = useRef({ lang, code, stdin, runnerOff })
  const inFlight = useRef(false)
  useEffect(() => {
    live.current = { lang, code, stdin, runnerOff }
  })

  const onRun = () => {
    const cur = live.current
    if (inFlight.current || cur.runnerOff) return
    inFlight.current = true
    setRunning(true)
    setRunState({ phase: 'running' })
    api
      .run({ problemId: problem.id, language: cur.lang, code: cur.code, stdin: cur.stdin })
      .then(
        (result) => setRunState({ phase: 'done', result }),
        (e: unknown) =>
          setRunState({ phase: 'error', message: e instanceof ApiError ? e.message : 'Something went wrong.' }),
      )
      .finally(() => {
        inFlight.current = false
        setRunning(false)
      })
  }

  const onSubmit = () => {
    const cur = live.current
    if (inFlight.current || cur.runnerOff) return
    inFlight.current = true
    setSubmitting(true)
    api
      .submit({ problemId: problem.id, language: cur.lang, code: cur.code })
      .then(
        (res) => {
          setSubmitError(null)
          setSubmitResult(res)
          setHintsById((h) => ({ ...h, [res.submissionId]: EMPTY_HINTS }))
          setTab('result')
        },
        (e: unknown) => {
          setSubmitError(e instanceof ApiError ? e : new ApiError(0, 'UNKNOWN', 'Something went wrong.'))
          setTab('result')
        },
      )
      .finally(() => {
        inFlight.current = false
        setSubmitting(false)
      })
  }

  const hintsFor = (sid: string): HintState => hintsById[sid] ?? EMPTY_HINTS
  const patchHints = (sid: string, fn: (h: HintState) => HintState) =>
    setHintsById((all) => ({ ...all, [sid]: fn(all[sid] ?? EMPTY_HINTS) }))

  const onShowHint = (level: 1 | 2 | 3) => {
    if (!submitResult) return
    const sid = submitResult.submissionId
    if (hintsFor(sid).loadingLevel !== null) return
    patchHints(sid, (h) => ({
      ...h,
      loadingLevel: level,
      errorByLevel: { ...h.errorByLevel, [level]: '' },
    }))
    api.hint({ submissionId: sid, level }).then(
      (r) => patchHints(sid, (h) => ({ ...h, loadingLevel: null, texts: { ...h.texts, [level]: r.text } })),
      (e: unknown) =>
        patchHints(sid, (h) => ({
          ...h,
          loadingLevel: null,
          errorByLevel: {
            ...h.errorByLevel,
            [level]: e instanceof ApiError ? e.message : 'Something went wrong.',
          },
        })),
    )
  }

  const onLoadInput = (input: string) => {
    onStdinChange(input)
    stdinRef.current?.focus()
  }

  const onAsk = () => {
    const question = draft.trim()
    if (!question || asking) return
    const history = turns.filter((t) => !t.skip && !t.error).map((t) => ({ role: t.role, text: t.text }))
    setTurns((t) => [...t, { role: 'user', text: question }])
    setDraft('')
    setAsking(true)
    api
      .ask({ problemId: problem.id, language: lang, code, question, history })
      .then(
        (r) => setTurns((t) => [...t, { role: 'assistant', text: r.text }]),
        (e: unknown) => {
          const msg = e instanceof ApiError ? (e.code === 'NETWORK' ? "Can't reach the server." : e.message) : 'Something went wrong.'
          setTurns((t) => {
            const copy = t.slice()
            // The failed question stays visible but is not sent as history later.
            for (let i = copy.length - 1; i >= 0; i--) {
              if (copy[i].role === 'user') {
                copy[i] = { ...copy[i], skip: true }
                break
              }
            }
            return [...copy, { role: 'assistant', text: msg, error: true }]
          })
          setDraft(question)
        },
      )
      .finally(() => setAsking(false))
  }

  return (
    <div className="flex flex-col lg:h-[calc(100vh-52px)] lg:flex-row lg:overflow-hidden">
      <section data-pane="left" className="flex min-h-0 flex-col border-b border-line bg-card lg:w-[44%] lg:min-w-[380px] lg:border-b-0 lg:border-r">
        <div className="flex h-[40px] shrink-0 items-stretch gap-6 border-b border-line px-6" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 border-0 border-b-2 bg-transparent text-[14px] ${
                tab === t.id ? 'border-bronze text-ink' : 'border-transparent text-muted'
              }`}
            >
              {t.label}
              {t.id === 'result' && submitResult && (
                <span
                  className={`inline-block size-[8px] rounded-full ${submitResult.verdict === 'AC' ? 'bg-pass' : 'bg-fail'}`}
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>
        <div data-scroll className="min-h-0 flex-1 overflow-y-auto" role="tabpanel">
          {tab === 'problem' && <ProblemPane problem={problem} />}
          {tab === 'result' &&
            (submitError ? (
              <div className="px-6 py-5" role="alert">
                <p className="m-0 text-[14px] font-semibold text-fail">
                  {submitError.code === 'NETWORK' ? "Can't reach the server." : submitError.message}
                </p>
                <p className="m-0 mt-1 text-[13px] text-muted">{submitError.code}</p>
              </div>
            ) : submitResult ? (
              <ResultPanel
                result={submitResult}
                problemId={problem.id}
                hints={hintsFor(submitResult.submissionId)}
                onShowHint={onShowHint}
                onLoadInput={onLoadInput}
              />
            ) : (
              <div className="px-6 py-5">
                <p className="m-0 text-[14px] text-muted">Submit your code to see results here.</p>
              </div>
            ))}
          {tab === 'coach' && (
            <CoachChat turns={turns} pending={asking} draft={draft} onDraftChange={setDraft} onSend={onAsk} />
          )}
        </div>
        <Link to="/problems" className="sr-only">
          All problems
        </Link>
      </section>

      <section className="flex h-[60vh] min-h-0 min-w-0 flex-col lg:h-auto lg:flex-1">
        <EditorPane
          lang={lang}
          onLangChange={onLangChange}
          code={code}
          onCodeChange={onCodeChange}
          onReset={onReset}
          onRun={onRun}
          onSubmit={onSubmit}
          running={running}
          submitting={submitting}
          runnerOff={runnerOff}
        />
        <RunConsole
          stdin={stdin}
          onStdinChange={onStdinChange}
          textareaRef={stdinRef}
          runState={runState}
          runnerOff={runnerOff}
        />
      </section>
    </div>
  )
}
