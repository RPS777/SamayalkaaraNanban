import { useState } from 'react'
import { problemCode, startSampleKitchen } from '../api/client'
import { words as en } from '../text'

const text = en.sample

/** Only for an empty kitchen. */
export function SampleOffer({ onStarted }: { onStarted: () => void }) {
  const [state, setState] = useState<'ready' | 'busy' | 'startFailed' | 'notEmpty'>('ready')

  async function start() {
    setState('busy')
    try {
      await startSampleKitchen()
      onStarted()
    } catch (error) {
      setState(problemCode(error) === 'kitchen_not_empty' ? 'notEmpty' : 'startFailed')
    }
  }

  return (
    <section aria-labelledby="sample" className="grid max-w-2xl justify-items-start gap-2 rounded-xl border border-line bg-panel px-5 py-4">
      <h2 id="sample" className="text-xl font-medium text-ink">
        {text.offer}
      </h2>
      <p className="text-[17px]">{text.offerAbout}</p>
      <button type="button" disabled={state === 'busy'} onClick={start} className="mt-1 min-h-12 rounded-full border border-sub px-6 font-medium text-ink disabled:opacity-60">
        {state === 'busy' ? text.starting : text.start}
      </button>
      {(state === 'startFailed' || state === 'notEmpty') && (
        <p role="alert" className="text-alert">
          {text[state]}
        </p>
      )}
    </section>
  )
}
