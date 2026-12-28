// The anjaraipetti: seven cups in a round steel tin. The logo and the opening draw it from the same numbers.
export const INK = '#1e120d'
export const TAU = Math.PI * 2

/** Each cup's masala: its colour, and the light on top. The middle cup first. */
export const MASALAS = [
  ['#ff5b1f', '#ff8a5a'], ['#f2a900', '#ffcb4d'], ['#8a5a2b', '#ad7a45'], ['#7f9a3a', '#a4bf5a'], ['#f7efdd', '#ffffff'], ['#3a2a20', '#5d4636'], ['#d8341f', '#f0604c'],
]

/** Where a cup is, from the middle of the box. `flat` is 1 from straight above, and less when the box leans back. */
export function cupAt(cup: number, r: number, flat: number, turn: number) {
  if (!cup) return { x: 0, y: 0 }
  const angle = turn + ((cup - 1) / 6) * TAU - Math.PI / 2
  return { x: Math.cos(angle) * r * 0.59, y: Math.sin(angle) * r * 0.59 * flat }
}
