import { ApiError } from './errors'
import { lessons as fxLessons, problems as fxProblems, type MockProblem } from './fixtures'
import { getRaw, setRaw } from './storage'
import type {
  AskRequest,
  AskResponse,
  Counterexample,
  Health,
  HintRequest,
  HintResponse,
  Language,
  Lesson,
  LessonSummary,
  Problem,
  ProblemSummary,
  Progress,
  RunRequest,
  RunResponse,
  SubmitRequest,
  SubmitResponse,
  TestResult,
} from './types'

interface MockSubmission {
  problemId: string
  hintsAsked: number[]
}

interface MockState {
  solved: string[]
  attempts: number
  habits: Record<string, { label: string; count: number; lastSeen: string }>
  submissions: Record<string, MockSubmission>
}

const STATE_KEY = 'uc.mock.state'

function loadState(): MockState {
  const raw = getRaw(STATE_KEY)
  if (raw) {
    try {
      const s = JSON.parse(raw) as MockState
      if (s && Array.isArray(s.solved) && s.habits && s.submissions) return s
    } catch {
      // fall through to fresh state
    }
  }
  return { solved: [], attempts: 0, habits: {}, submissions: {} }
}

function saveState(s: MockState): void {
  setRaw(STATE_KEY, JSON.stringify(s))
}

function delay<T>(minMs: number, maxMs: number, value: () => T): Promise<T> {
  const ms = minMs + Math.random() * (maxMs - minMs)
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(value())
      } catch (e) {
        reject(e)
      }
    }, ms)
  })
}

function findProblem(id: string): MockProblem {
  const p = fxProblems.find((x) => x.id === id)
  if (!p) throw new ApiError(404, 'NOT_FOUND', 'Problem not found.')
  return p
}

function stripProblem(p: MockProblem): Problem {
  return {
    id: p.id,
    title: p.title,
    topic: p.topic,
    difficulty: p.difficulty,
    statementMd: p.statementMd,
    inputFormat: p.inputFormat,
    outputFormat: p.outputFormat,
    samples: p.samples,
    timeLimitMs: p.timeLimitMs,
    memoryLimitMb: p.memoryLimitMb,
    starterCode: p.starterCode,
  }
}

export function health(): Promise<Health> {
  return delay(250, 700, () => ({ ok: true, llm: 'fake' as const, sandbox: true }))
}

export function lessons(): Promise<LessonSummary[]> {
  return delay(250, 700, () =>
    fxLessons.map((l) => ({
      id: l.id,
      title: l.title,
      order: l.order,
      summary: l.summary,
      videoUrl: l.videoUrl,
      problemIds: l.problemIds,
    })),
  )
}

export function lesson(id: string): Promise<Lesson> {
  return delay(250, 700, () => {
    const l = fxLessons.find((x) => x.id === id)
    if (!l) throw new ApiError(404, 'NOT_FOUND', 'Lesson not found.')
    return { id: l.id, title: l.title, bodyMd: l.bodyMd, videoUrl: l.videoUrl, problemIds: l.problemIds }
  })
}

export function problems(): Promise<ProblemSummary[]> {
  return delay(250, 700, () => {
    const s = loadState()
    return fxProblems.map((p) => ({
      id: p.id,
      title: p.title,
      topic: p.topic,
      difficulty: p.difficulty,
      lessonId: p.lessonId,
      solved: s.solved.includes(p.id),
    }))
  })
}

export function problem(id: string): Promise<Problem> {
  return delay(250, 700, () => stripProblem(findProblem(id)))
}

function compileErrorText(language: Language): string {
  if (language === 'java') {
    return [
      "Main.java:9: error: ';' expected",
      '        int total = 0',
      '                     ^',
    ].join('\n')
  }
  if (language === 'cpp') {
    return [
      "main.cpp: In function 'int main()':",
      "main.cpp:9:18: error: expected ';' before 'for'",
      '    9 |     int total = 0',
    ].join('\n')
  }
  return ['  File "main.py", line 3', '    total = (1 + 2', 'SyntaxError: \'(\' was never closed'].join('\n')
}

export function run(body: RunRequest): Promise<RunResponse> {
  return delay(400, 900, () => {
    const timeMs = 20 + Math.floor(Math.random() * 60)
    if (body.code.includes('mock:ce')) {
      return { status: 'CE', stdout: '', stderr: compileErrorText(body.language), timeMs: 0 }
    }
    const p = findProblem(body.problemId)
    const match = p.samples.find((s) => s.input.trim() === body.stdin.trim())
    return { status: 'OK', stdout: match ? match.output : '0\n', stderr: '', timeMs }
  })
}

