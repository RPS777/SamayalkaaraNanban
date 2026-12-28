import { useEffect, useRef, useState } from 'react'
import { problemCode, saveProfile, talkProfile, type Schemas } from '../api/client'
import { signOut } from '../auth/auth'
import { Logo } from '../components/Logo'
import { ThemeSwitch } from '../components/ThemeSwitch'
import { unlockSound } from '../cook/sound'
import { Nanban, type Mood } from '../nanban/Nanban'
import { AnswerBox, Pill } from '../profile/AnswerBox'
import { AnswerList } from '../profile/AnswerList'
import { questionsIn, type Answers, type AnswerValue } from '../profile/questions'
import { nameLanguage, screenLanguage, words, wordsIn } from '../text'
import { useTurn } from '../voice/useTurn'

type Reply = Schemas['TalkReply']
type Turn = Parameters<typeof talkProfile>[0]
const languages: { code: NonNullable<Reply['state']['language']>; name: string }[] = [
  { code: 'en-IN', name: 'English' },
  { code: 'ta-IN', name: 'தமிழ்' },
  { code: 'tanglish', name: 'Tanglish' },
]
const mainButton = 'min-h-15 w-full rounded-full px-6 text-xl font-medium disabled:opacity-60'
const link = 'min-h-12 px-3 underline underline-offset-4'

