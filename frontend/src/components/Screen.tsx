import { useEffect, type ReactNode } from 'react'
import { words as en } from '../text'

/** The heading every screen starts with. Also sets the browser tab's title. */
export function Screen({ heading, children }: { heading: keyof typeof en.headings; children: ReactNode }) {
  const [light, bold] = en.headings[heading]

  useEffect(() => {
    document.title = `${light} ${bold} | Nanban`
  }, [light, bold])

  return (
    <>
      <h1 className="text-[40px] leading-[1.06] font-light tracking-tight text-balance lg:text-6xl">
        {light} <span className="font-bold">{bold}</span>
      </h1>
      <div className="mt-6 text-xl text-sub">{children}</div>
    </>
  )
}
