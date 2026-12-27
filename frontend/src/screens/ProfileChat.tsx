import { useEffect, useRef, useState, type ReactNode } from 'react'
import { saveProfile, type Schemas } from '../api/client'
import { signOut } from '../auth/auth'
import { Logo } from '../components/Logo'
import { ThemeSwitch } from '../components/ThemeSwitch'
import { AnswerBox } from '../profile/AnswerBox'
import { AnswerList } from '../profile/AnswerList'
import { inWords, questions, type Answers, type AnswerValue } from '../profile/questions'
import { nameLanguage, words as en } from '../text'

const text = en.profile

/** Nanban gets to know a new person, one question at a time. Nothing is saved until they agree at the end. */
export function ProfileChat({ onDone }: { onDone: (profile: Schemas['Profile']) => void }) {
  const [answers, setAnswers] = useState<Partial<Answers>>({})
  const [changing, setChanging] = useState<keyof Answers | null>(null)
  const [saving, setSaving] = useState<'no' | 'busy' | 'failed'>('no')
  const [saved, setSaved] = useState<Schemas['Profile'] | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const summary = useRef<HTMLDivElement>(null)

  const next = questions.find(({ id }) => (changing ? id === changing : answers[id] === undefined))
  const answered = questions.filter(({ id }) => answers[id] !== undefined && id !== changing)
  const name = answers.name ?? ''

  useEffect(() => {
    document.title = `${text.chatTitle} | Nanban`
  }, [])

  useEffect(() => {
    // The summary is long, so start at its top: people should see their allergies before they save
    if (summary.current && saving === 'no') summary.current.scrollIntoView({ block: 'start' })
    else end.current?.scrollIntoView({ block: 'end' })
  }, [answers, changing, saving, saved])

  function answer(value: AnswerValue) {
    if (next) setAnswers({ ...answers, [next.id]: value })
    setChanging(null)
  }

  async function save() {
    setSaving('busy')
    try {
      setSaved(await saveProfile({ ...answers, language: nameLanguage })) // the language this phone already has
      setSaving('no')
    } catch {
      setSaving('failed')
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-10">
      <header className="flex items-center gap-4 py-2.5">
        <span className="mr-auto">
          <Logo />
        </span>
        <button type="button" onClick={() => signOut()} className="min-h-11 text-sub underline underline-offset-4">
          {en.account.signOut}
        </button>
        <ThemeSwitch />
      </header>
      <main>
        <h1 className="sr-only">{text.chatTitle}</h1>
        <div role="log" className="mt-4 grid gap-3">
          <Bubble>{text.hello}</Bubble>
          {answered.map((question) => (
            <Exchange key={question.id} asked={text.ask[question.id](name)} answer={inWords(question, answers[question.id]!)} />
          ))}
          {next && (
            <Bubble>
              {changing && `${text.letsChange} `}
              {text.ask[next.id](name)}
              {next.id in text.hints && <span className="mt-1 block text-[17px] text-sub">{text.hints[next.id as keyof typeof text.hints]}</span>}
            </Bubble>
          )}
          {!next && (
            <div ref={saved ? null : summary} className="scroll-mt-4">
              <Bubble>{text.allGood}</Bubble>
            </div>
          )}
          {saved && <Bubble>{text.calories(saved.maintenance_kcal.toLocaleString('en-IN'))}</Bubble>}
        </div>

        <div className="mt-5">
          {next ? (
            <AnswerBox key={next.id} question={next} value={answers[next.id]} onAnswer={answer} />
          ) : saved ? (
            <BigButton onClick={() => onDone(saved)}>{text.open}</BigButton>
          ) : (
            <div className="grid gap-4">
              <AnswerList
                rows={questions.map((question) => ({ question, value: answers[question.id]! }))}
                onChange={(question) => setChanging(question.id as keyof Answers)}
              />
              {saving === 'failed' && (
                <p role="alert" className="text-alert">
                  {text.notSaved}
                </p>
              )}
              <BigButton onClick={save} disabled={saving === 'busy'}>
                {saving === 'busy' ? text.saving : text.save}
              </BigButton>
            </div>
          )}
        </div>
        <div ref={end} className="h-4" />
      </main>
    </div>
  )
}

function Bubble({ children }: { children: ReactNode }) {
  return <p className="max-w-[85%] justify-self-start rounded-2xl rounded-bl-sm border border-line bg-panel px-4 py-3">{children}</p>
}

function Exchange({ asked, answer }: { asked: string; answer: string }) {
  return (
    <>
      <Bubble>{asked}</Bubble>
      <p className="max-w-[85%] justify-self-end rounded-2xl rounded-br-sm bg-ink px-4 py-3 break-words text-page">
        <span className="sr-only">{text.youSaid} </span>
        {answer}
      </p>
    </>
  )
}

function BigButton(button: { onClick: () => void; disabled?: boolean; children: string }) {
  return <button type="button" {...button} className="h-15 w-full rounded-full bg-accent text-xl font-medium text-on-accent disabled:opacity-60" />
}