/** Nanban gets to know a new person by talking. The server decides what he says next. Nothing is saved until they agree at the end. */
export function ProfileChat({ onDone }: { onDone: (profile: Schemas['Profile']) => void }) {
  const turn = useTurn()
  const { say, listen, stop } = turn
  const [reply, setReply] = useState<Reply | null>(null)
  const [stage, setStage] = useState<'start' | 'going' | 'thinking' | 'resting' | 'saving' | 'saved'>('start')
  const [byVoice, setByVoice] = useState(true)
  const [heard, setHeard] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState<Schemas['Profile'] | null>(null)
  const hello = useRef<Promise<Reply> | null>(null)
  const run = useRef(0) // only the newest turn may go on

  const state = reply?.state
  const language = state?.language ?? screenLanguage
  const all = wordsIn(language)
  const text = all.meet
  const answers = (state?.answers ?? {}) as Partial<Answers>
  const questions = questionsIn(all.profile)
  const asked = questions.find(({ id }) => id === state?.asking)
  const noted = questions.filter(({ id }) => (answers[id] ?? null) !== null)
  const confirming = !!state?.confirming

  useEffect(() => {
    document.title = `${words.profile.chatTitle} | ${words.appName}`
    const runs = run
    return () => {
      runs.current++
    }
  }, [])

  /** His first words are fetched before the tap, so that he answers it at once. */
  function firstWords() {
    hello.current ??= talkProfile({}).catch((error) => {
      hello.current = null
      throw error
    })
    return hello.current
  }
  useEffect(() => {
    firstWords().catch(() => {})
  }, [])

  function fail(error: unknown) {
    const code = problemCode(error)
    setNote(text.problems[code === 'app_busy' || code === 'ai_failed' ? code : 'offline'])
    setStage('resting')
  }

  /** Sends what they did, says the answer, listens, and so on until they stop. */
  async function go(first: Turn, voice = byVoice) {
    unlockSound()
    stop()
    const mine = ++run.current
    const isOld = () => mine !== run.current
    let next = first
    let now = reply
    let silent = 0
    setNote('')
    for (;;) {
      setStage('thinking')
      try {
        now = next.state || next.clip ? await talkProfile({ ...next, quiet: !voice }) : await firstWords()
      } catch (error) {
        if (isOld()) return
        if (next.clip && problemCode(error) === 'nothing_heard') next = { state: next.state, nobody: true }
        else return fail(error)
        continue
      }
      if (isOld()) return
      setReply(now)
      setHeard(now.heard ?? null)
      setStage('going')
      if (now.save) save(now)
      if (!voice) return
      if (now.sound) {
        const played = await say(`data:audio/mpeg;base64,${now.sound}`)
        if (isOld()) return
        if (!played) setNote(wordsIn(now.state.language ?? screenLanguage).meet.noVoice)
      } else setNote(wordsIn(now.state.language ?? screenLanguage).meet.noVoice)
      if (now.save) return

      const result = await listen()
      if (isOld()) return
      const spoken = wordsIn(now.state.language ?? screenLanguage).meet
      if (result.clip) {
        silent = 0
        next = { state: now.state, clip: result.clip }
      } else if (result.why === 'nobody' && silent === 0) {
        silent++
        next = { state: now.state, nobody: true }
      } else {
        if (result.why === 'nobody') setNote(spoken.waiting)
        else if (result.why !== 'cancelled') setNote(spoken.problems[result.why])
        setStage('resting')
        return
      }
    }
  }

  async function save(agreed: Reply) {
    setStage('saving')
    const talked = agreed.state.language ?? 'en-IN'
    try {
      // The screens follow what they spoke. Without a choice, they stay as this phone has them
      const screens = agreed.state.language ? (talked === 'ta-IN' ? 'ta-IN' : 'en-IN') : nameLanguage
      setSaved(await saveProfile({ ...(agreed.state.answers as Answers), language: screens, nanban_language: talked }))
      setStage('saved')
    } catch {
      setNote(wordsIn(talked).profile.notSaved)
      setStage('resting')
    }
  }

  function pause() {
    run.current++
    stop()
    setStage('resting')
  }

  const tap = (turnTaken: Turn) => state && go({ state, ...turnTaken })
  const busy = stage === 'thinking' || stage === 'saving'
  const listening = turn.state === 'listening'
  const mood: Mood = stage === 'start' ? 'hello' : stage === 'saved' ? 'happy' : busy ? 'thinking' : turn.state === 'speaking' ? 'talking' : listening ? 'listening' : note ? 'sorry' : 'idle'

  // At the end it comes before the Save button, so that people see their allergies
  const isReview = state?.asking === 'review'
  const notes = noted.length > 0 && (
    <section className="grid gap-2">
      <h2 className="text-[17px] text-sub">{text.noted}</h2>
      <AnswerList text={all.profile} rows={noted.map((question) => ({ question, value: answers[question.id]! }))} onChange={({ id }) => id !== 'maintenance_kcal' && tap({ change: id })} />
    </section>
  )

  return (
    <div className="mx-auto max-w-2xl px-4 pb-10">
      <header className="flex items-center gap-4 py-2.5">
        <span className="mr-auto">
          <Logo short />
        </span>
        <button type="button" onClick={() => signOut()} className="min-h-11 text-sub underline underline-offset-4">
          {words.account.signOut}
        </button>
        <ThemeSwitch />
      </header>
      <main lang={language === 'tanglish' ? 'en-IN' : language}>
        <h1 className="sr-only">{words.profile.chatTitle}</h1>
        <div className="mt-2 grid justify-items-center gap-3 text-center">
          <Nanban mood={mood} width={stage === 'start' ? 190 : isReview && !saved ? 90 : 140} />
          <p aria-live="polite" lang={language === 'tanglish' ? 'ta-Latn' : language} className="max-w-xl text-2xl leading-snug font-medium text-balance wrap-anywhere">
            {saved ? all.profile.calories(saved.maintenance_kcal.toLocaleString('en-IN')) : (reply?.say ?? text.hello)}
          </p>
          {heard && !saved && (
            <p className="max-w-full rounded-2xl bg-ink px-4 py-2 wrap-anywhere text-page">
              <span className="sr-only">{all.profile.youSaid} </span>
              {heard}
            </p>
          )}
          {stage !== 'start' && stage !== 'saved' && (
            <p role="status" className="min-h-7 text-sub">
              {stage === 'saving' ? all.profile.saving : stage === 'thinking' ? text.now.thinking : turn.state !== 'quiet' ? text.now[turn.state] : ''}
            </p>
          )}
          {note && (
            <p role="alert" className="text-alert">
              {note}
            </p>
          )}
        </div>

        {stage === 'start' && (
          <div className="mt-6 grid justify-items-center gap-3 text-center">
            <button type="button" onClick={() => go({})} className={`${mainButton} bg-accent text-on-accent`}>
              {text.start}
            </button>
            <p className="text-sub">{text.startNote}</p>
            <button
              type="button"
              onClick={() => {
                setByVoice(false)
                go({}, false)
              }}
              className={link}
            >
              {text.quiet}
            </button>
            <p className="text-[17px] text-sub">{text.privacy}</p>
          </div>
        )}

        {saved && (
          <button type="button" onClick={() => onDone(saved)} className={`${mainButton} mt-6 bg-accent text-on-accent`}>
            {all.profile.open}
          </button>
        )}

        {stage !== 'start' && !saved && (
          <div className="mt-4 grid gap-6">
            {(byVoice || stage === 'resting') && (
              <div className="grid min-h-15 justify-items-center">
                {stage === 'resting' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setByVoice(true)
                      go(state ? { state } : {}, true)
                    }}
                    className={`${mainButton} bg-accent text-on-accent`}
                  >
                    {text.goOn}
                  </button>
                ) : listening ? (
                  <button type="button" onClick={turn.done} className={`${mainButton} bg-ink text-page`}>
                    {text.done}
                  </button>
                ) : (
                  stage === 'going' && (
                    <button type="button" onClick={pause} className={link}>
                      {text.pause}
                    </button>
                  )
                )}
              </div>
            )}

            {isReview && notes}
            {state && (
              <section aria-label={text.orTap} className="grid gap-3">
                <h2 className="text-[17px] text-sub">{text.orTap}</h2>
                {state.asking === 'language' ? (
                  <Languages now={state.language} busy={busy} onChoose={(code) => tap({ language: code })} label={text.languages} />
                ) : confirming || state.asking === 'review' ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button type="button" disabled={busy} onClick={() => tap({ yes: true })} className={`${mainButton} bg-accent text-on-accent`}>
                      {confirming ? text.yes : all.profile.save}
                    </button>
                    {confirming && (
                      <button type="button" disabled={busy} onClick={() => tap({ yes: false })} className={`${mainButton} border border-sub`}>
                        {text.no}
                      </button>
                    )}
                  </div>
                ) : (
                  asked && (
                    <AnswerBox
                      key={`${asked.id} ${language}`}
                      question={asked}
                      value={answers[asked.id] ?? undefined}
                      busy={busy}
                      calm={byVoice}
                      text={all.profile}
                      onAnswer={(value: AnswerValue) => tap({ tapped: { [asked.id]: value } })}
                    />
                  )
                )}
              </section>
            )}

            {!isReview && notes}
            {state && state.asking !== 'language' && <Languages now={state.language} busy={busy} onChoose={(code) => tap({ language: code })} label={text.languages} />}
          </div>
        )}
      </main>
    </div>
  )
}

function Languages({ now, busy, onChoose, label }: { now?: string | null; busy: boolean; onChoose: (code: (typeof languages)[number]['code']) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap justify-center gap-2.5">
      {languages.map(({ code, name }) => (
        <Pill key={code} lang={code === 'tanglish' ? 'en-IN' : code} on={now === code} disabled={busy} onClick={() => onChoose(code)}>
          {name}
        </Pill>
      ))}
    </div>
  )
}
