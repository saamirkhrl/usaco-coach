import { useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'
import type { Language } from '../lib/types'

const LANGS: { id: Language; label: string; monaco: string }[] = [
  { id: 'java', label: 'Java', monaco: 'java' },
  { id: 'cpp', label: 'C++', monaco: 'cpp' },
  { id: 'python', label: 'Python', monaco: 'python' },
]

interface Props {
  lang: Language
  onLangChange: (l: Language) => void
  code: string
  onCodeChange: (c: string) => void
  onReset: () => void
  onRun: () => void
  onSubmit: () => void
  running: boolean
  submitting: boolean
  runnerOff: boolean
}

export default function EditorPane(p: Props) {
  const busy = p.running || p.submitting
  const disabled = busy || p.runnerOff

  const runRef = useRef(p.onRun)
  const submitRef = useRef(p.onSubmit)
  const disabledRef = useRef(disabled)
  useEffect(() => {
    runRef.current = p.onRun
    submitRef.current = p.onSubmit
    disabledRef.current = disabled
  })

  const monacoLang = LANGS.find((l) => l.id === p.lang)?.monaco ?? 'cpp'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-line bg-card px-3">
        <div className="inline-flex rounded-[7px] border border-line p-[2px]" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={p.lang === l.id}
              onClick={() => p.onLangChange(l.id)}
              className={`h-[28px] rounded-[5px] border-0 px-3 text-[13px] font-semibold ${
                p.lang === l.id ? 'bg-ink text-white' : 'bg-transparent text-muted'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              if (window.confirm('Reset your code to the starter code?')) p.onReset()
            }}
          >
            Reset
          </button>
          <button type="button" className="btn" disabled={disabled} onClick={p.onRun}>
            {p.running ? 'Running...' : 'Run'}
          </button>
          <button type="button" className="btn btn-primary" disabled={disabled} onClick={p.onSubmit}>
            {p.submitting ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 bg-card">
        <Editor
          height="100%"
          theme="uc-light"
          language={monacoLang}
          value={p.code}
          onChange={(v) => p.onCodeChange(v ?? '')}
          loading={<span className="text-[14px] text-muted">Loading editor...</span>}
          options={{
            fontFamily: 'JetBrains Mono Variable',
            fontSize: 14,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            padding: { top: 12 },
          }}
          onMount={(editor, monaco) => {
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
              if (!disabledRef.current) runRef.current()
            })
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => {
              if (!disabledRef.current) submitRef.current()
            })
          }}
        />
      </div>
    </div>
  )
}
