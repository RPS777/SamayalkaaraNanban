import { useEffect, useState } from 'react'
import { getKnownGroceries } from '../api/client'
import { nameLanguage } from '../text'
import type { Known } from './GroceryForm'

/** A known grocery's name in the chosen language. */
export const nameOf = (grocery: Known) => grocery.names[nameLanguage] ?? grocery.name

/** Common groceries, for suggestions. Without them people can still type everything themselves. */
export function useKnown(): Known[] {
  const [known, setKnown] = useState<Known[]>([])
  useEffect(() => {
    getKnownGroceries().then(
      // A backend from before the ingredient list sends no IDs or names. Without this check, the whole screen would crash.
      ({ groceries }) => setKnown(groceries.every(({ id, names }) => id && names) ? groceries : []),
      () => {},
    )
  }, [])
  return known
}

/** Only a full match counts, so "milk powder" never gets milk's two days. */
export function findKnown(known: Known[], typed: string) {
  const name = typed.trim().toLowerCase()
  return known.find((grocery) => [grocery.name, ...grocery.other_names, ...Object.values(grocery.names)].some((other) => other.toLowerCase() === name))
}
