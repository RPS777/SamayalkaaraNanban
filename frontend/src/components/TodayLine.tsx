import { useEffect, useState } from 'react'
import { getToday, problemCode, undoMeal, type Schemas } from '../api/client'
import { OutsideFood } from '../cook/OutsideFood'
import { words as en } from '../text'

const text = en.today
const pill = 'min-h-12 rounded-full border border-sub px-5 font-medium text-ink disabled:opacity-60'
const whole = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 })

/** Calories eaten and left, and today's meals with Undo. */
export function TodayLine({ message: first = '' }: { message?: string }) {
  const [today, setToday] = useState<Schemas['Today'] | 'loading' | 'failed'>('loading')
  const [message, setMessage] = useState(first)
  const [problem, setProblem] = useState('')
  const [undoing, setUndoing] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    if (today !== 'loading') return
    let left = false
    getToday().then(
      (found) => left || setToday(found),
      () => left || setToday('failed'),
    )
    return () => {
      left = true
    }
  }, [today])

  // A new day starts at midnight, so look again when someone comes back to the app
  useEffect(() => {
    const onReturn = () => document.visibilityState === 'visible' && getToday().then(setToday, () => {})
    document.addEventListener('visibilitychange', onReturn)
    return () => document.removeEventListener('visibilitychange', onReturn)
  }, [])

  async function undo({ id, name }: Schemas['Meal']) {
    setBusy(true)
    setProblem('')
    try {
      setToday(await undoMeal(id))
      setMessage(text.undone(name))
      setUndoing(null)
    } catch (error) {
      const code = problemCode(error)
      setProblem(text.problems[code === 'item_thrown' || code === 'meal_too_old' ? code : 'offline'])
    }
    setBusy(false)
  }

  return (
    <section aria-label={text.title} className="mb-8 max-w-2xl">
      <p role="status" className={message ? 'mb-3 text-ink' : ''}>
        {message}
      </p>
      <div className="grid gap-3 rounded-xl border border-line bg-panel px-5 py-4 text-ink">
        {today === 'loading' && <p className="text-sub">{en.server.checking}</p>}
        {today === 'failed' && (
          <p role="alert">
            {text.failed}{' '}
            <button type="button" onClick={() => setToday('loading')} className="min-h-12 underline underline-offset-4">
              {en.server.retry}
            </button>
          </p>
        )}
        {typeof today === 'object' && (
          <>
            <div>
              <p className="text-2xl font-medium">{today.kcal_left >= 0 ? text.left(whole(today.kcal_left)) : text.over}</p>
              <p className="text-[17px] text-sub">{text.eaten(whole(today.kcal_eaten), whole(today.kcal_target))}</p>
              {today.meals_without_kcal > 0 && <p className="text-[17px] text-sub">{text.unknown(today.meals_without_kcal)}</p>}
            </div>
            {today.meals.length > 0 && (
              <details>
                <summary className="min-h-12 cursor-pointer py-2.5 font-medium">{text.meals(today.meals.length)}</summary>
                <ul>
                  {today.meals.map((meal) => (
                    <li key={meal.id} className="grid gap-2 border-t border-line py-2.5">
                      <div className="flex items-center justify-between gap-4">
                        <span className="min-w-0">
                          <span className="block break-words">{meal.name}</span>
                          <span className="block text-[17px] text-sub">{meal.kcal === null ? text.noKcal : text.kcal(whole(meal.kcal), meal.kcal_is_estimate)}</span>
                        </span>
                        {undoing !== meal.id && (
                          <button
                            type="button"
                            aria-label={`${text.undo} ${meal.name}`}
                            onClick={() => {
                              setUndoing(meal.id)
                              setProblem('')
                            }}
                            className="min-h-12 shrink-0 px-2 underline underline-offset-4"
                          >
                            {text.undo}
                          </button>
                        )}
                      </div>
                      {undoing === meal.id && (
                        <>
                          <p>{text.undoSure(meal.name)}</p>
                          <div className="flex flex-wrap gap-2.5">
                            <button type="button" disabled={busy} onClick={() => undo(meal)} className="min-h-12 rounded-full bg-accent px-6 font-medium text-on-accent disabled:opacity-60">
                              {text.undoYes}
                            </button>
                            <button type="button" disabled={busy} onClick={() => setUndoing(null)} className={pill}>
                              {en.groceries.cancel}
                            </button>
                          </div>
                          {problem && (
                            <p role="alert" className="text-alert">
                              {problem}
                            </p>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
        {adding ? (
          <OutsideFood
            onCancel={() => setAdding(false)}
            onSaved={({ meal, today }) => {
              setToday(today)
              setMessage(en.outside.saved(meal.name))
              setAdding(false)
            }}
          />
        ) : (
          <button type="button" onClick={() => setAdding(true)} className={`${pill} justify-self-start`}>
            {en.outside.open}
          </button>
        )}
      </div>
    </section>
  )
}
