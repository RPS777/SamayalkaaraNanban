import { useId, useState, type FormEvent } from 'react'
import { readNumber } from '../readNumber'
import { words as en, type Words } from '../text'
import type { AnswerValue, Question } from './questions'

const mainButton = 'min-h-13 rounded-full bg-accent px-7 text-lg font-medium text-on-accent disabled:opacity-60'
const inputBox = 'h-13 min-w-0 flex-1 rounded-lg border border-sub bg-panel px-4 text-ink'

type Props = {
  question: Question
  value?: AnswerValue
  busy?: boolean
  onAnswer: (value: AnswerValue) => void
  /** The words, if not in the language of the screens. */
  text?: Words['profile']
  /** Don't open the keyboard at once. */
  calm?: boolean
}

/** The right kind of box for a question: typing, one choice, or several. Give it a key, so each question starts fresh. */
export function AnswerBox(props: Props) {
  if (props.question.kind === 'choice' && props.question.several) return <SeveralChoices {...props} options={props.question.options} />
  if (props.question.kind === 'choice') return <OneChoice {...props} options={props.question.options} />
  if (props.question.kind === 'many') return <ManyChoices {...props} options={props.question.options} />
  return <Typed {...props} />
}

function Typed({ question, value, busy, onAnswer, text = en.profile, calm }: Props) {
  const [typed, setTyped] = useState(value === undefined ? '' : String(value))
  const [problem, setProblem] = useState(false)
  const id = useId()

  function submit(event: FormEvent) {
    event.preventDefault()
    const answer = check(question, typed)
    setProblem(answer === null)
    if (answer !== null) onAnswer(answer)
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-2">
      <div className="flex gap-2.5">
        <input
          autoFocus={!calm}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-label={text.labels[question.id]}
          aria-invalid={problem}
          aria-describedby={problem ? id : undefined}
          autoComplete="off"
          enterKeyHint="done"
          inputMode={question.kind === 'number' ? (question.whole ? 'numeric' : 'decimal') : 'text'}
          className={inputBox}
        />
        <button type="submit" disabled={busy} className={mainButton}>
          {text.send}
        </button>
      </div>
      {problem && (
        <p id={id} role="alert" className="text-alert">
          {text.problems[question.id as keyof typeof text.problems]}
        </p>
      )}
    </form>
  )
}

/** The answer if it follows the question's rule, or null. */
function check(question: Question, typed: string): AnswerValue | null {
  const words = typed.trim()
  if (question.kind === 'text') return words && words.length <= question.max ? words : null
  const number = readNumber(words)
  if (question.kind !== 'number' || number === null) return null
  if (number < question.min || number > question.max || (question.whole && !Number.isInteger(number))) return null
  return Math.round(number * 10) / 10
}

function OneChoice({ question, value, busy, onAnswer, options, text = en.profile }: Props & { options: Record<string, string> }) {
  return (
    <div role="group" aria-label={text.labels[question.id]} className="flex flex-wrap gap-2.5">
      {Object.entries(options).map(([key, name]) => (
        <Pill key={key} on={value === key} disabled={busy} onClick={() => onAnswer(key)}>
          {name}
        </Pill>
      ))}
    </div>
  )
}

/** Tap one or more. What is saved is the widest of them: someone who eats veg and non-veg gets both kinds of dishes. */
function SeveralChoices({ question, value, busy, onAnswer, options, text = en.profile }: Props & { options: Record<string, string> }) {
  const [picked, setPicked] = useState<string[]>(value === undefined ? [] : [String(value)])
  const widest = Object.keys(options).findLast((key) => picked.includes(key))

  return (
    <div role="group" aria-label={text.labels[question.id]} className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap gap-2.5">
        {Object.entries(options).map(([key, name]) => {
          const on = picked.includes(key)
          return (
            <Pill key={key} on={on} disabled={busy} onClick={() => setPicked(on ? picked.filter((other) => other !== key) : [...picked, key])}>
              {name}
            </Pill>
          )
        })}
      </div>
      <p aria-live="polite" className="text-[17px] text-sub">
        {widest ? text.youGet[widest as keyof typeof text.youGet] : text.pickSeveral}
      </p>
      <button type="button" disabled={busy || !widest} onClick={() => widest && onAnswer(widest)} className={mainButton}>
        {text.done}
      </button>
    </div>
  )
}

function ManyChoices({ question, value, busy, onAnswer, options, text = en.profile }: Props & { options: Record<string, string> }) {
  const [picked, setPicked] = useState((value as string[] | undefined) ?? [])
  const [typed, setTyped] = useState('')
  const names = [...new Set([...Object.keys(options), ...picked])]

  // "prawns, cashew" adds two. Small letters, so the same word always matches.
  const withTyped = [...new Set([...picked, ...typed.split(',').map((word) => word.trim().toLowerCase()).filter(Boolean)])]

  function add(event: FormEvent) {
    event.preventDefault()
    setPicked(withTyped)
    setTyped('')
  }

  return (
    <div role="group" aria-label={text.labels[question.id]} className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap gap-2.5">
        {names.map((name) => {
          const on = picked.includes(name)
          return (
            <Pill key={name} on={on} onClick={() => setPicked(on ? picked.filter((other) => other !== name) : [...picked, name])}>
              {options[name] ?? name}
            </Pill>
          )
        })}
      </div>
      <form onSubmit={add} className="flex gap-2.5">
        <input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-label={text.addYourOwn}
          placeholder={text.addYourOwn}
          maxLength={80}
          autoComplete="off"
          enterKeyHint="done"
          className={inputBox}
        />
        <button type="submit" disabled={!typed.trim()} className="min-h-13 rounded-full border border-sub px-6 font-medium disabled:opacity-50">
          {text.add}
        </button>
      </form>
      {/* Includes a word that was typed but not added, so an allergy is never lost */}
      <button type="button" disabled={busy} onClick={() => onAnswer(withTyped)} className={mainButton}>
        {withTyped.length ? text.done : text.nothing[question.id as keyof typeof text.nothing]}
      </button>
    </div>
  )
}

export function Pill({ on, children, ...button }: { on: boolean; lang?: string; disabled?: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...button}
      className={`min-h-12 rounded-full border px-5 py-2 text-left font-medium ${on ? 'border-ink bg-ink text-page' : 'border-sub text-ink'}`}
    >
      {children}
    </button>
  )
}
