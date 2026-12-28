import { useLayoutEffect, useRef } from 'react'
import { NanbanDrawing } from '../nanban/NanbanDrawing'
import { words as en } from '../text'
import { makeScene, TIMES, type Landing, type Length } from './scene'

const PACE = 1.12 // a little faster than real seconds
const LONGEST_WAIT = 800 // for the letters to load
const LONGEST_HOLD = 1.5 // seconds, for the page under it to load, so that there is a logo to land on

function findLanding(): Landing {
  const mark = document.querySelector('[data-intro="mark"]')
  const name = document.querySelector('[data-intro="name"]')
  return mark && { mark, name: name?.getClientRects().length ? name : null }
}

/** The opening, over the whole app while it loads. It ends in the page's own logo. A tap or any key skips it. */
export function Intro({ length, onDone }: { length: Length; onDone: () => void }) {
  const stage = useRef<SVGSVGElement>(null)
  const cover = useRef<HTMLDivElement>(null)
  const name = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (!stage.current || !cover.current || !name.current) return
    const { fly, end } = TIMES[length]
    let frame = 0
    let left = false
    let held = 0

    const wait = new Promise((done) => setTimeout(done, LONGEST_WAIT))
    try {
      const render = makeScene(length, stage.current, cover.current, name.current)
      render(0, null) // before the first paint, so nothing flashes
      Promise.race([document.fonts.ready, wait]).then(() => {
        if (left) return
        let before = performance.now()
        let t = 0
        const step = (now: number) => {
          const more = (Math.max(0, now - before) / 1000) * PACE
          before = now
          const landing = findLanding()
          if (t < fly && t + more >= fly && !landing && held < LONGEST_HOLD) held += more
          else t += more
          if (t >= end) return onDone()
          try {
            render(t, landing)
          } catch {
            return onDone() // only a decoration, so show the page
          }
          frame = requestAnimationFrame(step)
        }
        frame = requestAnimationFrame(step)
      })
    } catch {
      onDone()
    }
    window.addEventListener('keydown', onDone)
    return () => {
      left = true
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onDone)
    }
  }, [length, onDone])

  return (
    <div aria-hidden="true" onClick={onDone} className="fixed inset-0 z-50 touch-none overflow-hidden">
      <div ref={cover} className="absolute inset-0 bg-page" />
      <svg ref={stage} viewBox="0 0 400 800" className="absolute inset-0 size-full overflow-visible">
        <g data-layer="behind" />
        <ellipse data-layer="ground" cx="146" cy="658" rx="105" ry="9" opacity="0" />
        <g data-layer="nanban" opacity="0">
          <NanbanDrawing view="0 0 1000 1430" />
        </g>
        <g data-layer="box" />
        <g data-layer="items" />
        <g data-layer="front" />
      </svg>
      <span ref={name} className={`absolute top-0 left-0 text-[24px] leading-none font-bold tracking-tight whitespace-nowrap text-ink ${length === 'short' ? 'hidden' : ''}`}>
        {[...en.appName].map((letter, i) => (
          <span key={i} className="inline-block">
            {letter}
          </span>
        ))}
      </span>
    </div>
  )
}
