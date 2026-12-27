import type { Schemas } from '../api/client'
import { rupees } from '../groceries/amounts'
import { words as en } from '../text'
import { monthInWords } from './months'

const text = en.budget
type Props = { months: Schemas['Budget']['months']; open: string; onOpen: (month: string) => void }

/** One bar a month, split in two. Each has its total in words, and tapping it shows the two parts above. */
export function MonthBars({ months, open, onOpen }: Props) {
  const most = Math.max(...months.map(({ groceries, outside }) => groceries + outside), 1)
  return (
    <section aria-labelledby="months">
      <h2 id="months" className="text-2xl font-medium text-ink">
        {text.months}
      </h2>
      {months.length > 1 && <p className="text-[17px]">{text.monthsHint}</p>}
      <p aria-hidden="true" className="mt-2 flex flex-wrap gap-x-5 text-[17px]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-groceries" />
          {text.groceries}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-outside" />
          {text.outside}
        </span>
      </p>
      <ul className="mt-3 overflow-hidden rounded-xl border border-line bg-panel text-ink">
        {months.map(({ month, groceries, outside }) => {
          const label = text.monthLabel(monthInWords(month, 'long'), rupees(groceries), rupees(outside))
          return (
            <li key={month} className="border-b border-line last:border-0">
              <button
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={month === open}
                onClick={() => onOpen(month)}
                className={`grid min-h-13 w-full grid-cols-[4.5rem_1fr_5.5rem] items-center gap-3 px-4 py-2 text-left hover:bg-page ${month === open ? 'font-bold' : ''}`}
              >
                <span>{monthInWords(month, 'short')}</span>
                <span className="flex h-4 gap-0.5">
                  {groceries > 0 && <span className={`bg-groceries ${outside > 0 ? '' : 'rounded-r'}`} style={{ width: `${(groceries / most) * 100}%` }} />}
                  {outside > 0 && <span className="rounded-r bg-outside" style={{ width: `${(outside / most) * 100}%` }} />}
                </span>
                <span className="text-right tabular-nums">{rupees(Math.round(groceries + outside))}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
