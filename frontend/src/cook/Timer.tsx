import { useEffect, useState } from 'react'
import { words as en } from '../text'
import { beep, unlockBeep } from './sound'

const text = en.cooking.timer
const KEPT = 'nanban-timer' // so that a look at the full recipe, or a refresh, doesn't lose it

function keptEnd(dish: string) {
  const [forDish, end] = (sessionStorage.getItem(KEPT) ?? '').split(' ')
  return forDish === dish && Number(end) > Date.now() - 30 * 60_000 ? Number(end) : null // long over, so forget it
}

/** One timer at a time. It stays on every step. */
export function Timer({ dish, times }: { dish: string; times: number[] }) {
  const [end, setEnd] = useState<number | null>(() => keptEnd(dish))
  const [now, setNow] = useState(() => Date.now())
  const left = end === null ? 0 : Math.max(0, Math.ceil((end - now) / 1000))
  const done = end !== null && left === 0

  useEffect(() => {
    if (end === null || done) return
    const tick = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tick)
  }, [end, done])

  useEffect(() => {
    if (!done) return
    beep()
    const again = setInterval(beep, 1500)
    return () => clearInterval(again)
  }, [done])

  function set(minutes: number | null) {
    const next = minutes === null ? null : Date.now() + minutes * 60_000
    if (next) sessionStorage.setItem(KEPT, `${dish} ${next}`)
    else sessionStorage.removeItem(KEPT)
    setNow(Date.now())
    setEnd(next)
  }

  if (end === null)
    return times.length ? (
      <div className="flex flex-wrap gap-3">
        {times.map((minutes) => (
          <button
            key={minutes}
            type="button"
            onClick={() => {
              unlockBeep()
              set(minutes)
            }}
            className="min-h-14 rounded-full border border-sub px-6 text-lg font-medium text-ink"
          >
            {text.start(minutes)}
          </button>
        ))}
      </div>
    ) : null

  if (done)
    return (
      <div role="alert" className="grid gap-3 rounded-xl bg-accent px-5 py-5 text-on-accent motion-safe:animate-pulse">
        <p className="text-2xl font-medium">{text.done}</p>
        <button type="button" onClick={() => set(null)} className="h-15 w-full rounded-full bg-ink text-xl font-medium text-page">
          {text.off}
        </button>
      </div>
    )

  return (
    <div className="rounded-xl border border-line bg-panel px-5 py-4 text-ink">
      <div className="flex items-center justify-between gap-4">
        <p role="timer" aria-label={text.left} className="text-4xl font-medium tabular-nums">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </p>
        <button type="button" onClick={() => set(null)} className="min-h-12 underline underline-offset-4">
          {text.cancel}
        </button>
      </div>
      <p className="text-[17px] text-sub">{text.keepOpen}</p>
    </div>
  )
}
