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

/** The mic and cooking first, then what to use soon and today, beside them on a laptop. Opening it never costs Sarvam credits. */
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
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="grid min-w-0 gap-5">
          <div className="card p-5">
            <Link
              to="/add"
              state={{ listen: true }}
              className="flex min-h-32 items-center justify-center gap-4 rounded-3xl bg-accent px-6 py-5 text-center text-2xl max-[359px]:gap-3 max-[359px]:px-4 max-[359px]:text-xl font-bold text-on-accent"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-12 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
              {text.mic}
            </Link>
            <p className="mt-3 text-[17px]">{text.micExample}</p>
            <Link to="/add" className="inline-flex min-h-12 items-center text-ink underline underline-offset-4">
              {text.type}
            </Link>
          </div>

          <Link to={idea ? `/cook/${idea.id}` : '/cook'} className="flex min-h-18 items-center justify-center gap-3 rounded-3xl bg-ink px-6 py-3 text-center text-xl font-medium text-page">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.5 12H5M19 12h2.5M9 6.5V4M12 6.5V3M15 6.5V4" />
            </svg>
            <span className="min-w-0 wrap-anywhere">{idea ? text.lastIdea(idea.name) : en.cook.ask}</span>
          </Link>
        </div>

        <div className="grid min-w-0 gap-5">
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
          {kitchen && kitchen.expired.length > 0 && (
            <Link to="/kitchen" className="flex min-h-14 items-center gap-3.5 rounded-[1.25rem] border-2 border-danger bg-danger/8 px-5 py-3 text-lg font-bold text-danger">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4 2.8 20h18.4ZM12 10v4.5M12 17.3v.1" />
              </svg>
              {text.expired(kitchen.expired.length)}
            </Link>
          )}
          {kitchen && !isEmpty && <UseSoon items={kitchen.use_soon} known={known} />}
          <TodayLine onToday={onToday} />
        </div>
      </div>
    </Screen>
  )
}
