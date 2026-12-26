import { Link, Outlet } from 'react-router-dom'
import { en } from '../text/en'
import { Nav } from './Nav'
import { ThemeSwitch } from './ThemeSwitch'

/** The header and menu around every screen. */
export function Layout() {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1240px] items-center gap-2.5 px-4 py-2.5 lg:gap-6 lg:px-8 lg:py-3.5">
          <Link to="/" className="mr-auto flex min-h-11 items-center gap-2.5 text-[26px] leading-none font-bold">
            <svg aria-hidden="true" viewBox="0 0 28 28" className="size-7 fill-current">
              <circle cx="14" cy="14" r="12.5" className="fill-none stroke-current stroke-2" />
              <circle cx="14" cy="7.5" r="2.3" />
              <circle cx="20" cy="14" r="2.3" />
              <circle cx="14" cy="20.5" r="2.3" />
              <circle cx="8" cy="14" r="2.3" />
              <circle cx="14" cy="14" r="2.8" className="fill-accent" />
            </svg>
            {en.appName}
          </Link>
          <Nav />
          <Link to="/add" className="flex h-11 items-center rounded-full border border-alert px-4 text-[17px] font-medium whitespace-nowrap text-alert">
            {en.addGroceries}
          </Link>
          <ThemeSwitch />
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 pt-6 pb-28 lg:px-8 lg:pt-11 lg:pb-14">
        <Outlet />
      </main>
    </>
  )
}
