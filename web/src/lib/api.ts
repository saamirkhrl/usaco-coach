import { ApiError } from './errors'
import { getUserId } from './storage'
import * as mock from './mock'
import type {
  AskRequest,
  AskResponse,
  Health,
  HintRequest,
  HintResponse,
  Lesson,
  LessonSummary,
  Problem,
  ProblemSummary,
  Progress,
  RunRequest,
  RunResponse,
  SubmitRequest,
  SubmitResponse,
  ApiErrorBody,
} from './types'

export { ApiError }

const MOCK = import.meta.env.VITE_MOCK === '1'

async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': getUserId(),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK', "Can't reach the server.")
  }
  if (!res.ok) {
    let parsed: ApiErrorBody | null = null
    try {
      parsed = (await res.json()) as ApiErrorBody
    } catch {
      parsed = null
    }
    if (parsed && parsed.error && typeof parsed.error.code === 'string') {
      throw new ApiError(res.status, parsed.error.code, parsed.error.message)
    }
    // The dev proxy answers 502/503/504 (no JSON body) when the backend is down: same as unreachable.
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new ApiError(res.status, 'NETWORK', "Can't reach the server.")
    }
    throw new ApiError(res.status, `HTTP_${res.status}`, `Server error (${res.status}).`)
  }
  try {
    return (await res.json()) as T
  } catch {
    throw new ApiError(res.status, `HTTP_${res.status}`, `Server error (${res.status}).`)
  }
}

const enc = encodeURIComponent

export const api = {
  health: (): Promise<Health> => (MOCK ? mock.health() : request('GET', '/health')),
  lessons: (): Promise<LessonSummary[]> => (MOCK ? mock.lessons() : request('GET', '/lessons')),
  lesson: (id: string): Promise<Lesson> => (MOCK ? mock.lesson(id) : request('GET', `/lessons/${enc(id)}`)),
  problems: (): Promise<ProblemSummary[]> => (MOCK ? mock.problems() : request('GET', '/problems')),
  problem: (id: string): Promise<Problem> => (MOCK ? mock.problem(id) : request('GET', `/problems/${enc(id)}`)),
  run: (body: RunRequest): Promise<RunResponse> => (MOCK ? mock.run(body) : request('POST', '/run', body)),
  submit: (body: SubmitRequest): Promise<SubmitResponse> =>
    MOCK ? mock.submit(body) : request('POST', '/submit', body),
  hint: (body: HintRequest): Promise<HintResponse> =>
    MOCK ? mock.hint(body) : request('POST', '/coach/hint', body),
  ask: (body: AskRequest): Promise<AskResponse> => (MOCK ? mock.ask(body) : request('POST', '/coach/ask', body)),
  progress: (): Promise<Progress> => (MOCK ? mock.progress() : request('GET', '/progress')),
}
