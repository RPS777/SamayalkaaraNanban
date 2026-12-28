import { cupAt, INK, MASALAS } from '../intro/box'
import { words as en } from '../text'

const R = 98
const CUP = R * 0.262

/** The anjaraipetti from above, the same as the last moment of the opening. `short` leaves out the name on phones, where the header is full. */
export function Logo({ short }: { short?: boolean }) {
  return (
    <span className="flex min-h-11 items-center gap-2 text-[24px] leading-none font-bold">
      <svg data-intro="mark" aria-hidden="true" viewBox="-104 -104 208 208" className="size-10 shrink-0" stroke={INK}>
        <circle r={R} fill="#e6eae9" strokeWidth="4.4" />
        <circle r={R * 0.9} fill="#a3a9a8" strokeWidth="2.6" />
        {MASALAS.map(([masala, light], cup) => {
          const { x, y } = cupAt(cup, R, 1, 0)
          return (
            <g key={masala}>
              <circle cx={x} cy={y} r={CUP} fill="#eef1f0" strokeWidth="3.3" />
              <circle cx={x} cy={y} r={CUP * 0.8} fill={masala} stroke="none" />
              <circle cx={x - CUP * 0.14} cy={y - CUP * 0.18} r={CUP * 0.37} fill={light} stroke="none" />
            </g>
          )
        })}
      </svg>
      <span className="sr-only">{en.appName}</span>
      <span data-intro="name" aria-hidden="true" className={`tracking-tight whitespace-nowrap ${short ? 'max-sm:hidden' : ''}`}>
        {[...en.appName].map((letter, i) => (
          <span key={i} className="inline-block">
            {letter}
          </span>
        ))}
      </span>
    </span>
  )
}
