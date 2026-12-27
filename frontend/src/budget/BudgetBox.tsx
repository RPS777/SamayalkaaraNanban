import { useState, type FormEvent } from 'react'
import type { Schemas } from '../api/client'
import { rupees } from '../groceries/amounts'
import { changeProfile } from '../profile/changeProfile'
import { readNumber } from '../readNumber'
import { words as en } from '../text'

const text = en.budget.limit
const link = 'min-h-12 underline underline-offset-4'
type Props = { budget: Schemas['Budget']; profile: Schemas['Profile']; onProfile: (profile: Schemas['Profile']) => void }

/** The optional monthly budget: how much is left, one gentle line, and a box to set it. */
export function BudgetBox({ budget, profile, onProfile }: Props) {
  const { monthly_budget: limit, spent, warning, days_left } = budget
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  async function save(amount: number | null) {
    setBusy(true)
    setProblem('')
    try {
      onProfile(await changeProfile(profile, { monthly_budget: amount }))
      setOpen(false)
    } catch {
      setProblem(text.notSaved)
    }
    setBusy(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const amount = readNumber(typed)
    if (amount === null || amount < 1 || amount > 999_999) return setProblem(text.problem)
    save(Math.round(amount * 100) / 100)
  }

  return (
    <section aria-labelledby="limit" className="grid gap-3 rounded-xl border border-line bg-panel px-5 py-4 text-ink">
      <div>
        <h2 id="limit" className="text-xl font-medium">
          {text.title}
        </h2>
        {(limit === null || open) && <p className="text-[17px] text-sub">{text.about}</p>}
      </div>
      {limit !== null && !open && (
        <>
          <div aria-hidden="true" className="h-3 overflow-hidden rounded bg-line">
            <div className="h-full rounded-r bg-ink" style={{ width: `${Math.min(100, (spent / limit) * 100)}%` }} />
          </div>
          <p className={warning ? 'font-medium text-alert' : ''}>
            {warning === 'over' ? text.over(rupees(spent - limit)) : warning === 'near' ? text.near(rupees(limit - spent), days_left ?? 1) : text.left(rupees(limit - spent), rupees(limit))}
          </p>
        </>
      )}
      {open ? (
        <form onSubmit={submit} noValidate className="grid gap-3">
          <label className="grid gap-1.5 text-[17px] text-sub">
            {text.box}
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              className="h-13 w-full min-w-0 rounded-lg border border-sub bg-panel px-4 text-lg text-ink"
            />
          </label>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-accent px-7 font-medium text-on-accent disabled:opacity-60">
              {text.save}
            </button>
            {limit !== null && (
              <button type="button" disabled={busy} onClick={() => save(null)} className={link}>
                {text.remove}
              </button>
            )}
            <button type="button" disabled={busy} onClick={() => setOpen(false)} className={link}>
              {en.groceries.cancel}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setTyped(limit === null ? '' : String(limit))
            setProblem('')
            setOpen(true)
          }}
          className={limit === null ? 'min-h-12 justify-self-start rounded-full border border-sub px-5 font-medium' : `${link} justify-self-start`}
        >
          {limit === null ? text.set : text.change}
        </button>
      )}
      {problem && (
        <p role="alert" className="text-alert">
          {problem}
        </p>
      )}
    </section>
  )
}
