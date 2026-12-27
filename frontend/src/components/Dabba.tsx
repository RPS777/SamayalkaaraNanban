// The masala dabba, drawn in small squares. Decoration only, so screen readers skip it.
const GRID = 96
const STEP = 5
const MIDDLE = 240
// Decides which squares are filled, so areas look lighter or darker
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

const wrap = (value: number, size: number) => ((value % size) + size) % size - size / 2

// What is in each cup: x and y are measured from the cup's middle
const fillings: ((x: number, y: number) => number)[] = [
  (x, y) => 0.42 + 0.4 * Math.sin(Math.hypot(x, y) / 4.5 + 2 * Math.atan2(y, x)), // curd
  (x, y) => (Math.hypot(wrap(x, 30), wrap(y, 30)) < 13 ? 0.92 : 0.2), // tomatoes
  (x, y) => (Math.sin(x / 5 + Math.sin(y / 7) * 2) * Math.cos(y / 6) > 0 ? 0.95 : 0.55), // coriander
  (_, y) => 0.3 + y / 275, // milk
  (x, y) => (Math.abs(Math.hypot(wrap(x, 26), wrap(y, 26)) - 7.5) < 3.5 ? 0.8 : 0.15), // carrots
  (x, y) => (wrap(x + y, 18) < 0 ? 0.9 : 0.12), // chillies
  (x, y) => (Math.sin(y / 5 + Math.sin(x / 7) * 2) * Math.cos(x / 6) > 0 ? 0.95 : 0.5), // spinach
]

const cups = fillings.map((fill, i) => {
  const angle = ((i - 1) * 60 - 90) * (Math.PI / 180)
  const distance = i ? 134 : 0
  return { fill, x: MIDDLE + distance * Math.cos(angle), y: MIDDLE + distance * Math.sin(angle) }
})

function draw() {
  let ink = ''
  let accent = ''
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const x = column * STEP + STEP / 2
      const y = row * STEP + STEP / 2
      const fromMiddle = Math.hypot(x - MIDDLE, y - MIDDLE)
      if (fromMiddle > 224) continue
      const cup = cups.findIndex((c) => Math.hypot(x - c.x, y - c.y) < 60)
      let tone = fromMiddle > 213 ? 1 : 0.04
      if (cup >= 0) {
        const { fill, x: cupX, y: cupY } = cups[cup]
        const fromCup = Math.hypot(x - cupX, y - cupY)
        tone = fromCup > 54 ? 1 : fromCup > 49 ? 0 : fill(x - cupX, y - cupY)
      }
      if (tone <= (DITHER[(row % 4) * 4 + (column % 4)] + 0.5) / 16) continue
      const square = `M${column * STEP} ${row * STEP}h4v4h-4z`
      if (cup === 0) accent += square
      else ink += square
    }
  }
  return { ink, accent }
}

const picture = draw()

export function Dabba({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 480" className={className}>
      <path d={picture.ink} className="fill-ink" />
      <path d={picture.accent} className="fill-accent" />
    </svg>
  )
}
