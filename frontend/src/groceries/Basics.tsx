import { useState, type FormEvent } from 'react'
import { deleteItem, editItem, finishBasic, haveBasic, problemCode, saveItems, type Schemas } from '../api/client'
import { readNumber } from '../readNumber'
import { words as en } from '../text'
import { rupees } from './amounts'
import { dateInWords } from './dates'
import type { Known } from './GroceryForm'
import { nameOf } from './useKnown'

const text = en.basics
const pill = 'min-h-12 rounded-full border border-sub px-5 font-medium disabled:opacity-60'
const box = 'h-13 w-full min-w-0 rounded-lg border border-sub bg-panel px-4 text-lg text-ink'
type Basic = Schemas['Basic']

/** Salt, oil and the like: at home or finished, never measured. Closed at first, and its title says if something needs a look. */
export function Basics({ basics, known, onDone }: { basics: Basic[]; known: Known[]; onDone: () => void }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!basics.length) return null
  const expired = basics.filter((basic) => basic.expired).length
  const finished = basics.filter((basic) => !basic.at_home && !basic.expired).length
  return (
    <details className="card group mt-7 overflow-hidden text-ink">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <div className="mr-auto min-w-0">
          <h2 className="text-2xl leading-tight font-medium">{text.title}</h2>
          <p className="flex flex-wrap gap-x-4 text-[17px] font-medium">
            {expired > 0 && <span className="text-danger">{text.countExpired(expired)}</span>}
            {finished > 0 && <span className="text-alert">{text.countFinished(finished)}</span>}
            {expired + finished === 0 && <span className="font-normal text-sub">{text.allHome}</span>}
          </p>
        </div>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 group-open:rotate-180 motion-safe:transition-[rotate] motion-safe:duration-200 motion-safe:ease-out" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <p className="px-5 pb-3 text-[17px] text-sub">{text.about}</p>
      <ul className="border-t border-line lg:grid lg:grid-cols-2 lg:gap-x-8">
        {basics.map((basic) => {
          const grocery = known.find(({ id }) => id === basic.ingredient_id)
          const isOpen = open === basic.ingredient_id
          return (
            <li key={basic.ingredient_id} className="border-b border-line last:border-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : basic.ingredient_id)}
                className="flex min-h-12 w-full items-center justify-between gap-4 px-5 py-2 text-left"
              >
                <span className="min-w-0 font-medium wrap-anywhere">{grocery ? nameOf(grocery) : basic.name}</span>
                <span className={`shrink-0 text-[17px] ${basic.at_home ? 'text-sub' : basic.expired ? 'text-danger' : 'text-alert'}`}>
                  {basic.at_home ? text.atHome : basic.expired ? text.expired(dateInWords(basic.item?.expires_on ?? '')) : text.finished}
                </span>
              </button>
              {isOpen && (
                <Choices
                  basic={basic}
                  onDone={() => {
                    setOpen(null)
                    onDone()
                  }}
                />
              )}
            </li>
          )
        })}
      </ul>
    </details>
  )
}

function Choices({ basic, onDone }: { basic: Basic; onDone: () => void }) {
  const { item } = basic
  const [form, setForm] = useState<'buy' | 'change' | null>(null)
  const [price, setPrice] = useState('')
  const [date, setDate] = useState('')
  const [newId] = useState(() => crypto.randomUUID()) // so saving again after a lost connection stores it once
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  function show(next: 'buy' | 'change') {
    setForm(next)
    setPrice(next === 'change' && item?.price != null ? String(item.price) : '')
    setDate(next === 'change' ? (item?.expires_on ?? '') : '')
    setProblem('')
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setProblem('')
    try {
      await action()
      onDone()
    } catch (error) {
      setProblem(problemCode(error) === 'item_in_use' ? en.groceries.inUse : en.groceries.notChanged)
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const paid = price.trim() ? readNumber(price) : null
    if (price.trim() && (paid === null || paid > 999_999)) return setProblem(en.groceries.problems.price)
    const expires_on = date || null
    run(() =>
      form === 'change' && item
        ? editItem(item.id, { price: paid, expires_on, expiry_is_approx: false })
        : saveItems([{ id: newId, name: basic.name, category: 'spices_oils', quantity: 1, unit: 'piece', price: paid, expires_on, expiry_is_approx: false, added_by: 'typed' }]),
    )
  }

  return (
    <div className="grid gap-3 px-5 pb-5">
      {item?.price != null && form === null && <p className="text-[17px] text-sub">{rupees(item.price)}</p>}
      {form ? (
        <form onSubmit={submit} noValidate className="grid gap-3">
          <label className="grid gap-1.5 text-[17px] text-sub">
            {text.price}
            <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" autoComplete="off" className={box} />
          </label>
          <label className="grid gap-1.5 text-[17px] text-sub">
            {en.groceries.exactDate}
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={box} />
          </label>
          <div className="flex flex-wrap gap-2.5">
            <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-accent px-6 font-medium text-on-accent disabled:opacity-60">
              {text.save}
            </button>
            <button type="button" disabled={busy} onClick={() => setForm(null)} className={pill}>
              {en.groceries.cancel}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {(basic.at_home || basic.expired) && (
            <button type="button" disabled={busy} onClick={() => run(() => finishBasic(basic.ingredient_id))} className={pill}>
              {text.finish}
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => show('buy')} className={pill}>
            {text.bought}
          </button>
          {!basic.at_home && !basic.expired && (
            <button type="button" disabled={busy} onClick={() => run(() => haveBasic(basic.ingredient_id))} className={pill}>
              {text.haveIt}
            </button>
          )}
          {item && (
            <>
              <button type="button" disabled={busy} onClick={() => show('change')} className={pill}>
                {text.change}
              </button>
              <button type="button" disabled={busy} onClick={() => run(() => deleteItem(item.id))} className={pill}>
                {text.delete}
              </button>
            </>
          )}
        </div>
      )}
      {problem && (
        <p role="alert" className="text-alert">
          {problem}
        </p>
      )}
    </div>
  )
}
