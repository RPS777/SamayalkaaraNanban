import { Link } from 'react-router-dom'
import type { Schemas } from '../api/client'
import { words as en } from '../text'
import { tasteLine } from './taste'

const text = en.taste
type Props = { dish: Schemas['Dish']; ideas: Schemas['Dish'][]; onAnyway: () => void }

/** The limit is reached: a friendly line, another dish, and with a nudge, a way on. */
export function EnoughToday({ dish, ideas, onAnyway }: Props) {
  const isBlocked = dish.taste_check.result === 'block'
  const other = ideas.find(({ id, taste, taste_check: check }) => id !== dish.id && taste !== dish.taste && check.result === 'ok') // one that is really on offer
  return (
    <section role="status" className="mt-6 grid max-w-2xl gap-3 rounded-xl border border-alert bg-panel px-5 py-5 text-ink">
      <p className="text-2xl font-medium">{tasteLine(dish.taste, dish.taste_check, 'dish')}</p>
      {other && <p>{text.instead(other.name)}</p>}
      {isBlocked && <p className="text-[17px] text-sub">{text.canChange}</p>}
      {other ? (
        <Link to={`/cook/${other.id}`} className="flex min-h-15 items-center justify-center rounded-full bg-accent px-6 text-center text-xl font-medium text-on-accent">
          {other.name}
        </Link>
      ) : (
        <Link to="/cook" state={{ skipTaste: dish.taste }} className="flex min-h-15 items-center justify-center rounded-full bg-accent px-6 text-center text-xl font-medium text-on-accent">
          {text.somethingElse}
        </Link>
      )}
      {!isBlocked && (
        <button type="button" onClick={onAnyway} className="min-h-13 rounded-full border border-sub px-6 text-lg font-medium">
          {text.anyway}
        </button>
      )}
    </section>
  )
}
