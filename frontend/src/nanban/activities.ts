// Nanban at work on the welcome page: sorting groceries, cooking, saving money and counting calories.
// Everything is worked out from one number, the time in seconds. Numbers are in the same coordinates as NanbanDrawing.tsx.
import { INK, TAU } from '../intro/box'
import { back, both, inn, make, mix, out, part, set } from '../intro/scene'
import { THINGS } from '../intro/things'

type Point = { x: number; y: number }
const LONG = 6.8 // seconds for each activity
const SHOULDER = { x: 612, y: 538 }, WAIST = { x: 440, y: 860 }, NECK = { x: 400, y: 430 }, MOUTH = { x: 440, y: 372 }
const UPPER = 192, LOWER = 218 // the two halves of his arm
const TABLE = 890, REST = { x: 872, y: 650 } // far enough out for his elbow to stay clear of the towel
const HOLD = { x: 38, y: 60 } // from his hand to the middle of what he holds
const SKIN = '#ffa45e', SHADE = '#e27c43', SHIRT = '#fdd598', SHIRT_SHADE = '#d9ae75', STEEL = '#c9ced1', ORANGE = '#ff5b1f'
const line = `stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`
const [TOMATO, COIN, EGG, FLAME, ONION, CARROT] = [2, 1, 5, 7, 8, 9].map((i) => THINGS[i])
const at = (x: number, y: number, size: number, art: string) => `<g transform="translate(${x} ${y}) scale(${size})">${art}</g>`

const turn = (p: Point, around: Point, degrees: number) => {
  const a = (degrees * Math.PI) / 180, x = p.x - around.x, y = p.y - around.y
  return { x: around.x + x * Math.cos(a) - y * Math.sin(a), y: around.y + x * Math.sin(a) + y * Math.cos(a) }
}
/** From place to place, slowing down at each one. */
function along(t: number, stops: [number, Point][]) {
  let next = stops.findIndex(([when]) => when > t)
  if (next < 0) next = stops.length
  if (next === 0) return stops[0][1]
  if (next === stops.length) return stops[next - 1][1]
  const [from, a] = stops[next - 1], [to, b] = stops[next]
  const raw = (t - from) / (to - from), p = raw * raw * (3 - 2 * raw)
  return { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) }
}
/** An arm bone: round at both ends, and thinner towards the hand. */
function bone(a: Point, wide: number, b: Point, thin: number) {
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = (b.y - a.y) / long, y = -(b.x - a.x) / long
  return `M${a.x + x * wide} ${a.y + y * wide}L${b.x + x * thin} ${b.y + y * thin}A${thin} ${thin} 0 0 1 ${b.x - x * thin} ${b.y - y * thin}L${a.x - x * wide} ${a.y - y * wide}A${wide} ${wide} 0 0 1 ${a.x + x * wide} ${a.y + y * wide}Z`
}
const toward = (a: Point, b: Point, far: number) => {
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: a.x + ((b.x - a.x) / long) * far, y: a.y + ((b.y - a.y) / long) * far }
}

const card = (inside: string) => `<rect x="800" y="40" width="390" height="320" rx="34" fill="#fffdf9" ${line}/>${inside}`
const table = `<path d="M774 910V1392M1196 910V1392" stroke="${INK}" stroke-width="44" stroke-linecap="round"/><path d="M774 910V1392M1196 910V1392" stroke="#a5642f" stroke-width="28" stroke-linecap="round"/><rect x="800" y="924" width="370" height="46" fill="#a5642f" ${line}/><rect x="700" y="${TABLE}" width="570" height="38" rx="14" fill="#c98548" ${line}/>`

/** Four things, taken from one place and dropped in another. Used for groceries and for coins. */
const FIRST = 0.45, EACH = 1.4
function carry(t: number, from: (i: number) => Point, over: Point) {
  const stops: [number, Point][] = [[0, REST]]
  for (let i = 0; i < 4; i++) {
    const start = FIRST + i * EACH, low = from(i)
    stops.push([start + 0.28, { x: low.x, y: low.y - 80 }], [start + 0.5, low], [start + 0.72, { x: low.x + 20, y: low.y - 90 }], [start + 1.1, over], [start + 1.2, over])
  }
  stops.push([LONG - 0.35, REST])
  return along(t, stops)
}
const taken = (i: number) => FIRST + i * EACH + 0.5
const dropped = (i: number) => FIRST + i * EACH + 1.12

