import { useEffect, useRef, useState } from 'react'
import { problemCode, voiceToText } from '../api/client'
import { unlockSound } from '../cook/sound'
import { Nanban, type Mood } from '../nanban/Nanban'
import { talkTest as text } from '../text/talkTest'
import { useTurn } from '../voice/useTurn'

type Line = keyof typeof text.lines
const questions: Line[] = ['name', 'ate']
const mainButton = 'min-h-15 w-full rounded-full px-6 text-xl font-medium'

/** A hidden page, /talk-test, to try a conversation without tapping on real phones. Remove it once the profile chat can talk. */
export function TalkTest() {
  const turn = useTurn()
  const [at, setAt] = useState(0)
  const [line, setLine] = useState<Line>('name')
  const [stage, setStage] = useState<'start' | 'going' | 'thinking' | 'resting' | 'over'>('start')
  const [heard, setHeard] = useState<{ words: string; times: string }[]>([])
  const [note, setNote] = useState('')
  const run = useRef(0) // only the newest conversation may go on

  useEffect(() => {
    document.title = `${text.title} | Anjaraipetti`
    const runs = run
    return () => {
      runs.current++
    }
  }, [])

  async function talk(from: number) {
    unlockSound()
    const mine = ++run.current
    const isOld = () => mine !== run.current
    setStage('going')
    setNote('')
    if (from === 0) setHeard([])

    async function speak(next: Line) {
      setLine(next)
      const played = await turn.say(`/voice/en-IN/test-${next}.mp3`)
      if (!isOld() && !played) setNote(text.noVoice)
    }
    function rest(why: string) {
      setNote(why)
      setStage('resting')
    }

    for (let question = from; question < questions.length; question++) {
      setAt(question)
      await speak(questions[question])
      for (let tries = 1; ; tries++) {
        if (isOld()) return
        const opened = Date.now()
        let micTime = 0
        const result = await turn.listen(() => (micTime = Date.now() - opened))
        if (isOld()) return
        let problem = result.clip ? '' : result.why
        if (result.clip) {
          setStage('thinking')
          const sent = Date.now()
          try {
            const { text: words } = await voiceToText(result.clip)
            if (isOld()) return
            setHeard((all) => [...all, { words, times: text.times(micTime, Date.now() - sent) }])
            setStage('going')
            break
          } catch (error) {
            if (isOld()) return
            problem = problemCode(error) ?? 'offline'
          }
          setStage('going')
        }
        if (problem === 'cancelled') return rest('')
        if (problem !== 'nobody' && problem !== 'nothing_heard') return rest(`${text.problem} ${problem}`)
        if (tries === 2) return rest(text.silent)
        await speak('again')
      }
    }
    await speak('bye')
    if (!isOld()) setStage('over')
  }

  function stop() {
    run.current++
    turn.stop()
    setStage('resting')
  }

  const listening = turn.state === 'listening'
  const mood: Mood =
    stage === 'start' ? 'hello' : stage === 'over' ? 'happy' : stage === 'thinking' ? 'thinking' : turn.state === 'speaking' ? (line === 'again' ? 'sorry' : 'talking') : listening ? 'listening' : 'idle'

  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-4 text-center text-xl">
      <h1 className="text-3xl font-bold">{text.title}</h1>
      <Nanban mood={mood} width={190} />
      <p aria-live="polite" className="text-2xl text-ink">
        {stage === 'start' ? text.about : text.lines[line]}
      </p>
      <p role="status" className="min-h-8 font-medium">
        {stage === 'thinking' ? text.now.thinking : text.now[turn.state]}
      </p>
      {note && <p role="alert">{note}</p>}

      {stage === 'start' || stage === 'over' ? (
        <button type="button" onClick={() => talk(0)} className={`${mainButton} bg-accent text-on-accent`}>
          {stage === 'start' ? text.start : text.restart}
        </button>
      ) : stage === 'resting' ? (
        <button type="button" onClick={() => talk(at)} className={`${mainButton} bg-accent text-on-accent`}>
          {text.goOn}
        </button>
      ) : (
        <>
          {listening && (
            <button type="button" onClick={turn.done} className={`${mainButton} bg-ink text-page`}>
              {text.done}
            </button>
          )}
          <button type="button" onClick={stop} className="min-h-12 px-4 underline underline-offset-4">
            {text.stop}
          </button>
        </>
      )}

      {heard.map(({ words, times }, i) => (
        <p key={i} className="w-full rounded-xl border border-line bg-panel px-5 py-4 text-left wrap-break-word">
          {text.heard} <span className="font-medium text-ink">{words}</span>
          <span className="mt-1 block text-base text-sub">{times}</span>
        </p>
      ))}
      <p className="text-[17px] text-sub">{text.privacy}</p>
    </div>
  )
}
