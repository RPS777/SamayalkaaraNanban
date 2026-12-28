// Moves everything in the opening. One time always gives the same picture, so nothing can drift or get stuck.
// The box spins and throws everything out, it all falls back in, and Nanban catches the box. Then the box becomes the logo.
import { cupAt, INK, MASALAS, TAU } from './box'
import { THINGS } from './things'

type Pose = { x: number; y: number; r: number; /** 1 from straight above, less when it leans back */ flat: number; turn: number; roll: number; sx: number; sy: number; /** How full each cup is */ full: number[] }
type Numbers = Record<string, string | number>

export const set = (el: Element, attrs: Numbers) => {
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(typeof value === 'number' ? +value.toFixed(3) : value))
}
export function make(tag: string, attrs: Numbers, parent: Element) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  set(el, attrs)
  parent.append(el)
  return el
}

// ---------- Timing helpers: all give 0 to 1 ----------
export const part = (t: number, from: number, long: number) => Math.min(1, Math.max(0, (t - from) / long))
export const mix = (a: number, b: number, p: number) => a + (b - a) * p
export const out = (p: number) => 1 - (1 - p) ** 3
export const inn = (p: number) => p * p * p
export const both = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2)
export const back = (p: number, s = 1.9) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2
const ring = (t: number, from: number, size: number, speed = 26, stop = 7) => (t < from ? 0 : size * Math.exp(-stop * (t - from)) * Math.cos(speed * (t - from))) // a wobble that dies out

function makeBox(parent: Element) {
  const g = make('g', {}, parent), line = { stroke: INK, 'stroke-linejoin': 'round' }
  const wall = make('path', { fill: '#b4bab9', ...line }, g), shine = make('path', { fill: '#dfe4e3' }, g)
  const rim = make('ellipse', { fill: '#e6eae9', ...line }, g), floor = make('ellipse', { fill: '#a3a9a8', ...line }, g)
  const cups = MASALAS.map(([dark, light]) => ({
    rim: make('ellipse', { fill: '#eef1f0', ...line }, g), hole: make('ellipse', { fill: '#6d7372' }, g),
    heap: make('ellipse', { fill: dark }, g), top: make('ellipse', { fill: light }, g),
  }))
  return {
    g,
    /** `flat` is 1 from straight above, and less when it leans back. `full` says how full each cup is. */
    draw({ x, y, r, flat, turn, roll, sx, sy, full }: Pose) {
      set(g, { transform: `translate(${x} ${y}) rotate(${roll}) scale(${sx} ${sy})` })
      const deep = r * 0.62 * Math.sqrt(Math.max(0, 1 - flat * flat)), w = r * 0.045
      const side = (a: number, b: number) => `M${a} 0L${a * 0.93} ${deep}A${r * 0.93} ${r * 0.93 * flat} 0 0 0 ${b * 0.93} ${deep}L${b} 0A${r} ${r * flat} 0 0 1 ${a} 0Z`
      set(wall, { d: side(-r, r), 'stroke-width': w })
      set(shine, { d: `M${-r * 0.72} ${r * flat * 0.7}L${-r * 0.67} ${deep + r * flat * 0.62}L${-r * 0.42} ${deep + r * flat * 0.8}L${-r * 0.45} ${r * flat * 0.89}Z`, opacity: deep > 2 ? 0.9 : 0 })
      set(rim, { rx: r, ry: r * flat, 'stroke-width': w })
      set(floor, { rx: r * 0.9, ry: r * 0.9 * flat, 'stroke-width': w * 0.6 })
      cups.forEach((cup, i) => {
        const { x: cx, y: cy } = cupAt(i, r, flat, turn), c = r * 0.262, f = full[i]
        const lift = c * 0.28 * Math.sqrt(1 - flat * flat)
        set(cup.rim, { cx, cy, rx: c, ry: c * flat, 'stroke-width': w * 0.75 })
        set(cup.hole, { cx, cy, rx: c * 0.8, ry: c * 0.8 * flat })
        set(cup.heap, { cx, cy: cy - lift * f, rx: c * 0.8 * f, ry: c * (0.8 * flat + 0.12 * (1 - flat)) * f })
        set(cup.top, { cx: cx - c * 0.14 * f, cy: cy - lift * f - c * 0.18 * flat * f, rx: c * 0.4 * f, ry: c * 0.34 * flat * f })
      })
    },
  }
}

