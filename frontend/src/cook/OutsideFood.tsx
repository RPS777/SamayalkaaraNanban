import { useState, type FormEvent } from 'react'
import { addOutsideFood, guessOutsideFood, voiceToText, type Schemas } from '../api/client'
import { readNumber } from '../readNumber'
import { BusyWords } from '../components/BusyWords'
import { words as en } from '../text'
import { TastePicker } from './TastePicker'
import { MicButton } from '../voice/MicButton'

const text = en.outside
const box = 'h-13 w-full min-w-0 rounded-lg border border-sub bg-panel px-4 text-lg text-ink'
const main = 'min-h-13 rounded-full bg-accent px-8 text-lg font-medium text-on-accent disabled:opacity-60'

/** Food eaten outside: say or type it, check the guess, then save. */
export function OutsideFood({ checks, onSaved, onCancel }: { checks: Schemas['TasteChecks'] | null; onSaved: (saved: Schemas['MealSaved']) => void; onCancel: () => void }) {
  const [name, setName] = useState('')
  const [guess, setGuess] = useState<Schemas['OutsideGuess'] | null>(null)
  const [kcal, setKcal] = useState('')
  const [price, setPrice] = useState('')
  const [taste, setTaste] = useState<Schemas['Meal']['taste']>('neither')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<keyof typeof text.problems | null>(null)
  const [requestId] = useState(() => crypto.randomUUID())

  // It is already eaten, so this only tells them. It never stops the count
  const check = checks && taste !== 'neither' ? checks[taste] : null
  const warning = check && check.result !== 'ok' && check.number ? en.taste.card[taste as 'sweet' | 'spicy'](check.number) : ''

  async function next(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return setProblem('name')
    if (!guess) {
      setProblem(null)
      setBusy(true)
      // Without a guess they can still type a number, or save it as unknown
      const found = await guessOutsideFood(name.trim()).catch(() => ({ kcal: null, taste: 'neither' as const }))
      setGuess(found)
      setTaste(found.taste)
      setKcal(found.kcal === null ? '' : String(found.kcal))
      return setBusy(false)
    }
    const typedKcal = kcal.trim() ? readNumber(kcal) : null
    const typedPrice = price.trim() ? readNumber(price) : null
    if (kcal.trim() && (typedKcal === null || typedKcal > 10_000)) return setProblem('kcal')
    if (price.trim() && (typedPrice === null || typedPrice > 999_999)) return setProblem('price')
    setProblem(null)
    setBusy(true)
    try {
      onSaved(
        await addOutsideFood({
          request_id: requestId,
          name: name.trim(),
          kcal: typedKcal,
          kcal_is_estimate: typedKcal !== null && typedKcal === guess.kcal,
          taste,
          price: typedPrice,
        }),
      )
    } catch {
      setProblem('offline')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={next} noValidate className="appear grid gap-4">
      <label className="grid gap-1.5">
        {text.title}
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setGuess(null) // the old guess was for other words
          }}
          placeholder={text.example}
          maxLength={120}
          autoComplete="off"
          enterKeyHint="next"
          className={box}
        />
      </label>
      {!guess && <MicButton onClip={async (clip) => setName((await voiceToText(clip)).text.replace(/[\s.।]+$/, '').slice(0, 120))} asks={text.mic} quiet />}
      {guess && (
        <>
          <p>{guess.kcal === null ? text.noGuess : text.guess}</p>
          <label className="grid gap-1.5 text-[17px] text-sub">
            {text.kcal}
            <input value={kcal} onChange={(event) => setKcal(event.target.value)} inputMode="decimal" autoComplete="off" className={box} />
          </label>
          <label className="grid gap-1.5 text-[17px] text-sub">
            {text.price}
            <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" autoComplete="off" className={box} />
          </label>
          <TastePicker label={en.taste.askOutside} value={taste} onPick={setTaste} />
          <p role="status" className={warning ? 'rounded-xl border border-alert px-5 py-4 font-medium text-alert' : ''}>
            {warning}
          </p>
        </>
      )}
      {problem && (
        <p role="alert" className="text-alert">
          {text.problems[problem]}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="submit" disabled={busy} className={main}>
          <BusyWords busy={busy} words={guess ? text.save : text.next} working={guess ? text.saving : text.guessing} />
        </button>
        <button type="button" disabled={busy} onClick={onCancel} className="min-h-12 underline underline-offset-4">
          {en.groceries.cancel}
        </button>
      </div>
    </form>
  )
}
