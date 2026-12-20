import { useEffect, useRef, useState } from 'react'
import { copyText } from '../lib/clipboard'
import type { BugHabitRef, Counterexample } from '../lib/types'

function lines(s: string): string[] {
  return s.replace(/\n$/, '').split('\n')
}

function Lines({ text, other, tint }: { text: string; other: string | null; tint: string }) {
  const mine = lines(text)
  const theirs = other === null ? null : lines(other)
  return (
    <pre className="mono-pre p-0 py-[10px]">
      {mine.map((l, i) => {
        const differs = theirs !== null && (theirs[i] ?? null)?.trimEnd() !== l.trimEnd()
        return (
          <span key={i} className={`block px-3 ${differs ? tint : ''}`}>
            {l === '' ? ' ' : l}
          </span>
        )
      })}
    </pre>
  )
}

interface Props {
  counterexample: Counterexample
  bugHabit: BugHabitRef | null
  onLoadInput: (input: string) => void
}

export default function CounterexampleCard({ counterexample: c, bugHabit, onLoadInput }: Props) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const onCopy = () => {
    void copyText(c.input).then(() => {
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1500)
    })
  }
  const inputLines = lines(c.input)
  const compare = c.kind === 'WA'
  const hasActual = c.actual.trim() !== ''
  const num = (n: number) => n.toLocaleString('en-US')

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3>Smallest input that breaks it</h3>
        <span className="text-[13px] text-muted">
          Shrunk from size {num(c.originalSize)} to {num(c.shrunkSize)}
        </span>
      </div>
      <div className="mono-pre mt-2 flex max-h-[220px] gap-3 px-0">
        <span aria-hidden="true" className="select-none pl-3 text-right text-faint">
          {inputLines.map((_, i) => (
            <span key={i} className="block">
              {i + 1}
            </span>
          ))}
        </span>
        <span className="min-w-0 pr-3">
          {inputLines.map((l, i) => (
            <span key={i} className="block">
              {l === '' ? ' ' : l}
            </span>
          ))}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <div className="mb-1 text-[13px] text-muted">Expected</div>
          <Lines text={c.expected} other={compare ? c.actual : null} tint="bg-pass-soft" />
        </div>
        <div className="min-w-0">
          {c.kind === 'TLE' && <div className="mb-1 text-[13px] text-slow">Ran past the time limit</div>}
          {c.kind === 'RE' && <div className="mb-1 text-[13px] text-crash">Crashed</div>}
          {c.kind === 'WA' && <div className="mb-1 text-[13px] text-muted">Your output</div>}
          {c.kind === 'WA' || (c.kind === 'RE' && hasActual) ? (
            <Lines text={c.actual} other={compare ? c.expected : null} tint="bg-fail-soft" />
          ) : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={onCopy}>
          {copied ? 'Copied' : 'Copy input'}
        </button>
        <button type="button" className="btn" onClick={() => onLoadInput(c.input)}>
          Load into custom input
        </button>
      </div>
      {bugHabit && (
        <div className="mt-3">
          <span className="inline-flex items-center rounded-[7px] bg-bronze-soft px-2 py-[2px] text-[13px] text-bronze">
            {bugHabit.label}
          </span>
        </div>
      )}
    </section>
  )
}
