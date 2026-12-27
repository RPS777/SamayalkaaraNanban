import { useEffect, useState } from 'react'
import { getKnownGroceries } from '../api/client'
import type { Known } from './GroceryForm'

/** Common groceries, for suggestions. Without them people can still type everything themselves. */
export function useKnown(): Known[] {
  const [known, setKnown] = useState<Known[]>([])
  useEffect(() => {
    getKnownGroceries().then(
      (answer) => setKnown(answer.groceries),
      () => {},
    )
  }, [])
  return known
}
