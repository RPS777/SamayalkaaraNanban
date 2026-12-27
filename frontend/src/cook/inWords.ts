// Turns a dish's numbers into the words people cook with.
import type { Schemas } from '../api/client'
import { words as en } from '../text'

const text = en.cook
type Ingredient = Schemas['DishIngredient']

const number = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 1 })
const whole = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 })
const QUARTERS: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' }

/** 1.5 is 1½. */
function count(n: number) {
  const part = QUARTERS[String(n % 1)] ?? ''
  return n < 1 && part ? part : `${Math.floor(n)}${part}`
}

/** Spoons before grams, because few people own a kitchen scale. */
export function amountOf({ grams, pieces, ml, teaspoons }: Ingredient): string {
  if (teaspoons === 0) return text.pinch
  if (teaspoons != null) return text.spoons(count(teaspoons), number(grams))
  if (pieces != null) return text.pieces(count(pieces), whole(grams))
  return ml != null ? text.ml(whole(ml)) : text.grams(whole(grams))
}

export const kcalOf = ({ per_serving }: Schemas['Dish']) => (per_serving.kcal == null ? null : text.kcal(whole(per_serving.kcal)))
export const gramsOf = (grams: number | null) => (grams == null ? '' : text.grams(whole(grams)))

/** Things to buy, once each. */
export const toBuy = (dish: Schemas['Dish']) => dish.ingredients.filter(({ status }) => status === 'to_buy')

/** A price only if every one of them is known. */
export function priceOf(foods: Ingredient[]): number | null {
  const prices = foods.map(({ about_price }) => about_price)
  return prices.every((price) => price != null) ? prices.reduce<number>((sum, price) => sum + (price ?? 0), 0) : null
}

export function noteInWords({ kind, about = [] }: Schemas['DishNote']): string {
  const allergies: Record<string, string> = en.profile.options.allergies
  return text.notes[kind](about.map((word) => (kind === 'oil_allergy' ? (allergies[word] ?? word) : word)).join(', '))
}