// Seconds
const BURST = 1.3, BACK = 2.35, EACH = 0.065, ENTER = 2.2, DROP = 3.55, CATCH = 3.92, FLY = 5.15, PAGE = 5.9
/** When the box leaves for the corner, and when it is over, for each length */
export const TIMES = { full: { fly: FLY, end: 6.5 }, short: { fly: 1.45, end: 2.45 } }
export type Length = keyof typeof TIMES
const FEW = [0, 1, 2, 7, 9, 6] // the short one has only chilli, coin, tomato, calories, carrot and note
const AIR = { x: 200, y: 152, r: 88 }, HELD = 60 // the box in the air, and its size in his hand
const SIZE = 0.3, LEFT = 28, TOP = 232 // Nanban
const landsAt = (i: number) => BACK + i * EACH + 0.42

/** Where his palm is when the arm turns this far. The box follows it. */
function palm(angle: number, down: number) {
  const a = (angle * Math.PI) / 180, x = 925 - 585, y = 392 - 510
  return { x: LEFT + (585 - 40 + x * Math.cos(a) - y * Math.sin(a)) * SIZE, y: TOP + down + (510 + x * Math.sin(a) + y * Math.cos(a)) * SIZE }
}

/** The page's own logo and name, where the box and the name land. The name is null where the header has no room for it. */
export type Landing = { mark: Element; name: Element | null } | null

