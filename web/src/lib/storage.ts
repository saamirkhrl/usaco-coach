import type { Language } from './types'

function get(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function set(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // storage full or blocked: ignore
  }
}

export function getUserId(): string {
  let id = get('uc.userId')
  if (!id) {
    id = crypto.randomUUID()
    set('uc.userId', id)
  }
  return id
}

export function getLang(): Language {
  const v = get('uc.lang')
  return v === 'java' || v === 'cpp' || v === 'python' ? v : 'cpp'
}

export function setLang(lang: Language): void {
  set('uc.lang', lang)
}

export function getCode(problemId: string, lang: Language): string | null {
  return get(`uc.code.${problemId}.${lang}`)
}

export function setCode(problemId: string, lang: Language, code: string): void {
  set(`uc.code.${problemId}.${lang}`, code)
}

export function clearCode(problemId: string, lang: Language): void {
  try {
    localStorage.removeItem(`uc.code.${problemId}.${lang}`)
  } catch {
    // ignore
  }
}

export function getStdin(problemId: string): string | null {
  return get(`uc.stdin.${problemId}`)
}

export function setStdin(problemId: string, stdin: string): void {
  set(`uc.stdin.${problemId}`, stdin)
}

export function getRaw(key: string): string | null {
  return get(key)
}

export function setRaw(key: string, value: string): void {
  set(key, value)
}
