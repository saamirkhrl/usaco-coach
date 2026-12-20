import { useState } from 'react'
import Difficulty from '../components/Difficulty'
import Markdown from '../components/Markdown'
import { copyText } from '../lib/clipboard'
import type { Problem } from '../lib/types'

function formatTime(ms: number): string {
  return ms % 1000 === 0 ? `${ms / 1000} s` : `${ms} ms`
}

function SampleBlock({ index, input, output, explanation }: { index: number; input: string; output: string; explanation?: string }) {
  const [copied, setCopied] = useState(false)
  const onCopy = () => {
    void copyText(input).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[13px] text-muted">Sample input {index}</span>
            <button type="button" className="text-[13px] text-bronze underline" onClick={onCopy}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="mono-pre">{input}</pre>
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-[13px] text-muted">Sample output {index}</div>
          <pre className="mono-pre">{output}</pre>
        </div>
      </div>
      {explanation && <p className="m-0 mt-2 text-[13px] text-muted">{explanation}</p>}
    </div>
  )
}

export default function ProblemPane({ problem }: { problem: Problem }) {
  return (
    <div className="px-6 py-5">
      <h1 className="text-[24px]">{problem.title}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
        <span>{problem.topic}</span>
        <Difficulty d={problem.difficulty} />
        <span>{formatTime(problem.timeLimitMs)}</span>
        <span>{problem.memoryLimitMb} MB</span>
      </div>
      <Markdown className="mt-4">{problem.statementMd}</Markdown>
      <h3 className="mt-6">Input</h3>
      <Markdown className="mt-1">{problem.inputFormat}</Markdown>
      <h3 className="mt-6">Output</h3>
      <Markdown className="mt-1">{problem.outputFormat}</Markdown>
      <div className="mt-6">
        {problem.samples.map((s, i) => (
          <SampleBlock key={i} index={i + 1} input={s.input} output={s.output} explanation={s.explanation} />
        ))}
      </div>
    </div>
  )
}
