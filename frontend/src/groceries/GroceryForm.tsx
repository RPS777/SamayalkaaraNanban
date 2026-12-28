import { useId, useState, type FormEvent, type ReactNode } from 'react'
import type { Schemas } from '../api/client'
import { readNumber } from '../readNumber'
import { words as en } from '../text'
import { amountInWords, labelInWords, toStored, toTyped, typedUnits, type TypedUnit } from './amounts'
import { addDays, today, lastDayInWords } from './dates'
import { findKnown, nameOf } from './useKnown'

const text = en.groceries
const box = 'h-13 w-full min-w-0 rounded-lg border border-sub bg-panel px-4 text-ink'
const SHELF_LIVES = [2, 7, 30, 180] as const

export type Known = Schemas['KnownGrocery']
export type Details = Pick<Schemas['Item'], 'name' | 'category' | 'unit' | 'unit_label' | 'price' | 'expires_on' | 'expiry_is_approx'> & { quantity: number }

/** Spoken groceries can miss their amount or unit until someone fixes them. */
export type Start = Omit<Details, 'quantity' | 'unit'> & { quantity: number | null; unit: Details['unit'] | null }
export type CheckField = Schemas['DraftItem']['check_fields'][number]

type Props = {
  known: Known[]
  start?: Start
  /** Details to point at, because they are missing or unclear. */
  check?: CheckField[]
  /** For an item already in the kitchen: its unit can't change, and it can't have more left than was bought. */
  bought?: number
  busy?: boolean
  /** Each group in its own card, for a form that isn't already inside one. */
  cards?: boolean
  submitLabel: string
  onSubmit: (details: Details) => void
  onCancel?: () => void
  onName?: (name: string) => void
}

