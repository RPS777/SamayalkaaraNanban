import { useCallback, useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { finishBasic, haveBasic, problemCode, suggestDishes, voiceToText, type Schemas } from '../api/client'
import { Screen } from '../components/Screen'
import { TodayLine } from '../components/TodayLine'
import { DishFacts } from '../cook/DishFacts'
import { checkOf, tasteLine } from '../cook/taste'
import { amountOf, gramsOf, noteInWords, priceOf, toBuy } from '../cook/inWords'
import { rupees } from '../groceries/amounts'
import { nameOf, useKnown } from '../groceries/useKnown'
import { words as en } from '../text'
import { MicButton } from '../voice/MicButton'

const text = en.cook
const pill = 'min-h-12 rounded-full border border-sub px-5 font-medium text-ink disabled:opacity-60'

/** What was asked and found. `seen` holds every dish shown, so "Something else" never repeats one. */
export type Cooking = { wish: string; found: Schemas['Suggestions'] | null; seen: string[]; using: Using | null }
/** Something from "Use soon" that every dish must have. Until they ask for something else. */
export type Using = { id: string; ingredientId: number | null; name: string }
type Skip = 'sweet' | 'spicy'
type Props = { cooking: Cooking; onCooking: Dispatch<SetStateAction<Cooking>> }

export function Cook({ cooking, onCooking }: Props) {
  const { wish, found, seen, using } = cooking
  const known = useKnown()
  const navigate = useNavigate()
  const { cooked, skipTaste, use } = (useLocation().state as { cooked?: string; skipTaste?: Skip; use?: Using } | null) ?? {}
  const [today, setToday] = useState<Schemas['Today'] | null>(null)
  const onToday = useCallback((now: Schemas['Today']) => setToday(now), [])
  const skipped = useRef(false)
  const [message] = useState(cooked ? en.today.saved(cooked) : '')
  const [state, setState] = useState<'ready' | 'asking' | 'noMore' | keyof typeof text.problems>('ready')
  const [timesAsked, setTimesAsked] = useState(0)
  const results = useRef<HTMLElement>(null)
  const asking = state === 'asking'

  // Say "saved" once, not again after a refresh
  useEffect(() => {
    if (!cooked) return
    window.scrollTo(0, 0) // the message is at the top
    navigate('.', { replace: true, state: null })
  }, [cooked, navigate])

  // After the dishes are drawn. On a phone they are below the form.
  useEffect(() => {
    if (timesAsked) results.current?.scrollIntoView({ block: 'start' })
  }, [timesAsked])

  async function ask(how: { somethingElse?: boolean; onlyStock?: boolean; skipTaste?: Skip; using?: Using | null; fromHome?: boolean } = {}) {
    const must = how.using === undefined ? using : how.using
    const saidWish = how.using || how.fromHome ? '' : wish // an old wish may not fit with it
    if (must !== using || saidWish !== wish) onCooking((now) => ({ ...now, wish: saidWish, using: must }))
    setState('asking')
    try {
      const answer = await suggestDishes({
        wish: saidWish.trim() || null,
        must_use_item_ids: must ? [must.id] : [],
        only_in_stock: Boolean(how.onlyStock || how.fromHome),
        skip_taste: how.skipTaste ?? null,
        skip_dish_ids: how.somethingElse ? seen.slice(-30) : [],
      })
      // Nothing new: keep the dishes that are already here
      if (how.somethingElse && answer.outcome !== 'dishes') return setState('noMore')
      const shown = answer.dishes.map(({ id }) => id)
      onCooking((now) => ({ ...now, found: answer, seen: how.somethingElse ? [...now.seen, ...shown] : shown }))
      setState('ready')
      setTimesAsked((times) => times + 1)
    } catch (error) {
      const code = problemCode(error)
      setState(code === 'app_busy' || code === 'ai_failed' ? code : 'offline')
    }
  }

  // Sent here from a dish that was one too many, or from "Use soon" on Home
  useEffect(() => {
    if ((!skipTaste && !use) || skipped.current) return
    skipped.current = true
    navigate('.', { replace: true, state: null })
    ask(use ? { using: use } : { somethingElse: true, skipTaste })
  })

  async function addSpoken(clip: Blob) {
    const { text: said } = await voiceToText(clip)
    onCooking((now) => ({ ...now, wish: said.slice(0, 300) }))
  }

  /** Saved at once, the same as in Kitchen. */
  async function setMissing(id: number, gone: boolean) {
    setState('ready')
    try {
      const basic = await (gone ? finishBasic(id) : haveBasic(id))
      onCooking((now) => now.found ? { ...now, found: { ...now.found, basics: now.found.basics.map((other) => (other.ingredient_id === id ? basic : other)) } } : now)
    } catch {
      setState('offline')
    }
  }

  const wished = found?.wish
  const missing = wished?.result === 'needs_shopping'
  const whatNow = (
    <button type="button" disabled={asking} onClick={() => ask({ fromHome: true, using: null })} className={pill}>
      {text.wished.now}
    </button>
  )

  return (
    <Screen heading="cook">
      <div className="mb-5">
        <TodayLine message={message} onToday={onToday} />
      </div>
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          ask({ using: null })
        }}
        className="card grid max-w-2xl gap-4 p-5"
      >
        <div className="grid gap-1.5">
          <label htmlFor="wish" className="text-ink">
            {text.wish}
          </label>
          <MicButton
            onClip={addSpoken}
            asks={text.mic}
            inside={
              <input
                id="wish"
                value={wish}
                onChange={(event) => onCooking((now) => ({ ...now, wish: event.target.value }))}
                placeholder={text.wishExample}
                maxLength={300}
                autoComplete="off"
                enterKeyHint="search"
                className="h-15 w-full min-w-0 rounded-full border border-sub bg-panel pr-16 pl-5 text-ellipsis text-ink placeholder:text-[17px]"
              />
            }
          />
        </div>
        <button type="submit" disabled={asking} className="h-15 w-full rounded-full bg-accent text-xl font-medium text-on-accent disabled:opacity-60">
          {asking ? text.asking : text.ask}
        </button>
      </form>

      <p role="status" className={asking && using ? 'mt-5 text-ink' : 'sr-only'}>
        {asking ? (using ? text.askingWith(using.name) : text.asking) : ''}
      </p>
      {state !== 'ready' && state !== 'asking' && (
        <p role="alert" className="mt-5 text-alert">
          {state === 'noMore' ? text.noMore : text.problems[state]}
        </p>
      )}

      {found && (
        <section ref={results} aria-labelledby="ideas" className={`mt-9 scroll-mt-6 transition-opacity duration-200 ${asking ? 'opacity-60' : ''}`}>
          {found.outcome === 'dishes' ? (
            <>
              <h2 id="ideas" className="mb-4 text-3xl font-bold text-ink">
                {missing ? (wished?.dish ? text.wished.cant(wished.dish) : text.wished.cantTaste[wished?.taste ?? 'neither']) : text.found(found.dishes.length)}
              </h2>
              {missing && <p className="mb-4 max-w-2xl text-ink">{text.wished.why}</p>}
              {using && !asking && !found.dishes.some((dish) => uses(dish, using)) && <p className="mb-3">{text.notUsed(using.name)}</p>}
              {/* On a phone, swipe through them. What is missing can be long, so then they are full width, one below the other. A new key starts at the first dish again. */}
              <ul
                key={found.dishes[0]?.id}
                className={
                  missing || found.dishes.length === 1
                    ? 'grid items-start gap-4 lg:grid-cols-3'
                    : 'relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-6 max-lg:*:w-[85%] max-lg:*:max-w-96 max-lg:*:shrink-0 max-lg:*:snap-start lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0'
                }
              >
                {inOrder(found.dishes, today).map((dish, i) => (
                  <DishCard key={dish.id} place={i} dish={dish} check={checkOf(dish, today)} asking={asking} explain={missing} onOnlyStock={() => ask({ onlyStock: true })} />
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {(missing || wished?.dish) && whatNow}
                {!wished?.dish && (
                  <button type="button" disabled={asking} onClick={() => ask({ somethingElse: true })} className={pill}>
                    {text.somethingElse}
                  </button>
                )}
              </div>
            </>
          ) : wished ? (
            <div id="ideas" className="max-w-2xl text-ink">
              <p className="mb-5 wrap-anywhere">
                {!wished.dish ? text.wished.notFoundTaste[wished.taste] : wished.result === 'not_for_you' ? text.wished.notForYou(wished.dish) : text.wished.notFound(wished.dish)}
              </p>
              {whatNow}
            </div>
          ) : (
            <div id="ideas" className="max-w-2xl text-ink">
              <p>{found.outcome === 'empty_kitchen' ? text.empty : text.nothing}</p>
              {found.outcome === 'nothing_possible' && found.shopping_list.length > 0 && <p className="mt-2">{text.pickUp(found.shopping_list.join(', '))}</p>}
              <Link to="/add" className="mt-5 inline-flex h-13 items-center rounded-full border border-alert px-6 font-medium text-alert">
                {en.addGroceries}
              </Link>
            </div>
          )}

          {(found.left_out ?? []).map(({ name, add_as }, i) => (
            <p key={i} className="mt-4 max-w-2xl text-[17px]">
              {text.leftOut(name, en.groceries.units[add_as])}
            </p>
          ))}

          {found.outcome !== 'empty_kitchen' && (
            <details className="card mt-6 max-w-2xl px-5 py-2 text-ink">
              <summary className="min-h-12 cursor-pointer py-2.5 font-medium">{text.missing}</summary>
              <p className="text-[17px] text-sub">{text.missingHint}</p>
              <ul className="grid grid-cols-2 gap-x-4 py-2">
                {found.basics.map(({ ingredient_id: id, name, at_home, expired }) => (
                  <li key={id}>
                    <label className="flex min-h-12 items-center gap-3">
                      <input type="checkbox" checked={!at_home} disabled={expired} onChange={(event) => setMissing(id, event.target.checked)} className="size-6 shrink-0 accent-accent" />
                      <span>
                        {shownName(known, id, name)}
                        {expired && <span className="block text-[17px] text-alert">{text.basicExpired}</span>}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
    </Screen>
  )
}

function shownName(known: Schemas['KnownGrocery'][], id: number, name: string) {
  const grocery = known.find((other) => other.id === id)
  return grocery ? nameOf(grocery) : name
}

const uses = (dish: Schemas['Dish'], { id, ingredientId }: Using) =>
  dish.ingredients.some((part) => part.item_id === id || (ingredientId !== null && part.ingredient_id === ingredientId))

/** Blocked ones last. Counted again after every meal. */
const inOrder = (dishes: Schemas['Dish'][], today: Schemas['Today'] | null) =>
  dishes.toSorted((a, b) => Number(checkOf(a, today).result === 'block') - Number(checkOf(b, today).result === 'block'))

/** `explain`: they asked for this one, so say exactly why it can't be cooked yet. */
function DishCard({ dish, place, check, asking, explain, onOnlyStock }: { dish: Schemas['Dish']; place: number; check: Schemas['TasteCheck']; asking: boolean; explain: boolean; onOnlyStock: () => void }) {
  const buy = toBuy(dish)
  const locked = check.result === 'block'
  const price = priceOf(buy)
  return (
    // One after another, a moment apart
    <li style={{ transitionDelay: `${place * 50}ms` }} className="appear card flex flex-col gap-3 p-5 text-ink">
      <h3 className="text-[26px] leading-tight font-bold wrap-anywhere">{dish.name}</h3>
      <DishFacts dish={dish} />
      {locked && <p className="font-medium text-alert">{en.taste.locked}</p>}
      {check.result === 'nudge' && <p className="text-alert">{tasteLine(dish.taste, check, 'card')}</p>}
      <p className="font-mono text-sm text-sub">{text.tags[dish.per_serving.tag].name}</p>
      {/* The same for every dish, so these are on the recipe itself, not on every card */}
      {(dish.notes ?? [])
        .filter(({ kind }) => kind !== 'check_labels' && kind !== 'oil_allergy')
        .map((note) => (
          <p key={note.kind} className="text-[17px] text-sub">
            {noteInWords(note)}
          </p>
        ))}
      {explain && <Missing dish={dish} />}
      {buy.length > 0 && !explain && <p className="text-alert">{text.needs(buy.map(({ name }) => name).join(', '), price === null ? null : rupees(price))}</p>}
      <div className="mt-auto flex flex-wrap gap-2.5 pt-1 text-lg">
        <Link to={`/cook/${dish.id}`} aria-label={`${locked ? en.taste.why : text.open}: ${dish.name}`} className={`inline-flex min-h-12 items-center rounded-full px-6 font-medium ${locked ? 'border border-sub' : 'bg-ink text-page'}`}>
          {locked ? en.taste.why : text.open}
        </Link>
        {buy.length > 0 && !locked && !explain && (
          <button type="button" disabled={asking} onClick={onOnlyStock} className={pill}>
            {text.onlyStock}
          </button>
        )}
      </div>
    </li>
  )
}

/** What they have, and everything that is missing, with the reason when it is on their shelf. */
function Missing({ dish }: { dish: Schemas['Dish'] }) {
  const buy = toBuy(dish)
  const have = [...new Set(dish.ingredients.filter(({ status }) => status === 'in_stock').map(({ name }) => name))]
  return (
    <div className="grid gap-2">
      {have.length > 0 && <p>{text.wished.have(have.join(', '))}</p>}
      <p className="font-medium text-alert">{text.wished.missing(buy.length)}</p>
      <ul className="grid list-disc gap-1.5 pl-5">
        {buy.map((food, i) => {
          const more = [text.wished.reasons[food.why_buy ?? 'not_at_home'](gramsOf(food.grams_at_home ?? null)), food.about_price == null ? '' : text.wished.price(rupees(food.about_price))].filter(Boolean)
          return (
            <li key={i}>
              {food.name}, {amountOf(food)}
              {more.length > 0 && <span className="block text-[17px] text-sub">{more.join(' · ')}</span>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
