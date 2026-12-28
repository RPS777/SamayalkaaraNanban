import { useState } from 'react'
import { words as en } from '../text'

/** Light by default. The choice is remembered in this browser. */
export function ThemeSwitch() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')

  function flip() {
    const next = !dark
    setDark(next)
    document.documentElement.dataset.theme = next ? 'dark' : 'light'
    // The phone's own bar at the top follows the page
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.body).backgroundColor)
    try {
      localStorage.setItem('nanban-theme', next ? 'dark' : 'light')
    } catch {
      // Private browsing may block saving. The switch still works for this visit.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={en.darkTheme}
      onClick={flip}
      className="flex h-11 w-15 shrink-0 items-center rounded-full border border-sub px-1.5"
    >
      <span className={`flex size-7 items-center justify-center rounded-full bg-ink text-page motion-safe:transition-[translate] motion-safe:duration-200 motion-safe:ease-out ${dark ? 'translate-x-4.5' : ''}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-[2.4]" strokeLinecap="round" strokeLinejoin="round">
          {dark ? (
            <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
          ) : (
            <path d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5" />
          )}
        </svg>
      </span>
    </button>
  )
}
