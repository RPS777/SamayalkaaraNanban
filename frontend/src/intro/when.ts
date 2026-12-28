// When the opening plays, and which one. Decided once, as the page loads.
import type { Length } from './scene'

const QUIET = 'anjaraipetti-no-opening'

/** Nobody with something on the stove should wait, and people who prefer less motion never get it. */
const isQuietPage = () => /^\/(privacy|cook\/[^/]+\/steps)\/?$/.test(location.pathname)
const wantsStillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function decide(): Length | null {
  let isOurOwnReload = false
  try {
    isOurOwnReload = sessionStorage.getItem(QUIET) !== null
    sessionStorage.removeItem(QUIET)
  } catch {
    // Private browsing may block this. Then it just plays
  }
  if (isOurOwnReload || isQuietPage() || wantsStillness()) return null
  if (new URLSearchParams(location.search).has('code')) return 'short' // back from signing in with Google
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return visit?.type === 'reload' || visit?.type === 'back_forward' ? 'short' : 'full'
}

export const firstOpening = decide()
export const afterSignOut = (): Length | null => (isQuietPage() || wantsStillness() ? null : 'full')

/** Call this before the app reloads itself, so that it doesn't look like a new visit. */
export function skipNextOpening() {
  try {
    sessionStorage.setItem(QUIET, 'yes')
  } catch {
    // It plays once more than it should. That's fine
  }
}
