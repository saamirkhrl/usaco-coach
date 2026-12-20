export type Language = 'java' | 'cpp' | 'python'

export interface Health {
  ok: boolean
  llm: 'anthropic' | 'fake'
  sandbox: boolean
}

export interface LessonSummary {
  id: string
  title: string
  order: number
  summary: string
  videoUrl: string | null
  problemIds: string[]
}

export interface Lesson {
  id: string
  title: string
  bodyMd: string
  videoUrl: string | null
  problemIds: string[]
}

export interface ProblemSummary {
  id: string
  title: string
  topic: string
  difficulty: number
  lessonId: string | null
  solved: boolean
}

export interface Sample {
  input: string
  output: string
  explanation?: string
}

export interface Problem {
  id: string
  title: string
  topic: string
  difficulty: number
  statementMd: string
  inputFormat: string
  outputFormat: string
  samples: Sample[]
  timeLimitMs: number
  memoryLimitMb: number
  starterCode: Record<Language, string>
}

export interface RunRequest {
  problemId: string
  language: Language
  code: string
  stdin: string
}

export interface RunResponse {
  status: 'OK' | 'CE' | 'RE' | 'TLE'
  stdout: string
  stderr: string
  timeMs: number
}

export interface SubmitRequest {
  problemId: string
  language: Language
  code: string
}

export interface TestResult {
  n: number
  status: string
  timeMs: number
}

export interface Counterexample {
  input: string
  expected: string
  actual: string
  originalSize: number
  shrunkSize: number
  kind: 'WA' | 'TLE' | 'RE'
}

export interface BugHabitRef {
  id: string
  label: string
}

export type Verdict = 'AC' | 'WA' | 'TLE' | 'RE' | 'CE'

export interface SubmitResponse {
  submissionId: string
  verdict: Verdict
  compileError: string | null
  tests: TestResult[]
  counterexample: Counterexample | null
  bugHabit: BugHabitRef | null
}

export interface HintRequest {
  submissionId: string
  level: 1 | 2 | 3
}

export interface HintResponse {
  level: number
  text: string
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  text: string
}

export interface AskRequest {
  problemId: string
  language: Language
  code: string
  question: string
  history: ChatTurn[]
}

export interface AskResponse {
  text: string
}

export interface BugHabit {
  id: string
  label: string
  count: number
  lastSeen: string
}

export interface Progress {
  solved: string[]
  attempts: number
  bugHabits: BugHabit[]
}

export interface ApiErrorBody {
  error: { code: string; message: string }
}
