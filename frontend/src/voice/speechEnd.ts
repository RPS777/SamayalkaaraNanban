// Notices when someone starts and stops talking, only from how loud the mic is. Nothing is sent anywhere for this.

export const LOOK_EVERY = 50 // milliseconds
const NOBODY = 8000 // nobody spoke for this long
const FINISHED = 1200 // quiet for this long after talking. Shorter cuts off people who stop to think
const REAL_SPEECH = 200 // less than this is a click or a knock
const QUIETEST_VOICE = 0.008

export type Heard = 'waiting' | 'talking' | 'finished' | 'nobody'

/** Call the returned function every LOOK_EVERY milliseconds with the loudness, from 0 to 1. */
export function speechEnd() {
  let room = 0.02 // how loud the room is without a voice. Drops at once, and rises slowly
  let waited = 0
  let spoke = 0
  let quiet = 0
  let loudInARow = 0

  return (loudness: number): Heard => {
    const talking = spoke >= REAL_SPEECH
    room = loudness < room ? loudness : room + (loudness - room) * (talking ? 0.003 : 0.02)
    waited += LOOK_EVERY
    // Once they talk, softer sounds count too, such as the end of a word
    const isLoud = loudness > Math.max(QUIETEST_VOICE, room * (talking ? 2 : 3))
    loudInARow = isLoud ? loudInARow + 1 : 0
    if (isLoud) spoke += LOOK_EVERY
    if (loudInARow >= 2) quiet = 0
    else quiet += LOOK_EVERY

    if (spoke >= REAL_SPEECH) return quiet >= FINISHED ? 'finished' : 'talking'
    if (quiet >= FINISHED) spoke = 0
    return waited >= NOBODY ? 'nobody' : 'waiting'
  }
}
