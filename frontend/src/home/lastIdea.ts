import type { Schemas } from '../api/client'
import { checkOf } from '../cook/taste'

type Kitchen = Schemas['Kitchen']

/** The first suggested dish that can be cooked right now, with nothing to buy. Opening it checks everything again. */
export function lastIdea(ideas: Schemas['Dish'][], kitchen: Kitchen, today: Schemas['Today'] | null) {
  const usable = [...kitchen.use_soon, ...kitchen.fresh]
  const isHere = (part: Schemas['DishIngredient']) => {
    if (part.status === 'to_buy') return false
    if (part.status === 'staple') return kitchen.basics.some((basic) => basic.ingredient_id === part.ingredient_id && basic.at_home)
    return usable.some(({ id, quantity_left }) => id === part.item_id && quantity_left >= (part.quantity ?? 0))
  }
  return ideas.find((dish) => checkOf(dish, today).result === 'ok' && dish.ingredients.every(isHere))
}
