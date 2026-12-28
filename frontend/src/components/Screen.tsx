import { useEffect, type ReactNode } from 'react'
import { words as en } from '../text'

/** The heading every screen starts with. Also sets the browser tab's title. A dish's own name goes in `title`, or a light and a bold part. `corner` is a button beside it. */
export function Screen({ heading, title, corner, children }: { heading: keyof typeof en.headings; title?: string | [string, string]; corner?: ReactNode; children: ReactNode }) {
  const [light, bold] = typeof title === 'string' ? ['', title] : title ? title : en.headings[heading]

  useEffect(() => {
    document.title = `${`${light} ${bold}`.trim()} | ${en.appName}`
  }, [light, bold])

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        {/* Tamil words are long and have deep curves, so they need smaller letters and taller lines */}
        <h1 className="min-w-0 text-[40px] leading-[1.06] font-light tracking-tight text-balance wrap-anywhere max-lg:[:lang(ta)_&]:text-[34px] lg:text-6xl [:lang(ta)_&]:leading-[1.2]">
          {light} <span className="font-bold">{bold}</span>
        </h1>
        {corner}
      </div>
      <div className="mt-6 text-xl text-sub">{children}</div>
    </>
  )
}