/** Fills the empty stage, and gives a function that draws one moment, in seconds. `cover` hides the page until the end. */
export function makeScene(length: Length, stage: SVGSVGElement, cover: HTMLElement, name: HTMLElement) {
  const layer = (id: string) => stage.querySelector(`[data-layer="${id}"]`)!
  for (const id of ['behind', 'box', 'items', 'front']) layer(id).replaceChildren()
  const letters = [...name.children] as HTMLElement[]
  const box = makeBox(layer('box'))
  const things = THINGS.map((art) => { const g = make('g', {}, layer('items')); g.innerHTML = art; return g })
  const speed = Array.from({ length: 3 }, () => make('path', { fill: 'none', stroke: '#ff5b1f', 'stroke-width': 5, 'stroke-linecap': 'round' }, layer('behind')))
  const clouds = Array.from({ length: 21 }, (_, i) => make('circle', { fill: MASALAS[i % 7][0] }, layer('behind')))
  const puffs = THINGS.map((_, i) => Array.from({ length: 4 }, () => make('circle', { fill: MASALAS[i % 7][0] }, layer('front'))))
  const hits = Array.from({ length: 12 }, (_, i) => make('path', { stroke: i % 2 ? '#ff5b1f' : '#fdb506', 'stroke-width': 5, 'stroke-linecap': 'round' }, layer('behind')))
  const stars = [[338, 236, 15], [246, 262, 10], [362, 330, 9], [222, 330, 8], [300, 216, 8]].map(([x, y, size]) => ({ x, y, size, el: make('path', { d: 'M0-1C.1-.2.2-.1 1 0C.2.1.1.2 0 1C-.1.2-.2.1-1 0C-.2-.1-.1-.2 0-1Z', fill: '#fdb506' }, layer('front')) }))
  const nanban = layer('nanban')
  set(nanban.querySelector('svg')!, { width: 1000, height: 1430, overflow: 'visible' })
  const P = Object.fromEntries(['all', 'upper', 'open-arm', 'open-sleeve', 'head', 'towel', 'eyes', 'eyes-shut', 'eyes-happy', 'pupils', 'mouth', 'mouth-smile', 'mouth-flat', 'mouth-sad', 'ear-arm', 'thought', 'eyebrow-left', 'eyebrow-right'].map((name) => [name, nanban.querySelector(`[data-part="${name}"]`)!]))
  for (const n of ['eyes-shut', 'mouth-flat', 'mouth-sad', 'ear-arm', 'thought']) set(P[n], { opacity: 0 })

  /** Where the page's logo is, in the stage's own numbers. Without one, the box stays in the middle and fades. */
  function corner(landing: Landing, toScreen: DOMMatrix) {
    if (!landing) return { x: 200, y: 300, r: 30 }
    const place = landing.mark.getBoundingClientRect()
    return { x: (place.left + place.width / 2 - toScreen.e) / toScreen.a, y: (place.top + place.height / 2 - toScreen.f) / toScreen.d, r: ((place.width / 208) * 98) / toScreen.a }
  }

  /** A quick hello: one spin, a few things pop out and back in, and the box goes to its corner. */
  function renderShort(t: number, landing: Landing) {
    const toScreen = stage.getScreenCTM()
    if (!toScreen) return
    const { fly } = TIMES.short, go = both(part(t, fly, 0.6)), to = corner(landing, toScreen)
    cover.style.opacity = String(1 - both(part(t, fly + 0.4, 0.4)))
    stage.style.opacity = String(landing ? 1 : 1 - part(t, fly + 0.4, 0.3))
    const lean = both(part(t, 0.2, 0.3)), kick = ring(t, 0.5, 0.12, 22, 6)
    const b: Pose = {
      x: mix(200, to.x, go), y: mix(400, to.y, go) - 30 * Math.sin(go * Math.PI) * (1 - go), r: mix(84 * back(part(t, 0, 0.3)), to.r, go),
      flat: mix(mix(1, 0.5, lean), 1, go), turn: TAU * 2 * out(part(t, 0, fly + 0.6)), roll: 0, sx: 1 - kick * 0.4, sy: 1 + kick, full: [1, 1, 1, 1, 1, 1, 1],
    }
    box.draw(b)
    things.forEach((el, thing) => {
      const i = FEW.indexOf(thing), p = i < 0 ? 0 : part(t, 0.5 + i * 0.045, 0.62)
      if (p <= 0 || p >= 1) return set(el, { opacity: 0 })
      const cup = cupAt(i + 1, b.r, b.flat, b.turn), side = (((i * 5) % 6) - 2.5) * 44, high = Math.sin(p * Math.PI)
      set(el, { transform: `translate(${b.x + cup.x + side * high} ${b.y + cup.y - 190 * high}) rotate(${p * 360 * (i % 2 ? -1 : 1)}) scale(${mix(0.4, 1.15, high)})`, opacity: 1 })
    })
  }

  function render(t: number, landing: Landing) {
    // The page and the name
    const toScreen = stage.getScreenCTM()
    if (!toScreen) return
    cover.style.opacity = String(1 - both(part(t, PAGE, 0.5)))
    stage.style.opacity = String(landing ? 1 : 1 - part(t, FLY + 0.5, 0.4))
    const fly = both(part(t, FLY + 0.36, 0.55)), wide = name.offsetWidth, tall = name.offsetHeight
    const place = landing?.name?.getBoundingClientRect()
    const from = { x: 200 * toScreen.a + toScreen.e, y: 722 * toScreen.d + toScreen.f }, to = place && { x: place.left + place.width / 2, y: place.top + place.height / 2 }
    name.style.transform = `translate(${mix(from.x, to?.x ?? from.x, fly) - wide / 2}px, ${mix(from.y, to?.y ?? from.y, fly) - tall / 2}px) scale(${mix((300 * toScreen.a) / wide, 1, to ? fly : 0)})`
    name.style.opacity = String(to ? 1 : 1 - part(t, FLY + 0.1, 0.35))
    letters.forEach((el, i) => {
      const p = part(t, CATCH + 0.1 + i * 0.04, 0.34)
      el.style.opacity = String(Math.min(1, p * 3))
      el.style.transform = `translateY(${(1 - back(p)) * 70}%) scale(${mix(0.5, 1, back(p))})`
    })

    // Nanban jumps in, looks up, catches, and drops out of sight
    const enter = back(part(t, ENTER, 0.55), 1.3), leave = part(t, FLY, 0.44)
    const down = (1 - enter) * 640 + (leave ? -34 * Math.sin(Math.min(1, leave * 2.2) * Math.PI) + 680 * inn(leave) : 0)
    const caught = t >= CATCH, dip = ring(t, CATCH, 15, 17, 5.5)
    const arm = mix(8, mix(-14, -6, part(t, CATCH - 0.12, 0.12)), out(part(t, ENTER + 0.35, 0.35))) + dip * 0.9
    const squash = t < ENTER + 0.4 ? 0 : ring(t, ENTER + 0.42, 0.05, 20, 8) + (caught ? Math.sin(part(t, CATCH, 0.3) * Math.PI) * 0.055 : 0)
    set(nanban, { transform: `translate(${LEFT} ${TOP + down}) scale(${SIZE})`, opacity: t > ENTER ? 1 : 0 })
    set(P.all, { transform: `translate(400 1410) scale(${1 + squash * 0.6} ${1 - squash}) translate(-400 -1410)` })
    set(P.upper, { transform: `translate(0 ${5 * Math.sin(t * 2.4)})` })
    for (const n of ['open-arm', 'open-sleeve']) set(P[n], { transform: `rotate(${arm} 585 510)` })
    const looking = out(part(t, ENTER + 0.3, 0.3)) * (1 - out(part(t, CATCH + 0.12, 0.3)))
    set(P.head, { transform: `rotate(${-9 * looking + (caught ? 3 * Math.sin((t - CATCH) * 5) : 0)} 400 430)` })
    set(P.pupils, { transform: `translate(${5 * looking} ${-9 * looking})` })
    set(P.towel, { transform: `rotate(${ring(t, CATCH, 7, 12, 3) + ring(t, ENTER + 0.4, 6, 12, 4)} 500 430)` })
    for (const n of ['eyebrow-left', 'eyebrow-right']) set(P[n], { transform: `translate(0 ${-12 * looking})` })
    const happy = t > CATCH + 0.12 ? 1 : 0
    set(P.eyes, { opacity: 1 - happy }); set(P['eyes-happy'], { opacity: happy })
    set(layer('ground'), { cx: LEFT + 118, opacity: 0.13 * out(part(t, ENTER + 0.3, 0.2)) * (1 - part(t, FLY + 0.1, 0.2)) })

    // The box: pops in, spins, leans back and throws everything out, then drops into his hand
    const lean = both(part(t, 0.85, 0.42)), crouch = Math.sin(part(t, 1.02, 0.28) * Math.PI) * 0.13
    const kick = ring(t, BURST, 0.13, 22, 6)
    const fall = part(t, DROP, CATCH - DROP), hand = palm(arm, down)
    const turn = TAU * 2.5 * both(part(t, 0.1, 1.35)) + 0.5 * Math.max(0, t - BURST) + TAU * out(part(t, DROP, 0.55))
    let bump = 0
    THINGS.forEach((_, i) => { bump += ring(t, landsAt(i), 5, 24, 12) })
    let b: Pose = { full: [], roll: 0, x: AIR.x, y: AIR.y + 4 * Math.sin(t * 5) * part(t, BURST, 0.4) - 26 * Math.sin(part(t, BURST, 0.5) * Math.PI) + bump, r: AIR.r * back(part(t, 0, 0.45)), flat: mix(1, 0.46, lean), turn, sx: 1 + crouch - kick * 0.5, sy: 1 - crouch + kick }
    const heldY = (r: number, flat: number) => hand.y - r * 0.62 * Math.sqrt(1 - flat * flat) - r * flat * 0.5
    if (fall > 0) {
      const r = mix(AIR.r, HELD, out(fall)), y = heldY(HELD, 0.46)
      b = { ...b, x: mix(AIR.x, hand.x, both(fall)), y: mix(b.y, y, fall ** 2.2) - 34 * Math.sin(fall * Math.PI), r, roll: 14 * Math.sin(fall * Math.PI) }
    }
    if (caught) { const q = Math.sin(part(t, CATCH, 0.22) * Math.PI); b = { ...b, x: hand.x, y: heldY(HELD, 0.46), r: HELD, roll: ring(t, CATCH, 7, 17, 5), sx: 1 + q * 0.1, sy: 1 - q * 0.14 } }
    b.full = MASALAS.map((_, c) => {
      if (t < BURST) return 1
      const mine = THINGS.map((_, i) => i).filter((i) => i % 7 === c)
      return Math.max(1 - part(t, BURST, 0.12), ...mine.map((i, n) => ((n + 1) / mine.length) * back(part(t, landsAt(i), 0.2)))) 
    })
    const go = both(part(t, FLY, 0.72))
    if (go > 0) { // to its place in the corner, seen from above again
      const to = corner(landing, toScreen)
      const from = palm(-6, 0), fromY = from.y - HELD * 0.62 * Math.sqrt(1 - 0.46 ** 2) - HELD * 0.23
      b = { ...b, x: mix(from.x, to.x, go), y: mix(fromY, to.y, go) - 40 * Math.sin(go * Math.PI) * (1 - go), r: mix(HELD, to.r, go), flat: mix(0.46, 1, go), turn: mix(turn % TAU, TAU * 2, go), roll: 0, sx: 1, sy: 1 }
    }
    box.draw(b)

    // Lines while it spins
    const fast = Math.sin(part(t, 0.4, 0.75) * Math.PI)
    speed.forEach((el, i) => {
      const a = turn * 1.1 + (i / 3) * TAU, r = b.r * 1.17, x = (n: number) => b.x + Math.cos(a + n) * r, y = (n: number) => b.y + Math.sin(a + n) * r * b.flat
      set(el, { d: `M${x(0)} ${y(0)}A${r} ${r * b.flat} 0 0 1 ${x(0.9)} ${y(0.9)}`, opacity: fast })
    })

    // Clouds of masala
    clouds.forEach((el, i) => {
      const p = part(t, BURST + (i % 3) * 0.05, 0.95), a = (i / clouds.length) * TAU + i, far = mix(30, 120 + (i % 4) * 28, out(p))
      set(el, { cx: AIR.x + Math.cos(a) * far, cy: AIR.y - 20 + Math.sin(a) * far * 0.85 - 20 * p, r: mix(6, 20 + (i % 3) * 8, out(p)), opacity: p > 0 ? 0.75 * (1 - p) ** 1.3 : 0 })
    })

    // Each thing: out of its cup, round the box, and back into its cup
    things.forEach((el, i) => {
      const from = BURST + (i % 4) * 0.03, up = part(t, from, 0.6), home = part(t, landsAt(i) - 0.42, 0.42)
      const c = cupAt(i % 7, AIR.r, 0.46, turn), cup = { x: b.x + c.x, y: b.y + c.y }
      const a = (i / THINGS.length) * TAU - Math.PI / 2 + 0.95 * (t - BURST)
      const orbit = { x: AIR.x + Math.cos(a) * 160, y: AIR.y + 18 + Math.sin(a) * 122 + 5 * Math.sin(t * 6 + i) }
      let x = mix(cup.x, orbit.x, out(up)), y = mix(cup.y, orbit.y, back(up, 0.9)), size = mix(0.3, 1.12, back(up, 1.4))
      if (home > 0) { // up a little, then down into the cup
        x = mix(orbit.x, cup.x, both(home)); y = mix(orbit.y, cup.y, home ** 2.4) - 45 * Math.sin(home * Math.PI) * (1 - home * 0.5); size = mix(1.12, 0.42, inn(home))
      }
      set(el, { transform: `translate(${x} ${y}) rotate(${(i % 2 ? -1 : 1) * (18 * Math.sin(t * 4 + i) + 360 * (1 - out(up)) + 200 * inn(home))}) scale(${size})`, opacity: up > 0 && home < 1 ? 1 : 0 })
      puffs[i].forEach((dot, n) => {
        const p = part(t, landsAt(i), 0.38), side = (n - 1.5) * 13
        set(dot, { cx: cup.x + side * out(p), cy: cup.y - 26 * Math.sin(p * Math.PI * 0.75) - n * 2, r: 6.5 * (1 - p), opacity: p > 0 && p < 1 ? 1 : 0 })
      })
    })

    // The catch
    hits.forEach((el, i) => {
      const p = part(t, CATCH, 0.42), a = (i / hits.length) * TAU, near = mix(66, 104, out(p)), far = mix(74, 122, out(Math.min(1, p * 1.5)))
      set(el, { d: `M${b.x + Math.cos(a) * near} ${b.y + 8 + Math.sin(a) * near * 0.85}L${b.x + Math.cos(a) * far} ${b.y + 8 + Math.sin(a) * far * 0.85}`, opacity: p > 0 && p < 1 ? 1 - p ** 3 : 0 })
    })
    stars.forEach(({ x, y, size, el }, i) => {
      const p = part(t, CATCH + 0.15 + i * 0.11, 0.75)
      set(el, { transform: `translate(${x} ${y}) rotate(${p * 90}) scale(${Math.max(0.001, size * Math.sin(p * Math.PI))})` })
    })
  }

  if (length === 'short') for (const id of ['behind', 'front']) set(layer(id), { opacity: 0 }) // it has no clouds or stars
  return length === 'full' ? render : renderShort
}
