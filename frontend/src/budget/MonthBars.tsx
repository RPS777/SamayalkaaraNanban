import type { Schemas } from '../api/client'
import { rupees } from '../groceries/amounts'
import { words as en } from '../text'
import { monthInWords } from './months'

const text = en.budget
const TALLEST = 120 // pixels
type Props = { months: Schemas['Budget']['months']; open: string; onOpen: (month: string) => void }

const tidy = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: n < 100 ? 1 : 0 })

/** ₹850, ₹12.4k or ₹1.2L, to fit above a column. The exact amounts are in the column's label, and above after a tap. */
const short = (amount: number) => (amount < 999.5 ? rupees(Math.round(amount)) : amount < 99_950 ? `₹${tidy(amount / 1000)}k` : `₹${tidy(amount / 100_000)}L`)

/** One column a month, split in two. Tapping one opens that month. */
export function MonthBars({ months, open, onOpen }: Props) {
  const most = Math.max(...months.map(({ groceries, outside }) => groceries + outside), 1)
  const height = (amount: number) => Math.max(3, (amount / most) * TALLEST) // even a small amount can be seen
  return (
    <section aria-labelledby="months" className="card p-5">
      <h2 id="months" className="text-2xl font-medium text-ink">
        {text.months}
      </h2>
      {months.length > 1 && <p className="text-[17px]">{text.monthsHint}</p>}
      <ul className="mt-3 flex gap-1 text-ink">
        {months.map(({ month, groceries, outside }) => {
          const label = text.monthLabel(monthInWords(month, 'long'), rupees(groceries), rupees(outside))
          const isOpen = month === open
          return (
            <li key={month} className="max-w-24 min-w-0 flex-1">
              <button
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={isOpen}
                onClick={() => onOpen(month)}
                className={`flex w-full flex-col items-center rounded-xl py-2 hover:bg-page ${isOpen ? 'bg-page font-bold' : ''}`}
              >
                <span className="flex flex-col items-center justify-end gap-0.5" style={{ height: TALLEST + 26 }}>
                  <span className="text-[13px] leading-5 tabular-nums">{short(groceries + outside)}</span>
                  {outside > 0 && <span className="w-6 rounded-t bg-outside" style={{ height: height(outside) }} />}
                  {groceries > 0 && <span className={`w-6 bg-groceries ${outside > 0 ? '' : 'rounded-t'}`} style={{ height: height(groceries) }} />}
                </span>
                <span className="flex w-full justify-center border-t border-line pt-1.5 whitespace-nowrap text-[15px] leading-5 max-lg:[:lang(ta)_&]:text-[12px]">{monthInWords(month, 'short')}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p aria-hidden="true" className="mt-3 flex flex-wrap gap-x-5 text-[17px]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-groceries" />
          {text.groceries}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-outside" />
          {text.outside}
        </span>
      </p>
    </section>
  )
}
