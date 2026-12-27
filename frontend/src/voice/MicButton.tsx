import { useEffect, useRef, useState } from 'react'
import { problemCode } from '../api/client'
import { words as en } from '../text'
import { useRecorder } from './useRecorder'

const text = en.voice
type Problem = keyof typeof text.problems

type Props = {
  onClip: (clip: Blob) => Promise<void>
  /** Before listening, such as to stop talking. */
  onStart?: () => void
  /** What to say, when it isn't groceries. */
  asks?: { title: string; start: string; example: string; nothingHeard: string }
  /** Outlined, for a screen whose main button is another one. */
  quiet?: boolean
  /** Listen at once, because they already tapped a mic on the screen before. */
  startNow?: boolean
}

/** Tap to talk, tap to stop. `onClip` sends the recording and does something with the answer. */
export function MicButton({ onClip, onStart, asks, quiet, startNow }: Props) {
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const mic = useRecorder(send, setProblem)
  const recording = mic.state === 'recording'
  const started = useRef(false)

  useEffect(() => {
    if (!startNow || started.current) return
    started.current = true
    mic.start()
  })

  async function send(clip: Blob) {
    setSending(true)
    try {
      await onClip(clip)
    } catch (error) {
      const code = problemCode(error)
      setProblem(code && code in text.problems ? (code as Problem) : 'offline')
    }
    setSending(false)
  }

  return (
    <section aria-label={asks?.title ?? text.title} className="grid justify-items-start gap-3 rounded-xl border border-line bg-panel px-5 py-5">
      <button
        type="button"
        disabled={sending || mic.state === 'asking'}
        onClick={() => {
          if (recording) return mic.stop()
          setProblem(null)
          onStart?.()
          mic.start()
        }}
        className={`flex min-h-18 w-full items-center justify-center gap-3 rounded-full px-6 text-xl font-medium disabled:opacity-60 ${recording ? 'bg-ink text-page' : quiet ? 'border border-sub text-ink' : 'bg-accent text-on-accent'}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {recording ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /> : <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />}
        </svg>
        {sending ? text.sending : mic.state === 'asking' ? text.asking : recording ? text.stop : (asks?.start ?? text.start)}
      </button>
      {recording ? (
        <p className="font-medium text-ink">
          <span role="status">{text.listening}</span> <span aria-hidden="true">{text.time(mic.seconds, mic.longest)}</span>
        </p>
      ) : (
        <p>{asks?.example ?? text.example}</p>
      )}
      {problem && (
        <p role="alert" className="text-alert">
          {asks && problem === 'nothing_heard' ? asks.nothingHeard : text.problems[problem]}
        </p>
      )}
      <p className="text-[17px]">{text.privacy}</p>
    </section>
  )
}
