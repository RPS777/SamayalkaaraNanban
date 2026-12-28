import type { Schemas } from '../api/client'
import { rupees } from '../groceries/amounts'
import { words as en } from '../text'

const text = en.budget

/** The month's total, with one bar for groceries and outside food. This month, with a budget, the whole bar is the budget. */
export function SpentCard({ budget }: { budget: Schemas['Budget'] }) {
  const { groceries, outside, spent, without_price, warning, days_left } = budget
  const limit = days_left === null ? null : budget.monthly_budget // a past month had no budget that we know of
  const whole = Math.max(spent, limit ?? 0, 1)
  const width = (amount: number) => ({ width: `${(amount / whole) * 100}%` })
  return (
    <section aria-labelledby="spent" className="card p-5">
      <h2 id="spent">{text.spent}</h2>
      <p className={`font-bold tracking-tight wrap-anywhere text-ink ${rupees(spent).length > 10 ? 'text-4xl' : 'text-6xl'}`}>{rupees(spent)}</p>

      <div aria-hidden="true" className="relative mt-4">
        <div className="flex h-5 gap-0.5 overflow-hidden rounded-full bg-line">
          {groceries > 0 && <div className="bg-groceries" style={width(groceries)} />}
          {outside > 0 && <div className="bg-outside" style={width(outside)} />}
        </div>
        {/* Over the budget: a line where it ended */}
        {limit !== null && spent > limit && <div className="absolute -inset-y-1.5 w-1 -translate-x-1/2 rounded bg-ink" style={{ left: `${(limit / whole) * 100}%` }} />}
      </div>
      {limit !== null && (
        <p className={`mt-3 ${warning ? 'font-medium text-alert' : 'text-ink'}`}>
          {warning === 'over' ? text.limit.over(rupees(spent - limit)) : warning === 'near' ? text.limit.near(rupees(limit - spent), days_left ?? 1) : text.limit.left(rupees(limit - spent), rupees(limit))}
        </p>
      )}

      <dl className="mt-4 flex flex-wrap gap-2.5 text-ink">
        {[
          { name: text.groceries, amount: groceries, colour: 'bg-groceries' },
          { name: text.outside, amount: outside, colour: 'bg-outside' },
        ].map(({ name, amount, colour }) => (
          <div key={name} className="flex-[1_0_calc(50%-0.625rem)] rounded-2xl bg-page px-4 py-3">
            <dt className="flex items-center gap-2 text-[17px] text-sub">
              <span aria-hidden="true" className={`size-3 shrink-0 rounded-sm ${colour}`} />
              {name}
            </dt>
            <dd className="font-medium whitespace-nowrap">{rupees(amount)}</dd>
          </div>
        ))}
      </dl>
      {without_price > 0 && <p className="mt-3 text-[17px]">{text.noPrice(without_price)}</p>}
    </section>
  )
}
