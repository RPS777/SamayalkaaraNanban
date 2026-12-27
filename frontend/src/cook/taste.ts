import type { Schemas } from '../api/client'
import { words as en } from '../text'

const text = en.taste
type Today = Schemas['Today']
type Check = Schemas['TasteCheck']
type Taste = Schemas['Dish']['taste']

/** The dish's check, by the newest count. The server did the sums. */
export const checkOf = (dish: Schemas['Dish'], today: Today | null): Check =>
  !today ? dish.taste_check : dish.taste === 'neither' ? { result: 'ok', number: null } : today.taste_checks[dish.taste]

/** What Nanban says about one more of this taste. */
export function tasteLine(taste: Taste, { result, number }: Check, where: 'card' | 'dish') {
  if (taste === 'neither' || result === 'ok' || !number) return ''
  if (result === 'block') return number === 1 ? text.never[taste] : text.block[taste]
  if (where === 'card') return text.card[taste](number)
  const lines = text.nudge[taste]
  return lines[(number + new Date().getDate()) % lines.length](number) // another one tomorrow
}

/** After eating outside: said only when the limit is reached. */
export function limitReached(today: Today, taste: Taste) {
  if (taste === 'neither' || !today.counted_tastes.includes(taste)) return ''
  const count = today[`${taste}_count`]
  return count >= today.taste_limit ? text.reached[taste](count) : ''
}

/** Such as "Sweet: 2 of 3". Nothing until there is something to count. */
export const tasteCounts = (today: Today) =>
  today.counted_tastes
    .filter((taste) => today[`${taste}_count`] > 0)
    .map((taste) => {
      const count = today[`${taste}_count`]
      const isFull = count >= today.taste_limit
      return { taste, isFull, line: text[isFull ? 'full' : 'counts'][taste](count, today.taste_limit) }
    })
