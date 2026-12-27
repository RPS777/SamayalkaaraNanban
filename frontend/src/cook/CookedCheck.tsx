import { useEffect, useRef, useState, type FormEvent } from 'react'
import { cookDish, problemCode, type Schemas } from '../api/client'
import { amountInWords, labelInWords, toStored, toTyped, typedUnits, type TypedUnit } from '../groceries/amounts'
import { addDays, today } from '../groceries/dates'
import { useKnown } from '../groceries/useKnown'
import type { Known } from '../groceries/GroceryForm'
import { readNumber } from '../readNumber'
import { words as en } from '../text'

const text = en.cook.check
const box = 'h-13 w-full min-w-0 rounded-lg border border-sub bg-panel px-4 text-lg text-ink'
type Food = Schemas['DishIngredient']
type Unit = Schemas['Item']['unit']
type Buy = { id: string; food: Food; didBuy: boolean; amount: string; unit: TypedUnit; price: string; date: string | null }

/** What left the kitchen, checked by the person before anything is saved. */
export function CookedCheck({ dish, onDone, onCancel }: { dish: Schemas['Dish']; onDone: () => void; onCancel: () => void }) {
  const known = useKnown()
  const stock = dish.ingredients.filter(({ status }) => status === 'in_stock')
  const [amounts, setAmounts] = useState(() => stock.map(({ quantity }) => String(quantity)))
  // Changes only. The rest is worked out from the grocery list, which may arrive later
  const [changes, setChanges] = useState<Record<number, Partial<Buy>>>({})
  const [ids] = useState(() => dish.ingredients.map(() => crypto.randomUUID()))
  const [eaten, setEaten] = useState<1 | 0.5>(1)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<keyof typeof text.problems | null>(null)
  const [requestId] = useState(() => crypto.randomUUID()) // one per screen, so tapping again saves one meal
  const top = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start' })
    top.current?.focus({ preventScroll: true })
  }, [])

  const isBasic = (food: Food) => Boolean(known.find(({ id }) => id === food.ingredient_id)?.is_basic)
  const buys: Buy[] = dish.ingredients.flatMap((food, i) => {
    if (food.status !== 'to_buy' || food.ingredient_id == null) return []
    const grocery = known.find(({ id }) => id === food.ingredient_id)
    return [{ id: ids[i], food, didBuy: true, ...usualAmount(food, grocery), price: '', date: grocery ? addDays(today(), grocery.shelf_life_days) : null, ...changes[food.ingredient_id] }]
  })
  const change = (food: Food, new_: Partial<Buy>) => setChanges((now) => ({ ...now, [food.ingredient_id!]: { ...now[food.ingredient_id!], ...new_ } }))

  async function save(event: FormEvent) {
    event.preventDefault()
    const used = stock.map((food, i) => ({ item_id: food.item_id!, quantity: readNumber(amounts[i]) ?? (amounts[i].trim() ? -1 : 0), left: food.quantity_left ?? 0 }))
    if (used.some(({ quantity, left }) => quantity < 0 || quantity > left || (quantity > 0 && quantity < 0.01))) return setProblem('amount')
    const bought = buys
      .filter(({ didBuy }) => didBuy)
      .map((buy) => ({ ...buy, basic: isBasic(buy.food), quantity: toStored(readNumber(buy.amount) ?? 0, buy.unit), paid: buy.price.trim() ? readNumber(buy.price) : null }))
    if (bought.some(({ basic, quantity }) => !basic && (quantity < 0.01 || quantity > 999_999))) return setProblem('amount')
    if (bought.some(({ price, paid }) => price.trim() && (paid === null || paid > 999_999))) return setProblem('price')
    if (!used.some(({ quantity }) => quantity > 0) && !bought.some(({ basic }) => !basic)) return setProblem('nothing')
    setProblem(null)
    setBusy(true)
    try {
      await cookDish({
        request_id: requestId,
        dish_id: dish.id,
        servings: eaten,
        used: used.filter(({ quantity }) => quantity > 0).map(({ item_id, quantity }) => ({ item_id, quantity })),
        bought: bought.map(({ id, food, basic, quantity, unit, paid, date }) => ({
          id,
          ingredient_id: food.ingredient_id!,
          quantity: basic ? 1 : quantity,
          unit: basic ? 'piece' : typedUnits[unit].stored,
          price: paid,
          expires_on: basic ? null : date || null,
          expiry_is_approx: !basic && Boolean(date) && changes[food.ingredient_id!]?.date === undefined, // our own guess, unless they chose it
        })),
      })
      onDone()
    } catch (error) {
      const code = problemCode(error)
      setProblem(code === 'bad_request' ? 'amount' : code && code in text.problems ? (code as keyof typeof text.problems) : 'offline')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} noValidate aria-labelledby="used" className="mt-9 grid max-w-2xl gap-5 rounded-xl border border-line bg-panel px-5 py-5 text-ink">
      <div>
        <h2 id="used" ref={top} tabIndex={-1} className="scroll-mt-6 text-2xl font-medium outline-none">
          {text.title}
        </h2>
        <p className="text-[17px] text-sub">{text.about}</p>
      </div>
      {stock.map((food, i) => (
        <label key={food.item_id} className="grid grid-cols-[1fr_8.5rem] items-center gap-x-4">
          <span className="min-w-0">
            <span className="block font-medium break-words">{food.name}</span>
            <span className="block text-[17px] text-sub">{text.of(amountInWords(food.quantity_left ?? 0, food.unit as Unit, food.unit_label))}</span>
          </span>
          <span className="flex items-center gap-2">
            <input
              value={amounts[i]}
              onChange={(event) => setAmounts(amounts.map((other, n) => (n === i ? event.target.value : other)))}
              aria-label={text.amount(food.name)}
              inputMode="decimal"
              autoComplete="off"
              className={box}
            />
            <span className="shrink-0 text-[17px]">{food.unit === 'piece' ? labelInWords(food.unit_label ?? '') : en.groceries.units[food.unit as Unit]}</span>
          </span>
        </label>
      ))}

      {buys.length > 0 && <h3 className="text-xl font-medium">{text.bought}</h3>}
      {buys.map(({ food, didBuy, amount, unit, price, date }) => (
        <fieldset key={food.ingredient_id} className="grid gap-3 border-t border-line pt-3">
          <label className="flex min-h-12 items-center gap-3 font-medium">
            <input type="checkbox" checked={didBuy} onChange={(event) => change(food, { didBuy: event.target.checked })} className="size-6 shrink-0 accent-accent" />
            {text.didBuy(food.name)}
          </label>
          {!didBuy && <p className="text-[17px] text-sub">{text.notBought}</p>}
          {didBuy && (
            <>
              {!isBasic(food) && (
                <label className="grid gap-1.5 text-[17px] text-sub">
                  {text.howMuch}
                  <span className="grid grid-cols-2 gap-3">
                    <input value={amount} onChange={(event) => change(food, { amount: event.target.value })} inputMode="decimal" autoComplete="off" className={box} />
                    <UnitPicker food={food} unit={unit} known={known} onUnit={(unit) => change(food, { unit })} />
                  </span>
                </label>
              )}
              <label className="grid gap-1.5 text-[17px] text-sub">
                {text.price}
                <input value={price} onChange={(event) => change(food, { price: event.target.value })} inputMode="decimal" autoComplete="off" className={box} />
              </label>
              {!isBasic(food) && (
                <label className="grid gap-1.5 text-[17px] text-sub">
                  {text.lasts}
                  <input type="date" value={date ?? ''} onChange={(event) => change(food, { date: event.target.value })} className={box} />
                </label>
              )}
            </>
          )}
        </fieldset>
      ))}

      <fieldset className="grid gap-2.5">
        <legend className="mb-1.5 font-medium">{text.eaten}</legend>
        <div className="flex flex-wrap gap-2.5">
          {([1, 0.5] as const).map((part) => (
            <button
              key={part}
              type="button"
              aria-pressed={eaten === part}
              onClick={() => setEaten(part)}
              className={`min-h-12 rounded-full border px-5 font-medium ${eaten === part ? 'border-ink bg-ink text-page' : 'border-sub'}`}
            >
              {text.parts[part]}
            </button>
          ))}
        </div>
        {eaten === 0.5 && <p className="text-[17px] text-sub">{text.halfNote}</p>}
      </fieldset>

      {problem && (
        <p role="alert" className="text-alert">
          {text.problems[problem]}
        </p>
      )}
      <button type="submit" disabled={busy} className="h-15 w-full rounded-full bg-accent text-xl font-medium text-on-accent disabled:opacity-60">
        {busy ? text.saving : text.save}
      </button>
      <button type="button" disabled={busy} onClick={onCancel} className="min-h-12 justify-self-start underline underline-offset-4">
        {en.groceries.cancel}
      </button>
    </form>
  )
}

