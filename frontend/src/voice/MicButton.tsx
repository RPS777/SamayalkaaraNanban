import { useEffect, useRef, useState, type ReactNode } from 'react'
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
  /** A typing box to sit inside, as a small round button on its right. Leave 4rem free there. */
  inside?: ReactNode
}

/** Tap to talk, tap to stop. `onClip` sends the recording and does something with the answer. */
export function MicButton({ onClip, onStart, asks, quiet, startNow, inside }: Props) {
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

  const words = sending ? text.sending : mic.state === 'asking' ? text.asking : recording ? text.stop : (asks?.start ?? text.start)
  const disabled = sending || mic.state === 'asking'
  const icon = (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {recording ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /> : <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />}
    </svg>
  )
  const listening = recording && (
    <p className="font-medium text-ink">
      <span role="status">{text.listening}</span> <span aria-hidden="true">{text.time(mic.seconds, mic.longest)}</span>
    </p>
  )
  const wentWrong = problem && (
    <p role="alert" className="text-alert">
      {asks && problem === 'nothing_heard' ? asks.nothingHeard : text.problems[problem]}
    </p>
  )

  function tap() {
    if (recording) return mic.stop()
    setProblem(null)
    onStart?.()
    mic.start()
  }

  if (inside)
    return (
      <section aria-label={asks?.title ?? text.title} className="grid gap-2">
        <div className="relative">
          {inside}
          <button
            type="button"
            aria-label={words}
            title={words}
            disabled={disabled}
            onClick={tap}
            className={`absolute top-1.5 right-1.5 grid size-12 place-items-center rounded-full disabled:opacity-60 ${recording ? 'bg-ink text-page' : 'bg-page text-ink'}`}
          >
            {icon}
          </button>
        </div>
        {listening}
        {disabled && <p role="status">{words}</p>}
        {wentWrong}
        <p className="text-[15px] leading-snug">{text.privacy}</p>
      </section>
    )

  return (
    <section aria-label={asks?.title ?? text.title} className={`grid justify-items-start gap-3 p-5 ${quiet ? 'rounded-xl border border-line bg-panel' : 'card'}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={tap}
        className={`flex w-full items-center justify-center gap-3 px-6 font-medium disabled:opacity-60 ${quiet ? 'min-h-18 rounded-full text-xl' : 'min-h-22 rounded-3xl text-2xl max-[359px]:text-xl'} ${recording ? 'bg-ink text-page' : quiet ? 'border border-sub text-ink' : 'bg-accent text-on-accent'}`}
      >
        {icon}
        {words}
      </button>
      {listening || <p>{asks?.example ?? text.example}</p>}
      {wentWrong}
      <p className="text-[15px] leading-snug">{text.privacy}</p>
    </section>
  )
}
