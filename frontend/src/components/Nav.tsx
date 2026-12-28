import { NavLink } from 'react-router-dom'
import { words as en } from '../text'

const links = [
  { to: '/', name: en.nav.home, icon: 'M4 11l8-7 8 7v9H4z' },
  { to: '/kitchen', name: en.nav.kitchen, icon: 'M6 3h12v18H6zM6 10h12M9 6v1.5M9 13v3' },
  { to: '/cook', name: en.nav.cook, icon: 'M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.5 12H5M19 12h2.5M9 6.5V4M12 6.5V3M15 6.5V4' },
  { to: '/budget', name: en.nav.budget, icon: 'M7 4h10M7 8.5h10M7 4h3.5a4.5 4.5 0 0 1 0 9H7l7 7' },
  { to: '/profile', name: en.nav.profile, icon: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5' },
]

/** One menu: a bar at the bottom on phones, part of the header on laptops. */
export function Nav() {
  return (
    <nav
      aria-label={en.mainMenu}
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-page pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] lg:static lg:flex lg:gap-7 lg:border-0 lg:p-0"
    >
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.to === '/'}
          className={({ isActive }) =>
            `flex h-[70px] flex-col items-center justify-center gap-1 border-t-3 text-[15px] leading-none whitespace-nowrap max-[359px]:[:lang(ta)_&]:text-[13px] lg:h-11 lg:border-t-0 lg:border-b-2 lg:text-lg lg:font-medium ${
              isActive ? 'border-accent font-bold' : 'border-transparent'
            }`
          }
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-[1.8] lg:hidden" strokeLinecap="round" strokeLinejoin="round">
            <path d={link.icon} />
          </svg>
          {link.name}
        </NavLink>
      ))}
    </nav>
  )
}
