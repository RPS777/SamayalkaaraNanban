import type { ReactNode } from 'react'
import { words as en, type Words } from '../text'
import { inWords, type AnswerValue, type Question } from './questions'

type Row = { question: Question; value: AnswerValue }
type Props = { rows: Row[]; onChange: (question: Question) => void; editing?: Question['id'] | null; editor?: ReactNode; text?: Words['profile'] }

/** Every answer in one list, each with a Change button. The row being changed shows the editor instead. */
export function AnswerList({ rows, onChange, editing, editor, text = en.profile }: Props) {
  return (
    <dl className="overflow-hidden rounded-xl border border-line bg-panel text-ink">
      {rows.map(({ question, value }) => {
        const label = text.labels[question.id]
        return (
          <div key={question.id} className="border-b border-line px-5 py-3 last:border-0">
            <dt className="text-[17px] text-sub">{label}</dt>
            {editing === question.id ? (
              <dd className="mt-2 pb-2">{editor}</dd>
            ) : (
              <dd className="flex items-center justify-between gap-4">
                <span className="min-w-0 font-medium break-words">{inWords(question, value, text)}</span>
                <button
                  type="button"
                  onClick={() => onChange(question)}
                  aria-label={text.changeThis(label)}
                  className="min-h-12 shrink-0 underline underline-offset-4"
                >
                  {text.change}
                </button>
              </dd>
            )}
          </div>
        )
      })}
    </dl>
  )
}
