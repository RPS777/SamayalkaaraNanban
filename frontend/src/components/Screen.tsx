import { useEffect, type ReactNode } from 'react'
import { words as en } from '../text'

/** The heading every screen starts with. Also sets the browser tab's title. A dish's own name goes in `title`, or a light and a bold part. */
export function Screen({ heading, title, children }: { heading: keyof typeof en.headings; title?: string | [string, string]; children: ReactNode }) {
  const [light, bold] = typeof title === 'string' ? ['', title] : title ? title : en.headings[heading]

  useEffect(() => {
    document.title = `${`${light} ${bold}`.trim()} | Nanban`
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
