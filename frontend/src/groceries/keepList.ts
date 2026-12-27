// Keeps the unsaved grocery list while the page reloads for a new language.
import type { Draft } from '../screens/AddGroceries'

const KEY = 'nanban-unsaved-groceries'

/** Call just before the reload. The email makes sure nobody else signing in here sees the list. */
export function keepList(email: string, list: Draft[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ email, list }))
  } catch {
    // No storage, so the list is lost. The language still changes.
  }
}

export function keptList(email: string): Draft[] {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    return kept?.email === email ? kept.list : []
  } catch {
    return []
  }
}

export function forgetKeptList() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was kept
  }
}
