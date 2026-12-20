import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useApi } from '../lib/useApi'
import type { SubmitResponse, TestResult, Verdict } from '../lib/types'
import CounterexampleCard from './CounterexampleCard'
import HintLadder from './HintLadder'
import type { HintState } from './types'

const VERDICT_TEXT: Record<Verdict, string> = {
  AC: 'Accepted',
  WA: 'Wrong answer',
  TLE: 'Too slow',
  RE: 'Runtime error',
  CE: 'Compile error',
}

const VERDICT_COLOR: Record<Verdict, string> = {
  AC: 'text-pass',
  WA: 'text-fail',
  TLE: 'text-slow',
  RE: 'text-crash',
  CE: 'text-fail',
}

const TEST_COLOR: Record<string, string> = {
  AC: 'bg-pass',
  WA: 'bg-fail',
  TLE: 'bg-slow',
  RE: 'bg-crash',
}

function TestStrip({ tests }: { tests: TestResult[] }) {
  if (tests.length === 0) return null
  return (
    <div className="mt-3 flex flex-wrap gap-[4px]">
      {tests.map((t) => (
        <span
          key={t.n}
          title={`Test ${t.n}: ${t.status}, ${t.timeMs} ms`}
          className={`inline-block size-[14px] rounded-[3px] ${TEST_COLOR[t.status] ?? 'bg-line'}`}
        />
      ))}
    </div>
  )
}

function NextUp({ problemId }: { problemId: string }) {
  const { data } = useApi(async () => {
    const [lessons, problems] = await Promise.all([api.lessons(), api.problems()])
    const sorted = [...lessons].sort((a, b) => a.order - b.order)
    const li = sorted.findIndex((l) => l.problemIds.includes(problemId))
    if (li < 0) return null
    const ids = sorted[li].problemIds
    const pi = ids.indexOf(problemId)
    let nextId: string | undefined = ids[pi + 1]
    if (!nextId) {
      for (let i = li + 1; i < sorted.length && !nextId; i++) nextId = sorted[i].problemIds[0]
    }
    if (!nextId) return null
    const p = problems.find((x) => x.id === nextId)
    return p ? { id: p.id, title: p.title } : null
  }, [problemId])
  if (!data) return null
  return (
    <p className="m-0 mt-4 text-[14px] text-muted">
      Solved. Next up:{' '}
      <Link to={`/problems/${data.id}`} className="text-bronze underline">
        {data.title}
      </Link>
    </p>
  )
}

interface Props {
  result: SubmitResponse
  problemId: string
  hints: HintState
  onShowHint: (level: 1 | 2 | 3) => void
  onLoadInput: (input: string) => void
}

export default function ResultPanel({ result, problemId, hints, onShowHint, onLoadInput }: Props) {
  const firstBad = result.tests.find((t) => t.status !== 'AC')
  return (
    <div className="px-6 py-5">
      <div key={result.submissionId} className="uc-fade-in flex flex-wrap items-baseline gap-x-3">
        <h2 className={`text-[22px] ${VERDICT_COLOR[result.verdict]}`}>{VERDICT_TEXT[result.verdict]}</h2>
        {result.verdict === 'AC' ? (
          <span className="text-[14px] text-muted">All {result.tests.length} tests passed</span>
        ) : (
          firstBad && <span className="text-[14px] text-muted">on test {firstBad.n}</span>
        )}
      </div>
      <TestStrip tests={result.tests} />
      {result.verdict === 'CE' && result.compileError && (
        <pre className="mono-pre mt-4 max-h-[280px] whitespace-pre-wrap bg-fail-soft">{result.compileError}</pre>
      )}
      {result.counterexample && (
        <CounterexampleCard
          counterexample={result.counterexample}
          bugHabit={result.bugHabit}
          onLoadInput={onLoadInput}
        />
      )}
      {result.verdict === 'AC' && <NextUp problemId={problemId} />}
      {result.verdict !== 'AC' && (
        <HintLadder hints={hints} onShow={onShowHint} />
      )}
    </div>
  )
}
