import { useState } from 'react'
import { clearSampleKitchen } from '../api/client'
import { BusyWords } from '../components/BusyWords'
import { words as en } from '../text'

const text = en.sample
const pill = 'min-h-12 rounded-full border border-sub px-5 font-medium disabled:opacity-60'

/** On every screen while there are samples, so nobody takes them for real. */
export function SampleLabel({ onCleared }: { onCleared: () => void }) {
  const [state, setState] = useState<'closed' | 'sure' | 'busy' | 'failed'>('closed')

  async function clear() {
    setState('busy')
    try {
      await clearSampleKitchen()
      onCleared()
    } catch {
      setState('failed')
    }
  }

  return (
    <section aria-label={text.label} className="mb-6 grid gap-3 rounded-[1.25rem] border border-alert bg-panel px-5 py-3 text-lg">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <p>
          <span className="font-medium text-alert">{text.label}.</span> {text.about}
        </p>
        {state === 'closed' && (
          <button type="button" onClick={() => setState('sure')} className={pill}>
            {text.own}
          </button>
        )}
      </div>
      {state !== 'closed' && (
        <>
          <p>{text.sure}</p>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" disabled={state === 'busy'} onClick={clear} className="min-h-12 rounded-full bg-accent px-6 font-medium text-on-accent disabled:opacity-60">
              <BusyWords busy={state === 'busy'} words={text.yes} working={text.clearing} />
            </button>
            <button type="button" disabled={state === 'busy'} onClick={() => setState('closed')} className={pill}>
              {text.keep}
            </button>
          </div>
          {state === 'failed' && (
            <p role="alert" className="text-alert">
              {text.clearFailed}
            </p>
          )}
        </>
      )}
    </section>
  )
}
