import type { Schemas } from '../api/client'
import { words as en } from '../text'
import { Pill } from './AnswerBox'

const text = en.taste.settings
type Settings = Pick<Schemas['Profile'], 'counted_tastes' | 'taste_limit' | 'taste_mode'>
type Props = { profile: Settings; busy: boolean; onChange: (changes: Partial<Settings>) => void }

const choices = { sweet: ['sweet'], spicy: ['spicy'], both: ['sweet', 'spicy'] } satisfies Record<string, Settings['counted_tastes']>
const round = 'size-13 rounded-full border border-sub text-2xl font-medium disabled:opacity-40'

/** What to count, how many, and what to do then. Each tap is saved at once. */
export function TasteSettings({ profile, busy, onChange }: Props) {
  const { counted_tastes: counted, taste_limit: limit, taste_mode: mode } = profile
  const chosen = counted.length === 2 ? 'both' : counted[0]
  return (
    <section aria-labelledby="taste" className="grid gap-5 rounded-xl border border-line bg-panel px-5 py-4 text-ink">
      <h2 id="taste" className="text-xl font-medium">
        {text.title}
      </h2>
      <div role="group" aria-label={text.count} className="grid gap-2.5">
        <p className="text-[17px] text-sub">{text.count}</p>
        <div className="flex flex-wrap gap-2.5">
          {(['sweet', 'spicy', 'both'] as const).map((key) => (
            <Pill key={key} on={key === chosen} disabled={busy} onClick={() => key !== chosen && onChange({ counted_tastes: choices[key] })}>
              {text.counted[key]}
            </Pill>
          ))}
        </div>
      </div>
      <div role="group" aria-label={text.limit} className="grid gap-2.5">
        <p className="text-[17px] text-sub">{text.limit}</p>
        <div className="flex items-center gap-5">
          <button type="button" aria-label={text.fewer} disabled={busy || limit <= 1} onClick={() => onChange({ taste_limit: limit - 1 })} className={round}>
            −
          </button>
          <span role="status" className="min-w-8 text-center text-3xl font-medium tabular-nums">
            {limit}
          </span>
          <button type="button" aria-label={text.more} disabled={busy || limit >= 10} onClick={() => onChange({ taste_limit: limit + 1 })} className={round}>
            +
          </button>
        </div>
        <p className="text-[17px] text-sub">{text.about(limit)}</p>
      </div>
      <div role="group" aria-label={text.mode} className="grid gap-2.5">
        <p className="text-[17px] text-sub">{text.mode}</p>
        <div className="flex flex-wrap gap-2.5">
          {(['nudge', 'block'] as const).map((key) => (
            <Pill key={key} on={key === mode} disabled={busy} onClick={() => key !== mode && onChange({ taste_mode: key })}>
              {text.modes[key]}
            </Pill>
          ))}
        </div>
        <p className="text-[17px] text-sub">{text.modeNote[mode]}</p>
      </div>
    </section>
  )
}
