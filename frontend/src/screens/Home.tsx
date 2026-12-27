import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getKitchen, type Schemas } from '../api/client'
import { Screen } from '../components/Screen'
import { TodayLine } from '../components/TodayLine'
import { useKnown } from '../groceries/useKnown'
import { lastIdea } from '../home/lastIdea'
import { SampleOffer } from '../home/SampleOffer'
import { UseSoon } from '../home/UseSoon'
import { words as en } from '../text'

const text = en.home
type Props = { name: string; ideas: Schemas['Dish'][]; hasSample: boolean; onSample: () => void }

const hourInIndia = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(new Date()))

function partOfDay(hour: number): keyof typeof text.hello {
  return hour < 4 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
}

/** The mic first, then what to use soon, today, and cooking. Opening it never costs Sarvam credits. */
export function Home({ name, ideas, hasSample, onSample }: Props) {
  const known = useKnown()
  const [kitchen, setKitchen] = useState<Schemas['Kitchen'] | null>(null)
  const [failed, setFailed] = useState(false)
  const [today, setToday] = useState<Schemas['Today'] | null>(null)
  const onToday = useCallback((now: Schemas['Today']) => setToday(now), [])
  const part = partOfDay(hourInIndia())

  const load = useCallback(() => {
    getKitchen().then(
      (found) => {
        setKitchen(found)
        setFailed(false)
      },
      () => setFailed(true),
    )
  }, [])

  // Undoing a meal puts its food back, and dates change at midnight, so look again each time today is counted
  useEffect(load, [load, today])

  const isEmpty = kitchen && [kitchen.expired, kitchen.use_soon, kitchen.fresh].every((group) => group.length === 0)
  const idea = kitchen && lastIdea(ideas, kitchen, today)

  return (
    <Screen heading="home" title={[text.hello[part], text.name(name, part === 'night')]}>
      <div className="grid gap-9">
        <div className="grid max-w-2xl gap-2">
          <Link
            to="/add"
            state={{ listen: true }}
            className="flex min-h-28 items-center justify-center gap-4 rounded-3xl bg-accent px-6 py-5 text-center text-2xl font-medium text-on-accent"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-11 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
            {text.mic}
          </Link>
          <p className="text-[17px]">{text.micExample}</p>
          <Link to="/add" className="inline-flex min-h-12 items-center justify-self-start text-ink underline underline-offset-4">
            {text.type}
          </Link>
        </div>

        {failed && (
          <p role="alert">
            {text.failed}{' '}
            <button type="button" onClick={load} className="min-h-12 underline underline-offset-4">
              {en.server.retry}
            </button>
          </p>
        )}
        {!kitchen && !failed && <p role="status">{en.server.checking}</p>}
        {isEmpty && !hasSample && <SampleOffer onStarted={onSample} />}
        {kitchen && !isEmpty && (
          <div className="grid max-w-3xl gap-3">
            <UseSoon items={kitchen.use_soon} known={known} />
            {kitchen.expired.length > 0 && (
              <Link to="/kitchen" className="inline-flex min-h-12 items-center text-alert underline underline-offset-4">
                {text.expired(kitchen.expired.length)}
              </Link>
            )}
          </div>
        )}

        <div>
          <TodayLine onToday={onToday} />
          <Link to={idea ? `/cook/${idea.id}` : '/cook'} className="flex min-h-15 max-w-2xl items-center justify-center rounded-full border border-alert px-6 py-3 text-center text-xl font-medium text-alert">
            {idea ? text.lastIdea(idea.name) : en.cook.ask}
          </Link>
        </div>
      </div>
    </Screen>
  )
}
