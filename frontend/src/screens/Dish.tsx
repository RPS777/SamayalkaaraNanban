import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { correctTaste, getDish, problemCode, type Schemas } from '../api/client'
import { Screen } from '../components/Screen'
import { CookedCheck } from '../cook/CookedCheck'
import { DishFacts } from '../cook/DishFacts'
import { NutritionBars } from '../cook/NutritionBars'
import { amountOf, noteInWords } from '../cook/inWords'
import { unlockSound } from '../cook/sound'
import { EnoughToday } from '../cook/EnoughToday'
import { TastePicker } from '../cook/TastePicker'
import { rupees } from '../groceries/amounts'
import { words as en } from '../text'

const text = en.cook
type Props = {
  /** The other suggestions on the Cook screen. */
  ideas: Schemas['Dish'][]
  onChanged: (dish: Schemas['Dish']) => void
  onCooked: () => void
}
type Found = Schemas['Dish'] | 'loading' | 'gone' | 'failed'

/** One recipe. Its stock is checked again each time it opens. After cooking, the old suggestions no longer fit the kitchen. */
export function Dish(props: Props) {
  const { id = '' } = useParams()
  return <Recipe key={id} id={id} {...props} />
}

function Recipe({ id, ideas, onChanged, onCooked }: Props & { id: string }) {
  const [dish, setDish] = useState<Found>('loading')
  const finished = Boolean((useLocation().state as { finished?: boolean } | null)?.finished) // coming from the last step
  const [checking, setChecking] = useState(finished)
  const [anyway, setAnyway] = useState(finished) // they already decided
  const [tasteFailed, setTasteFailed] = useState(false)
  const [ticked, setTicked] = useState<number[]>([]) // only a cooking aid, never saved. Stock changes with "I cooked this"
  const navigate = useNavigate()

  useEffect(() => {
    if (dish !== 'loading') return
    let left = false
    getDish(id).then(
      (found) => left || setDish(found),
      (error) => {
        const code = problemCode(error)
        if (!left) setDish(code === 'not_found' || code === 'bad_request' ? 'gone' : 'failed')
      },
    )
    return () => {
      left = true
    }
  }, [dish, id])

  const back = (
    <Link to="/cook" className="inline-flex min-h-12 items-center text-ink underline underline-offset-4">
      {text.back}
    </Link>
  )

  if (typeof dish === 'string')
    return (
      <Screen heading="cook" title={ideas.find((idea) => idea.id === id)?.name}>
        {dish === 'loading' ? (
          <p role="status">{text.opening}</p>
        ) : (
          <div role="alert">
            <p>{dish === 'gone' ? text.gone : en.server.closed}</p>
            {dish === 'failed' && (
              <button type="button" onClick={() => setDish('loading')} className="mt-3 h-12 rounded-full bg-accent px-6 font-medium text-on-accent">
                {en.server.retry}
              </button>
            )}
          </div>
        )}
        {back}
      </Screen>
    )

  async function changeTaste(taste: Schemas['Dish']['taste']) {
    setTasteFailed(false)
    try {
      const changed = await correctTaste(id, taste)
      setDish(changed)
      onChanged(changed)
    } catch {
      setTasteFailed(true)
    }
  }

  const { per_serving: serving, taste_check: check } = dish
  const stopped = check.result === 'block' || (check.result === 'nudge' && !anyway)
  const notes = dish.notes ?? []
  return (
    <Screen heading="cook" title={dish.name}>
      <DishFacts dish={dish} />
      {notes.length > 0 && (
        <ul className="mt-4 grid max-w-2xl gap-2 rounded-xl border border-alert px-5 py-4 text-ink">
          {notes.map((note) => (
            <li key={note.kind}>{noteInWords(note)}</li>
          ))}
        </ul>
      )}

      {stopped && <EnoughToday dish={dish} ideas={ideas} onAnyway={() => setAnyway(true)} />}
      {!stopped && !checking && (
        <Link to={`/cook/${id}/steps`} state={{ name: dish.name }} onClick={unlockSound} className="mt-6 flex min-h-20 w-full max-w-2xl items-center justify-center gap-4 rounded-3xl bg-accent px-6 text-2xl font-bold text-on-accent">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-9 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
          </svg>
          {en.cooking.start}
        </Link>
      )}

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <section aria-labelledby="goes-in">
          <h2 id="goes-in" className="text-2xl font-medium text-ink">
            {text.ingredients}
          </h2>
          <p className="mb-3 text-[17px]">
            {text.forOne} {text.tickHint}
          </p>
          <ul className="card overflow-hidden text-ink">
            {dish.ingredients.map((food, i) => (
              <li key={i} className="border-b border-line last:border-0">
                <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3">
                  <input
                    type="checkbox"
                    checked={ticked.includes(i)}
                    onChange={() => setTicked((now) => (now.includes(i) ? now.filter((other) => other !== i) : [...now, i]))}
                    className="size-6 shrink-0 accent-accent"
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block font-medium wrap-anywhere ${ticked.includes(i) ? 'text-sub line-through' : ''}`}>{food.name}</span>
                    {food.status !== 'in_stock' && (
                      <span className={`block text-[17px] ${food.status === 'to_buy' ? 'text-alert' : 'text-sub'}`}>
                        {text.status[food.status]}
                        {food.about_price != null && `, ${rupees(food.about_price)}`}
                      </span>
                    )}
                  </span>
                  <span className="max-w-[45%] text-right">{amountOf(food)}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="how">
          <h2 id="how" className="mb-3 text-2xl font-medium text-ink">
            {text.steps}
          </h2>
          <ol lang={dish.language} className="grid list-decimal gap-4 pl-7 text-ink marker:font-medium">
            {dish.steps.map((step, i) => (
              <li key={i} className="pl-1.5">
                {step}
              </li>
            ))}
          </ol>
        </section>
      </div>

      {stopped ? null : checking ? (
        <CookedCheck
          dish={dish}
          onDone={() => {
            onCooked()
            navigate('/cook', { state: { cooked: dish.name } })
          }}
          onCancel={() => setChecking(false)}
        />
      ) : (
        <button type="button" onClick={() => setChecking(true)} className="mt-9 h-15 w-full max-w-2xl rounded-full bg-ink text-xl font-medium text-page">
          {text.cooked}
        </button>
      )}

      <div className="mt-9 max-w-2xl">
        <TastePicker label={en.taste.ask(dish.name)} value={dish.taste} onPick={changeTaste} />
        {tasteFailed && (
          <p role="alert" className="mt-2 text-alert">
            {en.taste.notSaved}
          </p>
        )}
      </div>

      <section aria-labelledby="serving" className="card mt-9 max-w-2xl p-5">
        <h2 id="serving" className="mb-3 text-2xl font-medium text-ink">
          {text.nutrition}
        </h2>
        <NutritionBars dish={dish} />
        <p className="text-[17px]">
          <span className="font-medium text-ink">{text.tags[serving.tag].name}.</span> {text.tags[serving.tag].about} {serving.kcal != null && en.profile.estimateNote}
        </p>
      </section>
      <div className="mt-6">{back}</div>
    </Screen>
  )
}
