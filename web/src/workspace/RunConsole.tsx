import type { RefObject } from 'react'
import type { RunState } from './types'

interface Props {
  stdin: string
  onStdinChange: (s: string) => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
  runState: RunState
  runnerOff: boolean
}

function Output({ runState, runnerOff }: { runState: RunState; runnerOff: boolean }) {
  if (runnerOff) return <p className="m-0 text-[14px] text-muted">The code runner is off right now.</p>
  switch (runState.phase) {
    case 'idle':
      return <p className="m-0 text-[14px] text-muted">Run your code to see output.</p>
    case 'running':
      return <p className="m-0 text-[14px] text-muted">Running...</p>
    case 'error':
      return <p className="m-0 text-[14px] text-fail">{runState.message}</p>
    case 'done': {
      const r = runState.result
      if (r.status === 'CE') {
        return (
          <>
            <p className="m-0 mb-1 text-[13px] font-semibold text-fail">Compile error</p>
            <pre className="m-0 whitespace-pre-wrap font-mono text-[13px]">{r.stderr}</pre>
          </>
        )
      }
      if (r.status === 'RE') {
        return (
          <>
            <p className="m-0 mb-1 text-[13px] font-semibold text-fail">Runtime error</p>
            {r.stdout && <pre className="m-0 whitespace-pre-wrap font-mono text-[13px]">{r.stdout}</pre>}
            {r.stderr && <pre className="m-0 whitespace-pre-wrap font-mono text-[13px]">{r.stderr}</pre>}
          </>
        )
      }
      if (r.status === 'TLE') {
        return <p className="m-0 text-[14px] font-semibold text-slow">Time limit exceeded</p>
      }
      return (
        <>
          <pre className="m-0 whitespace-pre-wrap font-mono text-[13px]">{r.stdout}</pre>
          <p className="m-0 mt-2 text-[13px] text-muted">{r.timeMs} ms</p>
        </>
      )
    }
  }
}

export default function RunConsole({ stdin, onStdinChange, textareaRef, runState, runnerOff }: Props) {
  return (
    <div className="grid h-[34%] min-h-[140px] shrink-0 grid-cols-2 border-t border-line bg-card">
      <div className="flex min-h-0 flex-col border-r border-line p-3">
        <label htmlFor="uc-stdin" className="mb-1 text-[13px] text-muted">
          Input
        </label>
        <textarea
          id="uc-stdin"
          ref={textareaRef}
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          spellCheck={false}
          className="mono min-h-0 flex-1 resize-none rounded-[7px] border border-line bg-paper p-2 font-mono text-[13px]"
        />
      </div>
      <div className="flex min-h-0 flex-col p-3">
        <div className="mb-1 text-[13px] text-muted">Output</div>
        <div className="min-h-0 flex-1 overflow-auto">
          <Output runState={runState} runnerOff={runnerOff} />
        </div>
      </div>
    </div>
  )
}
