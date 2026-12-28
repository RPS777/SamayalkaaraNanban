import { useState, type FormEvent } from 'react'
import { deleteAccount } from '../api/client'
import { signOut } from '../auth/auth'
import { BusyWords } from '../components/BusyWords'
import { words as en } from '../text'

const text = en.account.delete

const bringIntoView = (form: HTMLFormElement | null) => form?.scrollIntoView({ block: 'start' })

/** Says what goes, asks for a typed word, then deletes everything and signs out. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [state, setState] = useState<'ready' | 'wrong' | 'busy' | 'failed'>('ready')

  async function remove(event: FormEvent) {
    event.preventDefault()
    // DELETE always works, because not every phone has a Tamil keyboard
    if (![text.word, 'DELETE'].includes(typed.trim().toUpperCase().normalize('NFC'))) return setState('wrong')
    setState('busy')
    try {
      await deleteAccount()
    } catch {
      return setState('failed')
    }
    await signOut('deleted')
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-12 justify-self-start text-alert underline underline-offset-4">
        {text.open}
      </button>
    )
  }
  return (
    <form ref={bringIntoView} onSubmit={remove} aria-labelledby="delete" className="grid gap-4 rounded-[1.25rem] border border-alert bg-panel px-5 py-5 text-ink">
      <h2 id="delete" className="text-2xl font-medium">
        {text.title}
      </h2>
      <div>
        <p>{text.goes}</p>
        <ul className="mt-2 list-disc pl-6">
          {text.list.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <p className="text-[17px] text-sub">{text.sarvam}</p>
      <label className="grid gap-1.5">
        {text.type(text.word)}
        <input
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value)
            setState('ready')
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-13 w-full min-w-0 rounded-lg border border-sub bg-page px-4"
        />
      </label>
      {(state === 'wrong' || state === 'failed') && (
        <p role="alert" className="text-alert">
          {state === 'wrong' ? text.wrong(text.word) : text.failed}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={state === 'busy'} className="min-h-13 rounded-full border border-alert px-6 font-medium text-alert disabled:opacity-60">
          <BusyWords busy={state === 'busy'} words={text.yes} working={text.busy} />
        </button>
        <button
          type="button"
          disabled={state === 'busy'}
          onClick={() => {
            setOpen(false)
            setTyped('')
            setState('ready')
          }}
          className="min-h-13 rounded-full bg-accent px-6 font-medium text-on-accent disabled:opacity-60"
        >
          {text.keep}
        </button>
      </div>
    </form>
  )
}
