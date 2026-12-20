import { useEffect, useLayoutEffect, useRef } from 'react'
import Markdown from '../components/Markdown'
import type { ChatMsg } from './types'

interface Props {
  turns: ChatMsg[]
  pending: boolean
  draft: string
  onDraftChange: (s: string) => void
  onSend: () => void
}

export default function CoachChat({ turns, pending, draft, onDraftChange, onSend }: Props) {
  const listRef = useRef<HTMLDivElement | null>(null)
  const areaRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [turns, pending])

  // Grow from 2 to 6 rows.
  useLayoutEffect(() => {
    const el = areaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 60), 150)}px`
  }, [draft])

  const canSend = !pending && draft.trim() !== ''

  return (
    <div className="flex h-full min-h-[360px] flex-col">
      <div ref={listRef} data-scroll className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        {turns.length === 0 && !pending && (
          <p className="m-0 text-[14px] text-muted">Ask about your code. The coach sees what&apos;s in the editor.</p>
        )}
        <div className="flex flex-col gap-4">
          {turns.map((t, i) =>
            t.role === 'user' ? (
              <div key={i} className="max-w-[85%] self-end whitespace-pre-wrap rounded-[10px] bg-paper px-3 py-2 text-[14px]">
                {t.text}
              </div>
            ) : t.error ? (
              <p key={i} className="m-0 max-w-[92%] text-[14px] text-fail">
                {t.text}
              </p>
            ) : (
              <div key={i} className="max-w-[92%] self-start">
                <Markdown>{t.text}</Markdown>
              </div>
            ),
          )}
          {pending && <p className="m-0 text-[14px] text-muted">Thinking...</p>}
        </div>
      </div>
      <div className="flex shrink-0 items-end gap-2 border-t border-line px-6 py-3">
        <textarea
          ref={areaRef}
          rows={2}
          value={draft}
          aria-label="Message to the coach"
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              if (canSend) onSend()
            }
          }}
          className="min-w-0 flex-1 resize-none rounded-[7px] border border-line bg-card p-2 text-[14px] leading-[22px]"
        />
        <button type="button" className="btn btn-primary" disabled={!canSend} onClick={onSend}>
          Send
        </button>
      </div>
    </div>
  )
}
