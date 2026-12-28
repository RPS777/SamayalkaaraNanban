import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { words as en } from '../text'
import { Logo } from './Logo'
import { Nav } from './Nav'
import { ThemeSwitch } from './ThemeSwitch'

/** The header and menu around every screen. `label` is above all of them. */
export function Layout({ label }: { label?: ReactNode }) {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-2.5 px-4 py-2.5 lg:gap-6 lg:px-8 lg:py-3.5">
          <Link to="/" className="mr-auto">
            <Logo short />
          </Link>
          <Nav />
          <Link to="/add" className="flex h-11 items-center rounded-full border border-alert px-4 text-[17px] font-medium whitespace-nowrap text-alert">
            {en.addGroceries}
          </Link>
          <ThemeSwitch />
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 pt-6 pb-28 lg:px-8 lg:pt-11 lg:pb-14">
        {label}
        <Outlet />
      </main>
    </>
  )
}
