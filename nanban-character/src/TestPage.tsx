// Only for trying Nanban out. The app will take the src/nanban folder and leave this page behind.
import { useEffect, useState } from 'react'
import { moods, Nanban, type Mood } from './nanban/Nanban'
import './test-page.css'

const about: Record<Mood, string> = {
  idle: 'Waiting. He breathes, blinks and sways a little.',
  hello: 'He waves when someone opens the app.',
  talking: 'His mouth and hand move while his voice plays.',
  happy: 'He jumps when a dish is cooked.',
  sorry: 'Something went wrong.',
  listening: 'The mic is on, so his hand goes to his ear.',
  thinking: 'He is waiting for an answer.',
}

/** One voice question, from start to end, in the order the app would do it. */
const conversation: { mood: Mood; seconds: number }[] = [
  { mood: 'hello', seconds: 2.6 },
  { mood: 'listening', seconds: 3 },
  { mood: 'thinking', seconds: 2.5 },
  { mood: 'talking', seconds: 4 },
  { mood: 'happy', seconds: 2.6 },
  { mood: 'idle', seconds: 0 },
]

export function TestPage() {
  const [mood, setMood] = useState<Mood>('idle')
  const [step, setStep] = useState<number | null>(null)
  const [dark, setDark] = useState(false)
  const showing = step === null ? mood : conversation[step].mood

  useEffect(() => {
    if (step === null) return
    if (step === conversation.length - 1) {
      setMood('idle')
      setStep(null)
      return
    }
    const timer = setTimeout(() => setStep(step + 1), conversation[step].seconds * 1000)
    return () => clearTimeout(timer)
  }, [step])

  return (
    <main className={dark ? 'dark' : ''}>
      <h1>Nanban test page</h1>
      <div className="stage">
        <Nanban mood={showing} width={250} />
        <div className="small">
          <figure>
            <Nanban mood={showing} width={68} view="face" />
            <figcaption>Corner, 68</figcaption>
          </figure>
          <figure>
            <Nanban mood={showing} width={80} />
            <figcaption>Chat, 80</figcaption>
          </figure>
        </div>
      </div>
      <p role="status">
        <strong>{showing}</strong>: {about[showing]}
      </p>
      <div className="buttons">
        {moods.map((one) => (
          <button
            key={one}
            type="button"
            aria-pressed={showing === one}
            onClick={() => {
              setStep(null)
              setMood(one)
            }}
          >
            {one}
          </button>
        ))}
        <button type="button" className="main" onClick={() => setStep(0)}>
          Play a conversation
        </button>
        <button type="button" onClick={() => setDark(!dark)}>
          {dark ? 'Light background' : 'Dark background'}
        </button>
      </div>
    </main>
  )
}
