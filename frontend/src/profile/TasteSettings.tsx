import type { ReactNode } from 'react'
import type { Schemas } from '../api/client'
import { words as en } from '../text'
import { Pill } from './AnswerBox'

const text = en.taste.settings
type Settings = Pick<Schemas['Profile'], 'counted_tastes' | 'taste_limit' | 'taste_mode'>
type Props = { profile: Settings; saved: boolean; problem: ReactNode; onChange: (changes: Partial<Settings>) => void }

const choices = { sweet: ['sweet'], spicy: ['spicy'], both: ['sweet', 'spicy'] } satisfies Record<string, Settings['counted_tastes']>
const round = 'grid size-[64px] shrink-0 place-items-center rounded-full bg-ink text-4xl leading-none font-medium text-page active:scale-95 disabled:opacity-30'

/** What to count, how many, and what to do then. Each tap shows at once and saves by itself. */
export function TasteSettings({ profile, saved, problem, onChange }: Props) {
  const { counted_tastes: counted, taste_limit: limit, taste_mode: mode } = profile
  const chosen = counted.length === 2 ? 'both' : counted[0]
  return (
    <section aria-labelledby="taste" className="card grid gap-5 p-5 text-ink">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="taste" className="text-2xl font-medium">
          {text.title}
        </h2>
        <p role="status" className="text-[17px] font-medium">
          {saved && `✓ ${text.saved}`}
        </p>
      </div>
      {problem}
      <div role="group" aria-label={text.count} className="grid gap-2.5">
        <p className="text-[17px] text-sub">{text.count}</p>
        <div className="flex flex-wrap gap-2.5">
          {(['sweet', 'spicy', 'both'] as const).map((key) => (
            <Pill key={key} on={key === chosen} onClick={() => key !== chosen && onChange({ counted_tastes: choices[key] })}>
              {text.counted[key]}
            </Pill>
          ))}
        </div>
      </div>
      <div role="group" aria-label={text.limit} className="grid gap-3 rounded-2xl bg-page p-4">
        <p className="text-[17px] text-sub">{text.limit}</p>
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label={text.fewer} disabled={limit <= 1} onClick={() => onChange({ taste_limit: limit - 1 })} className={round}>
            −
          </button>
          <span role="status" className="text-center text-6xl max-sm:text-5xl whitespace-nowrap leading-none font-bold tabular-nums">
            <span key={limit} className="inline-block motion-safe:animate-[pop_200ms_ease-out]">
              {limit}
            </span>
          </span>
          <button type="button" aria-label={text.more} disabled={limit >= 10} onClick={() => onChange({ taste_limit: limit + 1 })} className={round}>
            +
          </button>
        </div>
        <p className="text-[17px] text-sub">{text.about(limit)}</p>
      </div>
      <div role="group" aria-label={text.mode} className="grid gap-2.5">
        <p className="text-[17px] text-sub">{text.mode}</p>
        <div className="flex flex-wrap gap-2.5">
          {(['nudge', 'block'] as const).map((key) => (
            <Pill key={key} on={key === mode} onClick={() => key !== mode && onChange({ taste_mode: key })}>
              {text.modes[key]}
            </Pill>
          ))}
        </div>
        <p className="text-[17px] text-sub">{text.modeNote[mode]}</p>
      </div>
    </section>
  )
}