/** Only units we can weigh for this grocery. */
function unitsFor(food: Food, grocery: Known | undefined): TypedUnit[] {
  if (grocery?.unit === 'ml' || food.ml != null) return ['ml', 'litre']
  return grocery?.unit === 'piece' ? ['piece', 'g', 'kg'] : ['g', 'kg']
}

/** What the recipe needs, as a start: whole pieces or bunches, or the same weight. */
function usualAmount(food: Food, grocery: Known | undefined): { amount: string; unit: TypedUnit } {
  if (food.ml != null) return { amount: String(food.ml), unit: 'ml' }
  if (grocery?.unit === 'piece') return { amount: String(Math.max(1, Math.ceil(food.pieces ?? 1))), unit: 'piece' }
  const { amount, unit } = toTyped(Math.ceil(food.grams), 'g')
  return { amount: String(amount), unit }
}

function UnitPicker({ food, unit, known, onUnit }: { food: Food; unit: TypedUnit; known: Known[]; onUnit: (unit: TypedUnit) => void }) {
  const grocery = known.find(({ id }) => id === food.ingredient_id)
  return (
    <select value={unit} aria-label={en.groceries.unit} onChange={(event) => onUnit(event.target.value as TypedUnit)} className={box}>
      {unitsFor(food, grocery).map((key) => (
        <option key={key} value={key}>
          {key === 'piece' ? labelInWords(grocery?.unit_label ?? en.groceries.units.piece) : en.groceries.units[key]}
        </option>
      ))}
    </select>
  )
}