export function makeActivities(stage: SVGSVGElement) {
  const layer = (id: string) => stage.querySelector(`[data-layer="${id}"]`) as SVGGElement
  const group = (id: string, art = '') => {
    const g = make('g', {}, layer(id))
    g.innerHTML = art
    return g
  }
  for (const id of ['cards', 'table', 'behind', 'hand', 'front', 'upper-arm']) layer(id).replaceChildren()
  const P: Record<string, Element> = {}
  stage.querySelectorAll('[data-part]').forEach((el) => { P[el.getAttribute('data-part')!] = el })
  for (const n of ['eyes-shut', 'eyes-happy', 'mouth-smile', 'mouth-flat', 'mouth-sad', 'ear-arm', 'thought']) set(P[n], { opacity: 0 })

  // His arm, in the order it is painted. As thick as the arm on his hip. The towel hangs over the shoulder, and the forearm is in front of everything
  make('path', { d: 'M560 452L608 560L632 768', fill: 'none' }, layer('upper-arm')) // the shirt's side, which the usual arm would hide
  const underTowel = make('g', {}, layer('upper-arm'))
  const upper = make('path', { fill: SKIN, stroke: INK, 'stroke-width': 8 }, underTowel), upperShade = make('path', { stroke: SHADE, 'stroke-width': 20 }, underTowel)
  const sleeve = make('path', { fill: SHIRT, stroke: INK, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, underTowel), sleeveShade = make('path', { stroke: SHIRT_SHADE, 'stroke-width': 18 }, underTowel)
  const lower = make('path', { fill: SKIN, stroke: INK, 'stroke-width': 8 }, layer('hand')), elbow = make('path', { fill: SKIN }, layer('hand')), lowerShade = make('path', { fill: 'none', stroke: SHADE, 'stroke-width': 20, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, layer('hand'))
  const band = make('path', { fill: 'none', stroke: '#35302c', 'stroke-width': 20 }, layer('hand'))
  const held = group('hand')
  const fist = group('hand', `<path d="M-34-30C-14-42 22-46 42-34C58-24 60 18 46 32C30 46-10 46-34 31Z" fill="${SKIN}" ${line}/><path d="M-32-24V26" stroke="${SKIN}" stroke-width="16"/><path d="M50-14C38-16 28-14 22-10M53 4C40 2 30 4 24 7M48 22C38 20 30 21 25 24" fill="none" stroke="#6b1616" stroke-width="5" stroke-linecap="round"/><path d="M-16-32C0-44 24-40 26-28C27-17 8-14-8-14" fill="${SKIN}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`)
  group('table', table)

  // 1. Groceries: out of the shopping bag, into the crate, and ticked off the list
  const goods = [TOMATO, ONION, CARROT, EGG], crateX = [1022, 1088, 1152, 1056]
  const listed = goods.map((art, i) => at(862, 92 + i * 72, 1.15, art) + `<path d="M912 ${92 + i * 72}h${[130, 160, 110, 145][i]}" stroke="#cbc5ba" stroke-width="14" stroke-linecap="round"/><rect x="1108" y="${70 + i * 72}" width="44" height="44" rx="10" fill="#fff" stroke="${INK}" stroke-width="6"/>`).join('')
  const groceries = {
    cards: group('cards', card(listed)),
    behind: group('behind', `<path d="M776 712L788 690H924L936 712Z" fill="#8f6236" ${line}/><path d="M980 776H1196V880H980Z" fill="#7a4a22" ${line}/>`),
    front: group('front', `<path d="M776 706L792 690L812 706L832 690L854 706L876 690L898 706L918 690L936 706L926 ${TABLE - 4}H786Z" fill="#d9a466" ${line}/><path d="M800 730L806 868" stroke="#b9824a" stroke-width="8" stroke-linecap="round"/>${at(858, 805, 1.5, `<path d="M0 22C-22 12-22-14 0-24C22-14 22 12 0 22ZM0 20V-10" fill="#6f9a35" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`)}<path d="M970 800H1206V838H970ZM970 848H1206V886H970Z" fill="#c98548" ${line}/><path d="M984 806V882M1192 806V882" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-dasharray="0 14"/>`),
  }
  const ticks = goods.map((_, i) => make('path', { d: `M1118 ${92 + i * 72}l10 12l20-26`, fill: 'none', stroke: '#3f8f3a', 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1 }, groceries.cards))
  const inCrate = goods.map((art) => { const g = make('g', {}, groceries.behind); g.innerHTML = art; return g })

  // 2. Cooking: stirring a kadai on the stove
  const cooking = {
    cards: group('cards'),
    behind: group('behind', `<ellipse cx="1010" cy="742" rx="158" ry="36" fill="#2b2826" ${line}/><ellipse cx="1010" cy="750" rx="136" ry="26" fill="#f2a900"/>`),
    front: group('front', `<path d="M880 756C910 742 944 752 968 745C1000 738 1030 752 1060 744C1092 738 1118 746 1140 756C1120 784 900 784 880 756Z" fill="#ffcb4d"/><circle cx="930" cy="760" r="11" fill="#e8402c"/><circle cx="1000" cy="764" r="10" fill="#6f9a35"/><circle cx="1072" cy="760" r="12" fill="#ff8a1f"/><circle cx="1110" cy="758" r="8" fill="#6f9a35"/><path d="M852 742C856 800 910 846 1010 846S1164 800 1168 742C1160 790 860 790 852 742Z" fill="#4a4541" ${line}/><path d="M884 796C910 822 940 830 970 834" fill="none" stroke="#8b847d" stroke-width="9" stroke-linecap="round"/><path d="M1166 748C1206 738 1216 772 1160 782" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M900 ${TABLE - 2}V868Q900 862 906 862H1114Q1120 862 1120 868V${TABLE - 2}Z" fill="${STEEL}" ${line}/><circle cx="1010" cy="876" r="7" fill="${INK}"/>`),
  }
  const flames = [935, 985, 1035, 1085].map((x) => ({ x, el: make('path', { d: 'M0 0C-15 0-15-16 0-32C15-16 15 0 0 0Z', fill: ORANGE }, cooking.behind) }))
  cooking.front.prepend(...flames.map((f) => f.el))
  const bits = ['#e8402c', '#6f9a35', '#ff8a1f', '#e8402c', '#6f9a35', '#fff5ee'].map((fill) => make('rect', { x: -13, y: -11, width: 26, height: 22, rx: 7, fill, stroke: INK, 'stroke-width': 5 }, cooking.behind))
  const steam = [0, 1, 2].map(() => make('path', { fill: 'none', stroke: '#b3aca2', 'stroke-width': 14, 'stroke-linecap': 'round' }, cooking.cards))

  // 3. Budget: coins saved in a jar, while this month's spending stays under the line
  const bars = [70, 118, 92, 150]
  const budget = {
    cards: group('cards', card(at(868, 104, 1.7, COIN) + `<path d="M930 104H1150" stroke="#e8e2d7" stroke-width="30" stroke-linecap="round"/><path d="M836 322H1154" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M836 158H1154" stroke="${INK}" stroke-width="5" stroke-dasharray="14 13"/>`)),
    behind: group('behind', `<path d="M976 730H1132V872Q1132 886 1118 886H990Q976 886 976 872Z" fill="#dcecef"/>`),
    front: group('front', `<path d="M976 730H1132V872Q1132 886 1118 886H990Q976 886 976 872Z" fill="#bfe0e6" fill-opacity=".28" ${line}/><path d="M998 762V850" stroke="#fff" stroke-width="12" stroke-linecap="round"/><rect x="964" y="704" width="180" height="30" rx="13" fill="${STEEL}" fill-opacity=".7" ${line}/>`),
  }
  const saved = make('path', { stroke: '#3f8f3a', 'stroke-width': 30, 'stroke-linecap': 'round' }, budget.cards)
  const spent = bars.map((_, i) => make('rect', { x: 850 + i * 78, width: 50, rx: 8, fill: ORANGE, stroke: INK, 'stroke-width': 6 }, budget.cards))
  const pile = [0, 1, 2, 3].map((i) => { const g = make('g', {}, budget.behind); g.innerHTML = `<path d="M846 ${872 - i * 24}V${860 - i * 24}A46 13 0 0 1 938 ${860 - i * 24}V${872 - i * 24}A46 13 0 0 1 846 ${872 - i * 24}Z" fill="#e08a0c" stroke="${INK}" stroke-width="6"/><ellipse cx="892" cy="${860 - i * 24}" rx="46" ry="13" fill="#fdb506" stroke="${INK}" stroke-width="6"/>`; return g })
  const jarAt = [{ x: 1018, y: 850 }, { x: 1090, y: 852 }, { x: 1052, y: 804 }, { x: 1096, y: 778 }]
  const inJar = jarAt.map(() => { const g = make('g', {}, budget.behind); g.innerHTML = COIN; return g })

  // 4. Calories: he eats, and the ring counts it
  const RING = 92
  const calories = {
    cards: group('cards', card(`<circle cx="930" cy="200" r="${RING}" fill="none" stroke="#e8e2d7" stroke-width="30"/>${at(930, 200, 2.5, FLAME)}` + [0, 1, 2].map((i) => `<path d="M1066 ${130 + i * 70}H1150" stroke="#e8e2d7" stroke-width="22" stroke-linecap="round"/>`).join(''))),
    behind: group('behind', `<ellipse cx="900" cy="866" rx="150" ry="26" fill="${STEEL}" ${line}/><ellipse cx="900" cy="860" rx="118" ry="17" fill="#eef1f2"/>`),
    front: group('front', `<path d="M1090 772H1172L1162 886H1100Z" fill="${STEEL}" ${line}/><path d="M1110 794L1116 862" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`),
  }
  const meal = make('g', {}, calories.behind)
  meal.innerHTML = `<path d="M806 862C816 806 860 784 900 784S984 806 994 862C960 876 840 876 806 862Z" fill="#fff5ee" ${line}/><path d="M856 806C872 788 930 788 950 808C958 830 930 826 920 842C906 850 896 826 880 834C864 838 850 826 856 806Z" fill="#e08a0c"/><circle cx="884" cy="808" r="9" fill="#6f9a35"/><circle cx="920" cy="812" r="10" fill="#e8402c"/>`
  const ring = make('circle', { cx: 930, cy: 200, r: RING, fill: 'none', stroke: ORANGE, 'stroke-width': 30, 'stroke-linecap': 'round', transform: 'rotate(-90 930 200)', pathLength: 1 }, calories.cards)
  const macros = ['#3f8f3a', '#2a78d6', '#fdb506'].map((stroke) => make('path', { stroke, 'stroke-width': 22, 'stroke-linecap': 'round' }, calories.cards))

  const scenes = [groceries, cooking, budget, calories]
  const heldGoods = goods.map((art) => { const g = make('g', {}, held); g.innerHTML = art; return g })
  const heldCoin = make('g', {}, held)
  heldCoin.innerHTML = COIN
  const ladle = make('g', {}, held), spoon = make('g', {}, held)
  ladle.innerHTML = `<path d="M-46 0H190" stroke="${INK}" stroke-width="24" stroke-linecap="round"/><path d="M-46 0H190" stroke="${STEEL}" stroke-width="10" stroke-linecap="round"/><ellipse cx="196" rx="30" ry="22" fill="${STEEL}" ${line}/>`
  spoon.innerHTML = `<path d="M-40 0H92" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M-40 0H92" stroke="${STEEL}" stroke-width="7" stroke-linecap="round"/><ellipse cx="112" rx="32" ry="20" fill="${STEEL}" ${line}/>`
  const bite = make('path', { d: 'M88-6C92-30 130-32 136-6Z', fill: '#fff5ee', stroke: INK, 'stroke-width': 6 }, spoon)

  const shown = (el: Element, yes: boolean) => set(el, { visibility: yes ? 'inherit' : 'hidden' })
  const thing = (el: Element, p: Point, size: number, spin = 0) => set(el, { transform: `translate(${p.x} ${p.y}) rotate(${spin}) scale(${size})` })

  /** Something let go: it falls, then settles with a small bounce. */
  function fall(t: number, i: number, over: Point, to: Point) {
    const p = part(t, dropped(i), 0.3), from = { x: over.x + HOLD.x, y: over.y + HOLD.y }
    return { x: mix(from.x, to.x, p), y: mix(from.y, to.y, p * p) - 14 * Math.sin(part(t, dropped(i) + 0.3, 0.18) * Math.PI) }
  }

  return function render(time: number) {
    const which = Math.floor(time / LONG) % 4, t = time % LONG
    const there = back(part(t, 0, 0.45), 1.2) * (1 - inn(part(t, LONG - 0.3, 0.3)))
    scenes.forEach((scene, i) => {
      for (const el of [scene.cards, scene.behind, scene.front]) shown(el, i === which)
      if (i !== which) return
      set(scene.cards, { transform: `translate(995 200) scale(${there}) translate(-995 -200)` })
      for (const el of [scene.behind, scene.front]) set(el, { transform: `translate(985 ${TABLE}) scale(${there}) translate(-985 -${TABLE})` })
    })

    const breath = 4 * Math.sin(time * 2)
    let hand: Point = REST, lean = 1, nod = 3, happy = false, open = 0, look: Point | null = null
    for (const el of [...heldGoods, heldCoin, ladle, spoon]) shown(el, false)

    if (which === 0) {
      const over = { x: 996, y: 606 }
      hand = carry(t, () => ({ x: 852, y: 632 }), over)
      goods.forEach((_, i) => {
        const inHand = t >= taken(i) && t < dropped(i), size = 1.75
        shown(heldGoods[i], inHand)
        if (inHand) thing(heldGoods[i], { x: hand.x + HOLD.x, y: hand.y + HOLD.y }, size)
        shown(inCrate[i], t >= dropped(i))
        thing(inCrate[i], fall(t, i, over, { x: crateX[i], y: i === 3 ? 742 : 782 }), size, 40 * part(t, dropped(i), 0.3) * (i % 2 ? -1 : 1))
        const p = out(part(t, dropped(i) + 0.22, 0.25))
        set(ticks[i], { 'stroke-dasharray': `${p} 2`, opacity: p > 0 ? 1 : 0 })
        if (t > dropped(i) + 0.15 && t < dropped(i) + 0.4) look = { x: 1000, y: 200 }
      })
      happy = t > dropped(3) + 0.25
    }
    if (which === 1) {
      const w = t * 4.6, ready = both(part(t, 0.2, 0.5)) * (1 - both(part(t, LONG - 0.7, 0.4)))
      const stir = { x: 878 + 40 * Math.cos(w), y: 584 + 12 * Math.sin(w) }, tip = { x: 1000 + 62 * Math.cos(w), y: 752 + 12 * Math.sin(w) }
      hand = { x: mix(REST.x, stir.x, ready), y: mix(REST.y, stir.y, ready) }
      const angle = Math.atan2(tip.y - hand.y, tip.x - hand.x)
      shown(ladle, ready > 0.35)
      set(ladle, { transform: `translate(${hand.x} ${hand.y}) rotate(${(angle * 180) / Math.PI}) scale(${Math.hypot(tip.x - hand.x, tip.y - hand.y) / 200} 1)` })
      flames.forEach((f, i) => set(f.el, { transform: `translate(${f.x} 864) scale(1 ${0.85 + 0.25 * Math.sin(time * 17 + i * 2)})` }))
      bits.forEach((el, i) => {
        const p = (((t - 0.9 - i * 0.07) % 1.7) / 0.75), up = t > 0.9 + i * 0.07 && t < LONG - 0.9 && p < 1
        shown(el, up)
        if (up) set(el, { transform: `translate(${940 + i * 30 + (i % 2 ? 26 : -20) * p} ${752 - (120 + (i % 3) * 34) * 4 * p * (1 - p)}) rotate(${p * 300 * (i % 2 ? 1 : -1)})` })
      })
      steam.forEach((el, i) => {
        const p = (time * 0.42 + i / 3) % 1, x = 950 + i * 62, y = 640 - p * 330, sway = 22 * Math.sin(time * 1.6 + i * 2)
        set(el, { d: `M${x} ${y + 100}C${x - 34 + sway} ${y + 62} ${x + 34 + sway} ${y + 38} ${x + sway} ${y}`, opacity: 0.75 * Math.sin(p * Math.PI) * part(t, 0.4, 0.5) })
      })
      lean = 2.5
      happy = t > 4.6 && t < 6.2
    }
    if (which === 2) {
      const over = { x: 1004, y: 586 }
      hand = carry(t, (i) => ({ x: 854, y: 800 + i * 24 - HOLD.y - 34 }), over)
      const n = [0, 1, 2, 3].filter((i) => t >= taken(i) && t < dropped(i))
      shown(heldCoin, n.length > 0)
      thing(heldCoin, { x: hand.x + HOLD.x, y: hand.y + HOLD.y }, 1.75)
      let total = 0
      inJar.forEach((el, i) => {
        shown(pile[3 - i], t < taken(i))
        shown(el, t >= dropped(i))
        thing(el, fall(t, i, over, jarAt[i]), 1.75)
        total += out(part(t, dropped(i) + 0.25, 0.3)) / 4
        const tall = bars[i] * out(part(t, 0.5 + i * 0.25, 0.6))
        set(spent[i], { y: 322 - tall, height: tall })
        if (t > dropped(i) + 0.2 && t < dropped(i) + 0.5) look = { x: 1000, y: 200 }
      })
      set(saved, { d: `M930 104H${930 + 200 * total + 0.1}`, opacity: total > 0 ? 1 : 0 })
      happy = t > dropped(3) + 0.25
    }
    if (which === 3) {
      const BITE = 1.85, u = t - 0.4, n = Math.min(2, Math.max(0, Math.floor(u / BITE))), v = u - n * BITE, active = t < 0.4 + BITE * 3
      const mouth = turn(turn(MOUTH, NECK, 2), WAIST, 1), plate = { x: 948 - n * 14, y: 716 }, near = { x: mouth.x + 124, y: mouth.y + 22 }
      const cycle: [number, Point][] = [[0, n ? { x: 836, y: 600 } : REST], [0.4, plate], [0.6, { x: plate.x - 24, y: plate.y + 14 }], [1.15, near], [1.35, near], [BITE, { x: 836, y: 600 }]]
      hand = active ? along(v, cycle) : along(t, [[0.4 + BITE * 3, { x: 836, y: 600 }], [LONG - 0.4, REST]])
      const up = active ? both(part(v, 0.6, 0.5)) * (1 - both(part(v, 1.4, 0.45))) : 0
      const angle = mix(112, 188, up)
      shown(spoon, t > 0.25 && t < LONG - 0.35)
      set(spoon, { transform: `translate(${hand.x} ${hand.y}) rotate(${angle}) scale(1 -1)` })
      shown(bite, active && v > 0.55 && v < 1.28)
      const eaten = n + (v > 0.55 || !active ? 1 : 0), counted = n + out(part(v, 1.3, 0.4))
      const left = 1 - 0.24 * Math.min(3, eaten)
      set(meal, { transform: `translate(900 864) scale(${mix(0.75, 1, left)} ${left}) translate(-900 -864)` })
      set(ring, { 'stroke-dasharray': `${counted * 0.25} 2`, opacity: counted > 0 ? 1 : 0 })
      macros.forEach((el, i) => set(el, { d: `M1066 ${130 + i * 70}h${[26, 20, 14][i] * counted + 0.1}`, opacity: counted > 0 ? 1 : 0 }))
      if (active && v > 0.9 && v < 1.35) open = Math.sin(part(v, 0.9, 0.45) * Math.PI)
      else if (v > 1.35 || !active || (n > 0 && v < 0.4)) open = -Math.abs(Math.sin(time * 9)) // chewing
      if (v > 0.75 && v < 1.35) nod = 2
      happy = v > 1.4 || !active
    }

    // He leans from the waist, more when he reaches further. Then the elbow follows from where the hand must be
    const reach = Math.hypot(hand.x - SHOULDER.x, hand.y - SHOULDER.y)
    lean += 5 * part(reach, 280, 200)
    const body = (p: Point) => { const q = turn(p, WAIST, lean); return { x: q.x, y: q.y + breath } }
    const shoulder = body(SHOULDER), far = Math.min(UPPER + LOWER - 4, Math.max(40, Math.hypot(hand.x - shoulder.x, hand.y - shoulder.y)))
    const palm = toward(shoulder, hand, far), bend = Math.acos(Math.min(1, Math.max(-1, (UPPER ** 2 + far ** 2 - LOWER ** 2) / (2 * UPPER * far))))
    const joint = turn(toward(shoulder, palm, UPPER), shoulder, (bend * 180) / Math.PI)
    const beside = (a: Point, b: Point, off: number, p: Point) => { const long = Math.hypot(b.x - a.x, b.y - a.y) || 1; return `${p.x - ((b.y - a.y) / long) * off} ${p.y + ((b.x - a.x) / long) * off}` }
    set(P.upper, { transform: `translate(0 ${breath}) rotate(${lean} ${WAIST.x} ${WAIST.y})` })
    set(underTowel, { transform: `rotate(${-lean} ${WAIST.x} ${WAIST.y}) translate(0 ${-breath})` }) // it is inside his body, which has already moved
    const inSleeve = toward(shoulder, joint, 88)
    set(upper, { d: `M${beside(shoulder, joint, -57, inSleeve)}L${beside(shoulder, joint, -55, joint)}A55 55 0 0 1 ${beside(shoulder, joint, 55, joint)}L${beside(shoulder, joint, 57, inSleeve)}` })
    set(upperShade, { d: `M${beside(shoulder, joint, 42, toward(shoulder, joint, 100))}L${beside(shoulder, joint, 41, joint)}` })
    // The sleeve grows out of the shirt: no line where they meet
    const neck = body({ x: 540, y: 442 }), cuff = toward(shoulder, joint, 112), cuffTop = beside(shoulder, joint, -70, cuff), cuffLow = beside(shoulder, joint, 68, cuff), cuffEnd = beside(shoulder, joint, 0, toward(shoulder, joint, 134))
    const down = toward({ x: 0, y: 0 }, { x: joint.x - shoulder.x, y: joint.y - shoulder.y }, 1) // the way his upper arm points
    const outside = toward({ x: 0, y: 0 }, { x: down.y + 0.27, y: -down.x - 0.8 }, 1), round = { x: shoulder.x + outside.x * 76, y: shoulder.y + outside.y * 76 }
    // With the arm down, the sleeve's underside ends behind the towel. Raised, it meets the side of the shirt
    const raised = part(down.x, 0.6, 0.25), under = { x: shoulder.x + down.x * 34 - down.y * 68, y: shoulder.y + down.y * 34 + down.x * 68 }, armpit = body({ x: 610, y: 636 })
    set(sleeve, { d: `M${neck.x} ${neck.y}Q${round.x + outside.y * 50} ${round.y - outside.x * 50} ${round.x} ${round.y}Q${round.x - outside.y * 34} ${round.y + outside.x * 34} ${cuffTop}Q${cuffEnd} ${cuffLow}L${mix(under.x, armpit.x, raised)} ${mix(under.y, armpit.y, raised)}` })
    set(sleeveShade, { d: `M${beside(shoulder, joint, 55, toward(shoulder, joint, 40))}L${beside(shoulder, joint, 55, toward(shoulder, joint, 108))}` })
    set(lower, { d: bone(joint, 55, palm, 40) })
    set(elbow, { d: bone(joint, 51, toward(joint, shoulder, 22), 51) })
    set(lowerShade, { d: `M${beside(joint, palm, 41, joint)}L${beside(joint, palm, 29, toward(joint, palm, LOWER - 46))}` })
    const wrist = toward(joint, palm, LOWER - 62)
    set(band, { d: `M${beside(joint, palm, -43, wrist)}Q${beside(joint, palm, 0, toward(joint, palm, LOWER - 50))} ${beside(joint, palm, 43, wrist)}` })
    set(fist, { transform: `translate(${palm.x} ${palm.y}) rotate(${(Math.atan2(palm.y - joint.y, palm.x - joint.x) * 180) / Math.PI}) scale(1.32)` })

    // His face follows his hand
    const eye = look ?? hand, dx = eye.x - 410, dy = eye.y - 250, long = Math.hypot(dx, dy) || 1
    nod += look ? -5 : 4 * part(dy, 150, 400)
    set(P.head, { transform: `rotate(${nod} ${NECK.x} ${NECK.y})` })
    set(P.pupils, { transform: `translate(${(9 * dx) / long} ${(11 * dy) / long})` })
    const blink = !happy && time % 3.7 > 3.58
    set(P.eyes, { opacity: happy || blink ? 0 : 1 })
    set(P['eyes-shut'], { opacity: blink ? 1 : 0 })
    set(P['eyes-happy'], { opacity: happy ? 1 : 0 })
    const wide = which === 3 ? (open > 0 ? open : 0.3 - 0.25 * open) : happy ? 1 : 0
    set(P.mouth, { opacity: wide > 0.05 ? 1 : 0, transform: `translate(0 ${334 * (1 - wide)}) scale(1 ${wide || 1})` })
    set(P['mouth-smile'], { opacity: wide > 0.05 ? 0 : 1 })
    // The towel hangs straight down his chest, clear of the arm
    set(P.towel, { transform: `rotate(${17 + 1.2 * Math.sin((time * TAU) / 1.9)} 500 430)` })
  }
}
