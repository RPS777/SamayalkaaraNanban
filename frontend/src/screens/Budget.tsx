import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBudget, type Schemas } from '../api/client'
import { BudgetBox } from '../budget/BudgetBox'
import { MonthBars } from '../budget/MonthBars'
import { monthInWords } from '../budget/months'
import { SpentCard } from '../budget/SpentCard'
import { Screen } from '../components/Screen'
import { rupees } from '../groceries/amounts'
import { words as en } from '../text'

const text = en.budget
type Props = { profile: Schemas['Profile']; onProfile: (profile: Schemas['Profile']) => void }

/** Where the money went, one month at a time. All sums come from the server. */
export function Budget({ profile, onProfile }: Props) {
  const [month, setMonth] = useState<string | null>(null) // null is this month, whatever that is by now
  const [budget, setBudget] = useState<Schemas['Budget'] | null>(null)
  const [failed, setFailed] = useState(false)
  const [again, setAgain] = useState(0)

  useEffect(() => {
    let left = false
    getBudget(month).then(
      (found) => {
        if (left) return
        setBudget(found)
        setFailed(false)
      },
      () => left || setFailed(true),
    )
    return () => {
      left = true
    }
  }, [month, again, profile.monthly_budget])

  // A new month may have started since they left
  useEffect(() => {
    const onReturn = () => document.visibilityState === 'visible' && setAgain((n) => n + 1)
    document.addEventListener('visibilitychange', onReturn)
    return () => document.removeEventListener('visibilitychange', onReturn)
  }, [])

  function open(next: string | null) {
    setMonth(next === budget?.months.at(-1)?.month ? null : next)
    window.scrollTo(0, 0) // the numbers are at the top
  }

  if (failed || !budget)
    return (
      <Screen heading="budget">
        {failed ? (
          <div role="alert">
            <p>{en.server.closed}</p>
            <button type="button" onClick={() => setAgain((n) => n + 1)} className="mt-3 h-12 rounded-full bg-accent px-6 font-medium text-on-accent">
              {en.server.retry}
            </button>
          </div>
        ) : (
          <p role="status">{text.loading}</p>
        )}
      </Screen>
    )

  if (budget.is_new)
    return (
      <Screen heading="budget">
        <p>{text.isNew}</p>
        <Link to="/add" className="mt-5 inline-flex h-15 items-center rounded-full bg-accent px-8 text-xl font-medium text-on-accent">
          {en.addGroceries}
        </Link>
      </Screen>
    )

  const isPast = budget.days_left === null
  const { spent, wasted, without_price, categories, monthly_budget } = budget
  const isEmpty = !spent && !wasted && !without_price
  return (
    <Screen heading="budget" title={isPast ? monthInWords(budget.month, 'long') : undefined}>
      <div className="grid gap-5">
        {isPast && (
          <button type="button" onClick={() => open(null)} className="min-h-12 justify-self-start text-ink underline underline-offset-4">
            {text.thisMonth}
          </button>
        )}
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="grid min-w-0 gap-5">
            {isEmpty && <p>{text.nothing}</p>}
            {(!isEmpty || (monthly_budget !== null && !isPast)) && <SpentCard budget={budget} />}
            {!isPast && <BudgetBox budget={budget} profile={profile} onProfile={onProfile} />}
            {!isEmpty && (
              <section aria-labelledby="waste" className="card p-5">
                <h2 id="waste" className="text-2xl font-medium text-ink">
                  {text.waste}
                </h2>
                <p>{wasted ? text.wasted(rupees(wasted)) : text.noWaste}</p>
              </section>
            )}
          </div>

          <div className="grid min-w-0 gap-5">
            <MonthBars months={budget.months} open={budget.month} onOpen={open} />
            {categories.length > 0 && (
              <section aria-labelledby="kinds" className="card p-5">
                <h2 id="kinds" className="mb-3 text-2xl font-medium text-ink">
                  {text.kinds}
                </h2>
                <ul className="grid gap-3 text-ink">
                  {categories.map(({ category, spent }) => (
                    <li key={category}>
                      <p className="flex justify-between gap-4 text-lg">
                        <span>{en.groceries.categories[category]}</span>
                        <span className="tabular-nums">{rupees(spent)}</span>
                      </p>
                      <div aria-hidden="true" className="mt-1 h-2.5 rounded-r bg-groceries" style={{ width: `${(spent / categories[0].spent) * 100}%` }} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </Screen>
  )
}
