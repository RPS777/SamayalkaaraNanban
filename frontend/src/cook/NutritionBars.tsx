import type { Schemas } from '../api/client'
import { words as en } from '../text'
import { gramsOf, kcalOf } from './inWords'

const text = en.cook
const names = Object.keys(text.nutrients) as (keyof typeof text.nutrients)[]

/** Calories large, then a bar for each nutrient. The bars compare them with the biggest one, because there is no daily target. */
export function NutritionBars({ dish }: { dish: Schemas['Dish'] }) {
  const serving = dish.per_serving
  if (serving.kcal == null) return null
  const most = Math.max(...names.map((name) => serving[name] ?? 0), 1)
  return (
    <>
      <p className="text-3xl font-bold text-ink">{kcalOf(dish)}</p>
      <dl className="my-4 grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3">
        {names.map((name) => (
          <div key={name} className="contents">
            <dt className="text-[17px]">{text.nutrients[name]}</dt>
            <dd aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-ink" style={{ width: `${((serving[name] ?? 0) / most) * 100}%` }} />
            </dd>
            <dd className="text-right font-medium whitespace-nowrap text-ink tabular-nums">{gramsOf(serving[name])}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
