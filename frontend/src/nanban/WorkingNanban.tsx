import { useLayoutEffect, useRef } from 'react'
import { makeActivities } from './activities'
import { NanbanDrawing } from './NanbanDrawing'

const VIEW = '40 0 1260 1440'

/** Nanban doing what the app helps with: groceries, cooking, budget and calories, one after another. Only a picture. */
export function WorkingNanban({ className = '' }: { className?: string }) {
  const stage = useRef<SVGSVGElement>(null)

  useLayoutEffect(() => {
    if (!stage.current) return
    const render = makeActivities(stage.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return render(3.9) // still, with groceries in his hand
    let frame = 0
    let before: number | null = null
    let seconds = 0
    const step = (now: number) => {
      seconds += Math.max(0, now - (before ?? now)) / 1000
      before = now
      render(seconds)
      frame = requestAnimationFrame(step)
    }
    render(0)
    // He rests while he is scrolled out of sight, to save the battery, and goes on from where he was
    const watch = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame)
      before = null
      if (isIntersecting) frame = requestAnimationFrame(step)
    })
    watch.observe(stage.current)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <svg ref={stage} viewBox={VIEW} aria-hidden="true" className={className}>
      <ellipse cx="400" cy="1402" rx="330" ry="20" className="fill-ink opacity-15" />
      <ellipse cx="985" cy="1402" rx="270" ry="18" className="fill-ink opacity-15" />
      <g data-layer="cards" />
      <svg x="40" y="0" width="1260" height="1440">
        <NanbanDrawing view="0 0 1260 1440" arm={<g data-layer="upper-arm" />} />
      </svg>
      <g data-layer="table" />
      <g data-layer="behind" />
      <g data-layer="hand" />
      <g data-layer="front" />
    </svg>
  )
}