/** The details of one grocery. Used to add one, to fix one in the list, and to change one in the kitchen. */
export function GroceryForm({ known, start, check = [], bought, busy, cards, submitLabel, onSubmit, onCancel, onName }: Props) {
  const typedStart = start?.quantity != null && start.unit ? toTyped(start.quantity, start.unit) : null
  const [name, setName] = useState(start?.name ?? '')
  const [amount, setAmount] = useState(String(typedStart?.amount ?? start?.quantity ?? ''))
  const [unit, setUnit] = useState<TypedUnit | ''>(typedStart?.unit ?? (start ? (start.unit ?? '') : 'g'))
  const [price, setPrice] = useState(start?.price == null ? '' : String(start.price))
  const [date, setDate] = useState(start?.expires_on ?? '')
  const [isApprox, setIsApprox] = useState(start?.expiry_is_approx ?? false)
  const [category, setCategory] = useState(start?.category ?? 'other')
  // What the person chose themselves is never replaced by a suggestion
  const [chosen, setChosen] = useState({ unit: Boolean(start?.unit), date: Boolean(start?.expires_on), category: Boolean(start) })
  const [problem, setProblem] = useState<keyof typeof text.problems | null>(null)
  const listId = useId()
  const problemId = useId()
  const match = findKnown(known, name)

  function changeName(typed: string) {
    setName(typed)
    onName?.(typed)
    const found = findKnown(known, typed)
    if (!chosen.unit) setUnit(found?.unit ?? 'g')
    if (!chosen.category) setCategory(found?.category ?? 'other')
    if (!chosen.date) {
      setDate(found ? addDays(today(), found.shelf_life_days) : '')
      setIsApprox(Boolean(found))
    }
  }

  function chooseDate(value: string, approx: boolean) {
    setDate(value)
    setIsApprox(approx)
    setChosen({ ...chosen, date: true })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const typedAmount = readNumber(amount)
    const typedPrice = price.trim() ? readNumber(price) : null
    const quantity = typedAmount === null ? 0 : unit ? toStored(typedAmount, unit) : typedAmount
    const found: typeof problem = !name.trim()
      ? 'name'
      : quantity < 0.01 || quantity > 999_999
        ? 'amount'
        : !unit
          ? 'unit'
          : bought !== undefined && quantity > bought
          ? 'tooMuch'
          : price.trim() && (typedPrice === null || typedPrice > 999_999)
            ? 'price'
            : null
    setProblem(found)
    if (found || !unit) return
    const stored = typedUnits[unit].stored
    onSubmit({
      name: name.trim(),
      category,
      quantity,
      unit: stored,
      unit_label: stored !== 'piece' ? null : (start?.unit_label ?? match?.unit_label ?? null),
      price: typedPrice,
      expires_on: date || null,
      expiry_is_approx: Boolean(date) && isApprox,
    })
  }

  const group = cards ? 'card grid gap-5 p-5' : 'contents'
  const title = cards ? 'text-xl font-medium text-ink' : ''

  const bad = (field: keyof typeof text.problems) => ({
    'aria-invalid': problem === field,
    'aria-describedby': problem === field ? problemId : undefined,
  })

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 text-ink">
      <div className={group}>
        <Field label={text.name} title={title} check={check.includes('name')}>
          <input value={name} onChange={(e) => changeName(e.target.value)} list={listId} maxLength={80} autoComplete="off" className={box} {...bad('name')} />
          <datalist id={listId}>
            {known.map((grocery) => (
              <option key={grocery.id} value={nameOf(grocery)}>
                {[grocery.name, ...grocery.other_names].filter((other) => other !== nameOf(grocery)).join(', ')}
              </option>
            ))}
          </datalist>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label={bought === undefined || !unit ? text.amount : text.amountLeft(amountInWords(bought, typedUnits[unit].stored, start?.unit_label))}
            check={check.includes('quantity')}
          >
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" autoComplete="off" className={box} {...bad(problem === 'tooMuch' ? 'tooMuch' : 'amount')} />
          </Field>
          <Field label={text.unit} check={check.includes('unit')}>
            <select
              value={unit}
              onChange={(e) => {
                setUnit(e.target.value as TypedUnit)
                setChosen({ ...chosen, unit: true })
              }}
              className={box}
              {...bad('unit')}
            >
              {!unit && <option value="">{text.chooseUnit}</option>}
              {(Object.keys(typedUnits) as TypedUnit[])
                .filter((key) => bought === undefined || typedUnits[key].stored === start?.unit)
                .map((key) => (
                  <option key={key} value={key}>
                    {key === 'piece' ? labelInWords(start?.unit_label ?? match?.unit_label ?? text.units.piece) : text.units[key]}
                  </option>
                ))}
            </select>
          </Field>
        </div>

        <Field label={text.price} check={check.includes('price')}>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" autoComplete="off" className={box} {...bad('price')} />
        </Field>
      </div>

      <div className={group}>
        <fieldset className="grid gap-2.5">
          <legend className={`mb-1.5 ${title || 'text-[17px] text-sub'}`}>{text.lasts}</legend>
          <p aria-live="polite" className="font-medium">
            {lastDayInWords(date, isApprox)}
            {match && !chosen.date && <span className="block text-[17px] font-normal text-sub">{text.guess(nameOf(match), match.shelf_life_days)}</span>}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {SHELF_LIVES.map((days) => {
              const value = addDays(today(), days)
              const on = isApprox && date === value
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={on}
                  onClick={() => chooseDate(value, true)}
                  className={`min-h-12 rounded-full border px-5 font-medium ${on ? 'border-ink bg-ink text-page' : 'border-sub'}`}
                >
                  {text.shelfLives[days]}
                </button>
              )
            })}
          </div>
          <Field label={text.exactDate} check={check.includes('expires_on')}>
            <input type="date" value={isApprox ? '' : date} onChange={(e) => chooseDate(e.target.value, false)} className={box} />
          </Field>
        </fieldset>
      </div>

      <div className={group}>
        <Field label={text.category} title={title}>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as Details['category'])
              setChosen({ ...chosen, category: true })
            }}
            className={box}
          >
            {Object.entries(text.categories).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {problem && (
        <p id={problemId} role="alert" className="text-alert">
          {text.problems[problem]}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="submit" disabled={busy} className={`rounded-full px-8 font-medium disabled:opacity-60 ${cards ? 'min-h-15 w-full bg-ink text-xl text-page' : 'min-h-13 bg-accent text-lg text-on-accent'}`}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="min-h-12 underline underline-offset-4">
            {text.cancel}
          </button>
        )}
      </div>
    </form>
  )
}

function Field({ label, title, check, children }: { label: string; title?: string; check?: boolean; children: ReactNode }) {
  return (
    <label className="grid content-start gap-1.5 text-[17px] text-sub">
      <span className={title}>
        {label} {check && <span className="font-medium text-alert">{text.checkThis}</span>}
      </span>
      <span className="text-lg text-ink">{children}</span>
    </label>
  )
}
