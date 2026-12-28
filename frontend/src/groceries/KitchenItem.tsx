import { useState } from 'react'
import { deleteItem, editItem, finishItem, problemCode, throwItem, type Schemas } from '../api/client'
import { words as en } from '../text'
import { amountInWords, rupees } from './amounts'
import { addDays, daysFromToday, today, lastDayInWords } from './dates'
import { GroceryForm, type Details, type Known } from './GroceryForm'
import { nameOf } from './useKnown'

const text = en.groceries
const pill = 'min-h-12 rounded-full border border-sub px-5 font-medium disabled:opacity-60'
type Item = Schemas['Item']
type Leaving = 'finish' | 'throw' | 'delete'

type Props = { item: Item; known: Known[]; isOpen: boolean; onToggle: () => void; onDone: (message: string) => void }

/** One item in the kitchen. Tap it to change it or take it out. */
export function KitchenItem({ item, known, isOpen, onToggle, onDone }: Props) {
  const [step, setStep] = useState<'choose' | 'edit' | Leaving>('choose')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  // A known grocery follows the chosen language. Others keep the name they were saved with.
  const grocery = known.find(({ id }) => id === item.ingredient_id)
  const shownName = grocery ? nameOf(grocery) : item.name

  const isExpired = item.group === 'expired'
  const isUrgent = item.expires_on != null && daysFromToday(item.expires_on) <= 1 // today or tomorrow
  const left = amountInWords(item.quantity_left, item.unit, item.unit_label)
  // Only a guessed date can be wrong. Meat and fish can be unsafe even if they look fine, so we never ask about those.
  const askStillGood = isExpired && item.expiry_is_approx && item.category !== 'meat_fish'

  function show(next: typeof step) {
    setStep(next)
    setProblem(null)
  }

  async function run(action: () => Promise<string>) {
    setBusy(true)
    setProblem(null)
    try {
      const message = await action()
      show('choose')
      onDone(message)
    } catch (error) {
      const code = problemCode(error)
      if (code === 'not_found' || code === 'item_not_in_stock') onDone(text.alreadyGone(shownName))
      else setProblem(code === 'item_in_use' ? text.inUse : text.notChanged)
    }
    setBusy(false)
  }

  const saveDetails = ({ name, quantity, category, price, expires_on, expiry_is_approx }: Details) =>
    run(async () => {
      // An unchanged name is left out, because a new name makes the backend forget the allergens
      const newName = name === shownName ? {} : { name }
      await editItem(item.id, { ...newName, quantity_left: quantity, category, price, expires_on, expiry_is_approx })
      return text.changed(name)
    })

  const keep = (days: number) =>
    run(async () => {
      await editItem(item.id, { expires_on: addDays(today(), days), expiry_is_approx: true })
      return text.changed(shownName)
    })

  const leave = (how: Leaving) =>
    run(async () => {
      if (how === 'finish') await finishItem(item.id)
      if (how === 'delete') await deleteItem(item.id)
      if (how === 'throw') {
        const { wasted } = await throwItem(item.id)
        return text.thrown(shownName, wasted === null ? null : rupees(wasted))
      }
      return how === 'finish' ? text.finished(shownName) : text.deleted(shownName)
    })

  return (
    <li className={`border-b last:border-0 ${isExpired ? 'border-danger/40' : 'border-line'}`}>
      <button type="button" aria-expanded={isOpen} onClick={onToggle} className="flex w-full items-center justify-between gap-4 px-5 py-2.5 text-left">
        <span className="min-w-0">
          <span className="block font-medium wrap-anywhere">{shownName}</span>
          <span
            className={`text-[17px] ${isExpired ? 'my-0.5 inline-block rounded-lg bg-danger px-2.5 py-0.5 leading-snug font-bold text-on-danger' : isUrgent ? 'block font-medium text-alert' : 'block text-sub'}`}
          >
            {lastDayInWords(item.expires_on, item.expiry_is_approx)}
          </span>
        </span>
        <span className="shrink-0">{left}</span>
      </button>

      {isOpen && (
        <div className="appear grid gap-3 px-5 pb-5">
          {step === 'edit' ? (
            <GroceryForm
              known={known}
              start={{ ...item, name: shownName, quantity: item.quantity_left }}
              bought={item.quantity_bought}
              busy={busy}
              submitLabel={text.save}
              onSubmit={saveDetails}
              onCancel={() => show('choose')}
            />
          ) : step === 'choose' ? (
            <>
              {askStillGood && (
                <div className="grid gap-2.5 rounded-lg border border-alert px-4 py-3">
                  <p className="font-medium">{text.stillGood}</p>
                  <p className="text-[17px] text-sub">{text.stillGoodHint}</p>
                  <div className="flex flex-wrap gap-2.5">
                    {([1, 3] as const).map((days) => (
                      <button key={days} type="button" disabled={busy} onClick={() => keep(days)} className={pill}>
                        {text.keepFor[days]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={() => show('edit')} className={pill}>
                  {text.change}
                </button>
                {(['finish', 'throw', 'delete'] as const).map((how) => (
                  <button key={how} type="button" onClick={() => show(how)} className={pill}>
                    {text.leave[how].button}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p>{text.leave[step].sure(shownName, left)}</p>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" disabled={busy} onClick={() => leave(step)} className="min-h-12 rounded-full bg-accent px-6 font-medium text-on-accent disabled:opacity-60">
                  {text.leave[step].yes}
                </button>
                <button type="button" disabled={busy} onClick={() => show('choose')} className={pill}>
                  {text.cancel}
                </button>
              </div>
            </>
          )}
          {problem && (
            <p role="alert" className="text-alert">
              {problem}
            </p>
          )}
        </div>
      )}
    </li>
  )
}
