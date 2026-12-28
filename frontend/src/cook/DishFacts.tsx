import type { Schemas } from '../api/client'
import { words as en } from '../text'
import { kcalOf } from './inWords'

const text = en.cook
const icons = {
  time: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5V12l3 2',
  kcal: 'M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.5-4 2.5-5.5.5 1.5 1 2 2 2.5C10.5 8 11 5 12 3Z',
}

/** Time, calories and taste as tags, on the card and on the recipe. */
export function DishFacts({ dish }: { dish: Schemas['Dish'] }) {
  const kcal = kcalOf(dish)
  const taste = text.tastes[dish.taste]
  return (
    <ul className="flex flex-wrap gap-2 text-[17px] font-medium text-ink">
      <Fact icon={icons.time}>{text.minutes(dish.minutes)}</Fact>
      {kcal && <Fact icon={icons.kcal}>{kcal}</Fact>}
      {taste && <Fact>{taste}</Fact>}
    </ul>
  )
}

function Fact({ icon, children }: { icon?: string; children: string }) {
  return (
    <li className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-page px-2.5 whitespace-nowrap">
      {icon && (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon} />
        </svg>
      )}
      {children}
    </li>
  )
}
