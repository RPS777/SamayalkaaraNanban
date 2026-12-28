import { useState, type FormEvent } from 'react'
import type { Schemas } from '../api/client'
import { rupees } from '../groceries/amounts'
import { changeProfile } from '../profile/changeProfile'
import { readNumber } from '../readNumber'
import { words as en } from '../text'

const text = en.budget.limit
const link = 'min-h-12 underline underline-offset-4'
type Props = { budget: Schemas['Budget']; profile: Schemas['Profile']; onProfile: (profile: Schemas['Profile']) => void }

/** The optional monthly budget, and a box to set it. How much is left is on the card with the total. */
export function BudgetBox({ budget, profile, onProfile }: Props) {
  const { monthly_budget: limit } = budget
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
    <section aria-labelledby="limit" className="card flex flex-wrap items-center justify-between gap-3 p-5 text-ink">
      <div>
        <h2 id="limit" className="text-2xl font-medium">
          {text.title}
        </h2>
        {(limit === null || open) && <p className="text-[17px] text-sub">{text.about}</p>}
        {limit !== null && !open && <p className="font-medium wrap-anywhere">{rupees(limit)}</p>}
      </div>
      {open ? (
        <form onSubmit={submit} noValidate className="appear grid w-full gap-3">
          <label className="grid gap-1.5 text-[17px] text-sub">
            {text.box}
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="done"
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
          className={limit === null ? 'min-h-15 w-full rounded-full bg-accent px-6 text-xl font-medium text-on-accent' : 'min-h-12 rounded-full border border-sub px-5 text-lg font-medium'}
        >
          {limit === null ? text.set : text.change}
        </button>
      )}
      {problem && (
        <p role="alert" className="w-full text-alert">
          {problem}
        </p>
      )}
    </section>
  )
}
