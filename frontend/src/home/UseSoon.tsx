import { Link } from 'react-router-dom'
import type { Schemas } from '../api/client'
import { cupSpots } from '../components/cups'
import { Dabba } from '../components/Dabba'
import { lastDayInWords } from '../groceries/dates'
import type { Known } from '../groceries/GroceryForm'
import { nameOf } from '../groceries/useKnown'
import type { Using } from '../screens/Cook'
import { words as en } from '../text'

const text = en.home

/** While `items` is null it is loading, and keeps the space. What expires first, in the cups of the masala dabba and as a list. A tap asks for a dish with it. */
export function UseSoon({ items, known }: { items: Schemas['Item'][] | null; known: Known[] }) {
  if (items?.length === 0) return <p className="card p-5 text-ink">{text.noneSoon}</p>
  const shown = (items ?? []).slice(0, cupSpots.length).map((item) => {
    const grocery = known.find(({ id }) => id === item.ingredient_id)
    const name = grocery ? nameOf(grocery) : item.name
    return { item, name, to: { use: { id: item.id, ingredientId: item.ingredient_id, name } satisfies Using } }
  })
  return (
    <section aria-labelledby="use-soon" className="card p-5">
      <h2 id="use-soon" className="text-2xl font-medium text-ink">
        {text.useSoon}
      </h2>
      <p className="mb-4 text-[17px]">{text.useSoonAbout}</p>
      <div className="grid items-center gap-5 sm:grid-cols-2">
        {/* The list beside it has the same links, so keyboards and screen readers skip the picture */}
        <div aria-hidden="true" className="relative mx-auto w-full max-w-[290px]">
          <Dabba filled={shown.length} className="w-full" />
          {shown.map(({ item, name, to }, i) => (
            <Link key={item.id} to="/cook" state={to} tabIndex={-1} style={cupSpots[i]} className="absolute grid aspect-square w-1/4 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full">
              <span className={`max-w-[120%] truncate rounded-full bg-page py-0.5 font-medium text-ink ${name.length > 7 ? 'px-1 text-[13px]' : 'px-2 text-[15px]'}`}>{name}</span>
            </Link>
          ))}
        </div>
        {!items && (
          <div role="status" className="grid gap-2">
            <span className="sr-only">{en.server.checking}</span>
            {[1, 2, 3].map((row) => (
              <span key={row} className="h-17 rounded-2xl bg-page" />
            ))}
          </div>
        )}
        {items && (
          <ul className="grid min-w-0 grid-cols-1 gap-2 text-ink">
            {shown.map(({ item, name, to }) => (
              <li key={item.id}>
                <Link to="/cook" state={to} aria-label={`${text.cookWith(name)}. ${lastDayInWords(item.expires_on, item.expiry_is_approx)}`} className="block min-h-14 rounded-2xl bg-page px-4 py-2">
                  <span className="block font-medium wrap-anywhere">{name}</span>
                  <span className="block text-[17px] text-sub">{lastDayInWords(item.expires_on, item.expiry_is_approx)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
