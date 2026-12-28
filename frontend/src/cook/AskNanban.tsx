import { useEffect, useRef, useState, type FormEvent } from 'react'
import { askWhileCooking, problemCode, type Schemas } from '../api/client'
import { BusyWords } from '../components/BusyWords'
import { words as en } from '../text'
import { MicButton } from '../voice/MicButton'
import { unlockSound } from './sound'

const text = en.cooking
type Command = Exclude<Schemas['Answer']['kind'], 'answer'>
type Props = { dish: string; step: number; onCommand: (command: Command) => void; onSpeak: (sound: string) => void; onQuiet: () => void }

/** Say or type "next", "repeat", "stop", or any question about this step. */
export function AskNanban({ dish, step, onCommand, onSpeak, onQuiet }: Props) {
  const [typed, setTyped] = useState('')
  const [reply, setReply] = useState<Schemas['Answer'] | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<keyof typeof text.problems | null>(null)
  const left = useRef(false)

  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
    }
  }, [])

  async function send(said: Blob | string) {
    setReply(null)
    setProblem(null)
    const answer = await askWhileCooking(dish, step, said)
    if (left.current) return // they went on to another step meanwhile
    if (answer.kind !== 'answer') return onCommand(answer.kind)
    setReply(answer)
    if (answer.sound) onSpeak(answer.sound)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!typed.trim() || busy) return
    onQuiet()
    unlockSound()
    setBusy(true)
    try {
      await send(typed.trim())
      setTyped('')
    } catch (error) {
      const code = problemCode(error)
      setProblem(code === 'app_busy' || code === 'ai_failed' ? code : 'offline')
    }
    setBusy(false)
  }

  return (
    <div className="grid gap-4">
      {reply && (
        <div role="status" className="rounded-xl border border-ink bg-panel px-5 py-4 text-ink">
          {reply.heard && <p className="mb-2 text-[17px] text-sub">{text.heard(reply.heard)}</p>}
          <p lang={reply.language}>{reply.answer}</p>
          {!reply.sound && <p className="mt-2 text-[17px] text-sub">{text.noVoice}</p>}
        </div>
      )}
      <MicButton onClip={send} onStart={onQuiet} asks={text.mic} quiet />
      <form onSubmit={submit} noValidate className="grid gap-1.5">
        <label htmlFor="question" className="text-[17px]">
          {text.type}
        </label>
        <div className="flex gap-3">
          <input
            id="question"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={text.typeExample}
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            className="h-13 w-full min-w-0 rounded-lg border border-sub bg-panel px-4 text-lg text-ink"
          />
          <button type="submit" disabled={busy} className="h-13 shrink-0 rounded-full border border-sub px-6 font-medium text-ink disabled:opacity-60">
            <BusyWords busy={busy} words={text.ask} working={text.asking} />
          </button>
        </div>
        {problem && (
          <p role="alert" className="text-alert">
            {text.problems[problem]}
          </p>
        )}
      </form>
    </div>
  )
}
