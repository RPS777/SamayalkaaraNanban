// One player for the whole app. Phones only let a page speak after a tap, and an iPhone remembers that for each player.
export const player = new Audio()
let unlocked = false
let beeper: AudioContext | null = null

/** A tenth of a second of silence, as a WAV file. */
function silence() {
  const bytes = new Uint8Array(44 + 800).fill(128)
  const view = new DataView(bytes.buffer)
  const write = (at: number, letters: string) => [...letters].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)))
  write(0, 'RIFF')
  view.setUint32(4, 836, true)
  write(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 8000, true)
  view.setUint32(28, 8000, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  write(36, 'data')
  view.setUint32(40, 800, true)
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
}

/** Call this inside a tap, so that sounds that arrive a moment later may play. */
export function unlockSound() {
  unlockBeep() // a timer from before a refresh may still be running
  if (unlocked) return
  player.src = silence()
  player.play().then(
    () => (unlocked = true),
    () => {},
  )
}

/** Call this inside a tap, so that the timer may beep later. */
export function unlockBeep() {
  soundTools().resume().catch(() => {})
}

/** The browser's sound tools, for beeping and for hearing how loud the mic is. One for the whole app. */
export function soundTools() {
  beeper ??= new AudioContext()
  return beeper
}

export function beep() {
  if (!beeper) return
  for (const after of [0, 0.25, 0.5]) {
    const tone = beeper.createOscillator()
    const volume = beeper.createGain()
    tone.frequency.value = 880
    volume.gain.value = 0.4
    tone.connect(volume).connect(beeper.destination)
    tone.start(beeper.currentTime + after)
    tone.stop(beeper.currentTime + after + 0.15)
  }
}
