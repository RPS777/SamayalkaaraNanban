import type { ReactNode } from 'react'
import { words as en } from '../text'
import { inWords, type AnswerValue, type Question } from './questions'

const text = en.profile
type Tile = { question: Question; value: AnswerValue; /** Two in a row on a phone, for short answers. */ small?: boolean }
type Props = { id: string; title: string; tiles: Tile[]; onChange: (question: Question) => void; editing?: Question['id']; editor: ReactNode }

/** One box of answers that belong together. Tap an answer to change it, right where it is. */
export function AnswerTiles({ id, title, tiles, onChange, editing, editor }: Props) {
  return (
    <section aria-labelledby={id} className="card grid gap-3 p-5 text-ink">
      <h2 id={id} className="text-2xl font-medium">
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map(({ question, value, small }) => {
          const label = text.labels[question.id]
          if (editing === question.id)
            return (
              <div key={question.id} className="col-span-2 grid min-w-0 gap-2 rounded-2xl border border-sub p-4">
                <p className="text-[17px] text-sub">{label}</p>
                {editor}
              </div>
            )
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onChange(question)}
              className={`flex min-w-0 flex-col gap-1 rounded-2xl bg-page px-4 py-3 text-left ${small ? '' : 'col-span-2'}`}
            >
              <span className="flex w-full items-start justify-between gap-2 text-[17px] text-sub">
                <span className="min-w-0 wrap-anywhere">{label}</span>
                <Pencil />
              </span>
              <span className="w-full text-xl font-medium wrap-anywhere">{inWords(question, value)}</span>
              <span className="sr-only">{text.change}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

const Pencil = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 20l1-4.5L16.5 4.5l3 3L8 19ZM14 7l3 3" />
  </svg>
)
