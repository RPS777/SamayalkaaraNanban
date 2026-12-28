import { useEffect, type ReactNode } from 'react'
import { words as en } from '../text'

/** The heading every screen starts with. Also sets the browser tab's title. A dish's own name goes in `title`, or a light and a bold part. */
export function Screen({ heading, title, children }: { heading: keyof typeof en.headings; title?: string | [string, string]; children: ReactNode }) {
  const [light, bold] = typeof title === 'string' ? ['', title] : title ? title : en.headings[heading]

  useEffect(() => {
    document.title = `${`${light} ${bold}`.trim()} | ${en.appName}`
  }, [light, bold])

  return (
    <>
      {/* Tamil words are long and have deep curves, so they need smaller letters and taller lines */}
      <h1 className="text-[40px] leading-[1.06] font-light tracking-tight text-balance wrap-break-word max-lg:[:lang(ta)_&]:text-[34px] lg:text-6xl [:lang(ta)_&]:leading-[1.2]">
        {light} <span className="font-bold">{bold}</span>
      </h1>
      <div className="mt-6 text-xl text-sub">{children}</div>
    </>
  )
}
