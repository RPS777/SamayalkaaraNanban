import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getDish, problemCode, type Schemas } from '../api/client'
import { Screen } from '../components/Screen'
import { AskNanban } from '../cook/AskNanban'
import { unlockSound } from '../cook/sound'
import { Timer } from '../cook/Timer'
import { useAwake } from '../cook/useAwake'
import { useStepSound } from '../cook/useStepSound'
import { words as en } from '../text'

const text = en.cooking
const link = 'inline-flex min-h-12 items-center text-ink underline underline-offset-4'

/** One step at a time, in large letters and read aloud. */
export function CookWithMe() {
  const { id = '' } = useParams()
  const name = (useLocation().state as { name?: string } | null)?.name // from the recipe, so the title is there at once
  const [dish, setDish] = useState<Schemas['Dish'] | 'loading' | 'gone' | 'failed'>('loading')

  useEffect(() => {
    if (dish !== 'loading') return
    let left = false
    getDish(id).then(
      (found) => left || setDish(found),
      (error) => {
        const code = problemCode(error)
        if (!left) setDish(code === 'not_found' || code === 'bad_request' ? 'gone' : 'failed')
      },
    )
    return () => {
      left = true
    }
  }, [dish, id])

  if (typeof dish === 'object') return dish.taste_check.result === 'block' ? <Navigate to={`/cook/${id}`} replace /> : <Steps dish={dish} />
  return (
    <Screen heading="cook" title={name}>
      {dish === 'loading' ? (
        <p role="status">{en.cook.opening}</p>
      ) : (
        <div role="alert">
          <p>{dish === 'gone' ? en.cook.gone : en.server.closed}</p>
          {dish === 'failed' && (
            <button type="button" onClick={() => setDish('loading')} className="mt-3 h-12 rounded-full bg-accent px-6 font-medium text-on-accent">
              {en.server.retry}
            </button>
          )}
        </div>
      )}
      <Link to="/cook" className={link}>
        {en.cook.back}
      </Link>
    </Screen>
  )
}

function Steps({ dish }: { dish: Schemas['Dish'] }) {
  const navigate = useNavigate()
  const all = dish.steps.length
  // In the address, so that a refresh halfway keeps the place
  const [address, setAddress] = useSearchParams()
  const step = Math.min(all, Math.max(1, Math.floor(Number(address.get('step'))) || 1))
  const voice = useStepSound(dish, step)
  const top = useRef<HTMLDivElement>(null)
  useAwake()

  function go(to: number) {
    if (to > all) return navigate(`/cook/${dish.id}`, { state: { finished: true } })
    setAddress({ step: String(Math.max(1, to)) }, { replace: true })
    top.current?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <Screen heading="cook" title={dish.name}>
      <div className="grid max-w-2xl gap-5">
        <div ref={top} className="flex min-h-46 scroll-mt-24 flex-col">
          <p className="font-medium">{text.step(step, all)}</p>
          <p lang={dish.language} aria-live="polite" className="mt-2 mb-auto text-[28px] leading-snug text-ink">
            {dish.steps[step - 1]}
          </p>
          {/* In the free space below a short step, so the buttons don't move */}
          {(voice.state === 'failed' || voice.state === 'blocked') && <p role="status" className="pt-2">{voice.state === 'failed' ? text.noVoice : text.tapToHear}</p>}
        </div>

        <div className="grid grid-cols-[2fr_3fr] gap-3">
          <button
            type="button"
            onClick={() => {
              unlockSound()
              voice.speakStep()
            }}
            className="min-h-18 rounded-full border border-sub text-xl font-medium text-ink"
          >
            {text.repeat}
          </button>
          <button
            type="button"
            onClick={() => {
              unlockSound()
              go(step + 1)
            }}
            className="min-h-18 rounded-full bg-accent px-4 text-xl font-medium text-on-accent"
          >
            {step < all ? text.next : text.finish}
          </button>
        </div>
        <div className="flex flex-wrap gap-x-7">
          {/* First, because the others come and go */}
          <Link to={`/cook/${dish.id}`} className={link}>
            {text.recipe}
          </Link>
          {step > 1 && (
            <button type="button" onClick={() => go(step - 1)} className={link}>
              {text.previous}
            </button>
          )}
          {voice.state === 'speaking' && (
            <button type="button" onClick={voice.quiet} className={link}>
              {text.quiet}
            </button>
          )}
        </div>

        <Timer dish={dish.id} times={dish.step_minutes?.[step - 1] ?? []} />
        <AskNanban
          key={step} // an answer belongs to its step
          dish={dish.id}
          step={step}
          onSpeak={voice.speak}
          onQuiet={voice.quiet}
          onCommand={(command) => {
            if (command === 'next') go(step + 1)
            else if (command === 'repeat') voice.speakStep()
            else voice.quiet()
          }}
        />
      </div>
    </Screen>
  )
}
