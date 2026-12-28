import { NanbanDrawing } from './NanbanDrawing'
import './nanban.css'

/** The same seven moods the app already uses in frontend/src/pet/sheet.ts. */
export const moods = ['idle', 'hello', 'talking', 'happy', 'sorry', 'listening', 'thinking'] as const
export type Mood = (typeof moods)[number]

const views = {
  full: { box: '0 0 1000 1430', shape: 1000 / 1430 },
  face: { box: '-20 -20 580 580', shape: 1 },
}

type Props = {
  mood: Mood
  /** On the screen, in pixels. */
  width: number
  /** `face` is a round badge with his head and shoulders, for small places. */
  view?: keyof typeof views
}

/** Nanban, moving to his mood. A picture only: whatever he says must also be written. */
export function Nanban({ mood, width, view = 'full' }: Props) {
  const { box, shape } = views[view]
  return (
    <span className={`nanban nanban-${view}`} data-mood={mood} aria-hidden="true" style={{ width, height: width / shape }}>
      <NanbanDrawing view={box} />
    </span>
  )
}
