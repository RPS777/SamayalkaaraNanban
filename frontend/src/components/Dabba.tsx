import { useMemo } from 'react'
import { draw } from './cups'

// The masala dabba, drawn in small squares. A picture only, so screen readers skip it.
/** `filled` is how many cups have something in them. */
export function Dabba({ className, filled = 7 }: { className?: string; filled?: number }) {
  const picture = useMemo(() => draw(filled), [filled])
  return (
    <svg aria-hidden="true" viewBox="0 0 480 480" className={className}>
      <path d={picture.ink} className="fill-ink" />
      <path d={picture.accent} className="fill-accent" />
    </svg>
  )
}
