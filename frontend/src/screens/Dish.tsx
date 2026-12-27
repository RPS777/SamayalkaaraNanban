import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { correctTaste, getDish, problemCode, type Schemas } from '../api/client'
import { Screen } from '../components/Screen'
import { CookedCheck } from '../cook/CookedCheck'
import { amountOf, gramsOf, kcalOf, noteInWords } from '../cook/inWords'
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
      <Screen heading="cook">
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
      <p className="text-ink">{[text.minutes(dish.minutes), kcalOf(dish), text.tastes[dish.taste]].filter(Boolean).join(' · ')}</p>
      {notes.length > 0 && (
        <ul className="mt-4 grid max-w-2xl gap-2 rounded-xl border border-alert px-5 py-4 text-ink">
          {notes.map((note) => (
            <li key={note.kind}>{noteInWords(note)}</li>
          ))}
        </ul>
      )}

      {stopped && <EnoughToday dish={dish} ideas={ideas} onAnyway={() => setAnyway(true)} />}
      {!stopped && !checking && (
        <Link to={`/cook/${id}/steps`} onClick={unlockSound} className="mt-6 flex h-15 w-full max-w-2xl items-center justify-center rounded-full bg-accent text-xl font-medium text-on-accent">
          {en.cooking.start}
        </Link>
      )}

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <section aria-labelledby="goes-in">
          <h2 id="goes-in" className="text-2xl font-medium text-ink">
            {text.ingredients}
          </h2>
          <p className="mb-3 text-[17px]">{text.forOne}</p>
          <ul className="overflow-hidden rounded-xl border border-line bg-panel text-ink">
            {dish.ingredients.map((food, i) => (
              <li key={i} className="flex items-center justify-between gap-4 border-b border-line px-5 py-3 last:border-0">
                <span className="min-w-0">
                  <span className="block font-medium break-words">{food.name}</span>
                  {food.status !== 'in_stock' && (
                    <span className={`block text-[17px] ${food.status === 'to_buy' ? 'text-alert' : 'text-sub'}`}>
                      {text.status[food.status]}
                      {food.about_price != null && `, ${rupees(food.about_price)}`}
                    </span>
                  )}
                </span>
                <span className="shrink-0">{amountOf(food)}</span>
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
        <button type="button" onClick={() => setChecking(true)} className="mt-9 h-15 w-full max-w-2xl rounded-full border border-sub text-xl font-medium text-ink">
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

      <section aria-labelledby="serving" className="mt-9 max-w-2xl">
        <h2 id="serving" className="mb-3 text-2xl font-medium text-ink">
          {text.nutrition}
        </h2>
        {serving.kcal != null && (
          <>
            <p className="text-ink">{kcalOf(dish)}</p>
            <dl className="my-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(Object.keys(text.nutrients) as (keyof typeof text.nutrients)[]).map((name) => (
                <div key={name} className="rounded-lg border border-line bg-panel px-4 py-3">
                  <dt className="text-[17px]">{text.nutrients[name]}</dt>
                  <dd className="font-medium text-ink">{gramsOf(serving[name])}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <p className="text-[17px]">
          <span className="font-medium text-ink">{text.tags[serving.tag].name}.</span> {text.tags[serving.tag].about} {serving.kcal != null && en.profile.estimateNote}
        </p>
      </section>
      <div className="mt-6">{back}</div>
    </Screen>
  )
}
