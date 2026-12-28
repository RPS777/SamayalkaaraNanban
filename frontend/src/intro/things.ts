// What flies out of the box: masalas, groceries, money and calories. Our own fixed drawings, about 50 wide, around 0 0.
import { INK } from './box'

const s = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`
const say = (text: string, size: number, y: number) => `<text y="${y}" text-anchor="middle" font-family="Anek Latin, system-ui, sans-serif" font-weight="800" font-size="${size}" fill="${INK}">${text}</text>`
const coin = `<circle r="19" fill="#fdb506" ${s}/><circle r="14" fill="none" stroke="#b97a00" stroke-width="2"/>${say('₹', 21, 7.5)}`
const flame = `<path d="M0-25C4-14 17-9 17 6C17 17 9 24 0 24S-17 17-17 6C-17-2-12-6-10-13C-5-10-4-6-3-3C1-9 1-17 0-25Z" fill="#ff5b1f" ${s}/><path d="M1-3C3 4 9 6 9 13C9 19 5 22 0 22S-9 19-9 13C-9 9-6 7-5 3C-2 5 0 2 1-3Z" fill="#ffcb4d"/>`
export const THINGS = [
  `<path d="M-19-9C-9-13 1-9 9 0C14 6 18 13 21 21C8 19-5 14-12 5C-16 0-19-4-19-9Z" fill="#d8341f" ${s}/><path d="M-19-8C-23-12-22-18-17-20" fill="none" stroke="#5d7a2a" stroke-width="5" stroke-linecap="round"/><path d="M-9-5C-2-3 5 3 9 9" fill="none" stroke="#ff9a86" stroke-width="2.6" stroke-linecap="round"/>`, // chilli
  coin,
  `<circle cy="2" r="19" fill="#e8402c" ${s}/><path d="M0-15L-10-20L-6-12L-14-8L-3-8L1 0L4-8L14-9L7-13L10-20Z" fill="#6f9a35" ${s}/><path d="M-11 4C-11 10-8 13-4 15" fill="none" stroke="#ffa294" stroke-width="3" stroke-linecap="round"/>`, // tomato
  `<rect x="-33" y="-14" width="66" height="28" rx="14" fill="#fff5ee" ${s}/>${say('350 kcal', 14.5, 5)}`,
  `<path d="M0 24V-2" ${s}/><path d="M0 2C-6 4-18 2-19-7C-20-13-13-15-10-12C-11-21 0-25 2-17C6-24 17-19 13-11C20-12 22-2 15 1C10 4 4 4 0 2Z" fill="#6f9a35" ${s}/>`, // coriander
  `<ellipse cy="1" rx="16" ry="21" fill="#fff5ee" ${s}/><path d="M-8 3C-8-5-5-11-1-14" fill="none" stroke="#ddd0cb" stroke-width="3.5" stroke-linecap="round"/>`, // egg
  `<rect x="-31" y="-17" width="62" height="34" rx="4" fill="#9cc48a" ${s}/><rect x="-26" y="-12" width="52" height="24" rx="2" fill="none" stroke="#4f7a40" stroke-width="1.8"/><circle r="10" fill="#d6ebcb"/>${say('₹', 17, 6)}`, // note
  flame,
  `<path d="M0-22C2-13 20-11 20 5C20 16 11 21 0 21S-20 16-20 5C-20-11-2-13 0-22Z" fill="#c2557e" ${s}/><path d="M-3-8C-12-2-12 10-6 17M3-8C12-2 12 10 6 17" fill="none" stroke="#f0a9c4" stroke-width="2.6" stroke-linecap="round"/>`, // onion
  `<g transform="rotate(35)"><path d="M-8-9C-4-13 4-13 8-9L2 24Q0 28-2 24Z" fill="#ff8a1f" ${s}/><path d="M0-11L-8-23M0-11V-25M0-11L8-23" fill="none" stroke="#5d7a2a" stroke-width="4.5" stroke-linecap="round"/><path d="M-5-1H1M-1 8H3" stroke="#c25a08" stroke-width="2.2" stroke-linecap="round"/></g>`, // carrot
  coin,
  Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M0-3C-6-9-5-16 0-22C5-16 6-9 0-3Z" fill="#8a5a2b" ${s}/>`).join('') + `<circle r="4.5" fill="#5d3a18"/>`, // star anise
]