function tleCounterexample(p: MockProblem): Counterexample {
  if (p.mockFail.counterexample.kind === 'TLE') return p.mockFail.counterexample
  const sample = p.samples[0]
  return {
    input: sample.input,
    expected: sample.output.trim(),
    actual: '',
    originalSize: 200000,
    shrunkSize: sample.input.length,
    kind: 'TLE',
  }
}

function buildTests(failingTest: number, failStatus: string): TestResult[] {
  const tests: TestResult[] = []
  for (let n = 1; n <= 10; n++) {
    if (n < failingTest) tests.push({ n, status: 'AC', timeMs: 10 + Math.floor(Math.random() * 40) })
    else if (n === failingTest)
      tests.push({ n, status: failStatus, timeMs: failStatus === 'TLE' ? 2000 : 10 + Math.floor(Math.random() * 40) })
    else tests.push({ n, status: 'SKIP', timeMs: 0 })
  }
  return tests
}

export function submit(body: SubmitRequest): Promise<SubmitResponse> {
  return delay(900, 1600, () => {
    const p = findProblem(body.problemId)
    const s = loadState()
    s.attempts += 1
    const submissionId = `sub_${Math.random().toString(36).slice(2, 10)}`
    s.submissions[submissionId] = { problemId: p.id, hintsAsked: [] }

    let res: SubmitResponse
    if (body.code.includes('mock:ac')) {
      if (!s.solved.includes(p.id)) s.solved.push(p.id)
      res = {
        submissionId,
        verdict: 'AC',
        compileError: null,
        tests: buildTests(11, 'AC').map((t) => ({ ...t, status: 'AC', timeMs: 10 + Math.floor(Math.random() * 40) })),
        counterexample: null,
        bugHabit: null,
      }
    } else if (body.code.includes('mock:ce')) {
      res = {
        submissionId,
        verdict: 'CE',
        compileError: compileErrorText(body.language),
        tests: [],
        counterexample: null,
        bugHabit: null,
      }
    } else {
      const wantsTle = body.code.includes('mock:tle')
      const cex = wantsTle ? tleCounterexample(p) : p.mockFail.counterexample
      const habit = wantsTle ? { id: 'too-slow', label: 'Too slow for the limits' } : p.mockFail.bugHabit
      const verdict = cex.kind
      res = {
        submissionId,
        verdict,
        compileError: null,
        tests: buildTests(p.mockFail.failingTest, cex.kind),
        counterexample: cex,
        bugHabit: habit,
      }
      const prev = s.habits[habit.id]
      s.habits[habit.id] = {
        label: habit.label,
        count: (prev?.count ?? 0) + 1,
        lastSeen: new Date().toISOString(),
      }
    }
    saveState(s)
    return res
  })
}

export function hint(body: HintRequest): Promise<HintResponse> {
  return delay(250, 700, () => {
    const s = loadState()
    const sub = s.submissions[body.submissionId]
    if (!sub) throw new ApiError(404, 'NOT_FOUND', 'Submission not found.')
    const level = body.level
    if (level > 1 && !sub.hintsAsked.includes(level - 1)) {
      throw new ApiError(409, 'HINT_LOCKED', `Open hint ${level - 1} first.`)
    }
    const p = findProblem(sub.problemId)
    if (!sub.hintsAsked.includes(level)) sub.hintsAsked.push(level)
    saveState(s)
    return { level, text: p.hints[level - 1] }
  })
}

const WANTS_SOLUTION = /(full|complete|whole|entire)\s+(solution|answer|code)|give me the (code|answer|solution)|just (tell|show|give) me|write (it|the code) for me|what('s| is) the (answer|solution)/i

export function ask(body: AskRequest): Promise<AskResponse> {
  return delay(250, 700, () => {
    const s = loadState()
    const unlocked = Object.values(s.submissions).some(
      (sub) => sub.problemId === body.problemId && sub.hintsAsked.includes(3),
    )
    const q = body.question.trim()
    if (WANTS_SOLUTION.test(q) && !unlocked) {
      return {
        text: `You asked: "${q}". I will give the full answer once hint 3 is open after a submit. Here is a nudge for now: run your code on the smallest input you can think of and compare it to what the statement says.`,
      }
    }
    return {
      text: `You asked: "${q}". Look at the part of your code that handles the first and last items, and check it against sample 1 by hand. If the numbers differ at some step, that step is where the bug is.`,
    }
  })
}

export function progress(): Promise<Progress> {
  return delay(250, 700, () => {
    const s = loadState()
    return {
      solved: s.solved,
      attempts: s.attempts,
      bugHabits: Object.entries(s.habits).map(([id, h]) => ({
        id,
        label: h.label,
        count: h.count,
        lastSeen: h.lastSeen,
      })),
    }
  })
}
