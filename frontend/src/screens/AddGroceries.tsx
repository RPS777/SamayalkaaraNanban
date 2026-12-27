import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveItems } from '../api/client'
import { Screen } from '../components/Screen'
import { amountInWords, rupees } from '../groceries/amounts'
import { lastDayInWords } from '../groceries/dates'
import { GroceryForm, type Details } from '../groceries/GroceryForm'
import { useKnown } from '../groceries/useKnown'
import { words as en } from '../text'

const text = en.groceries
export type Draft = Details & { id: string }

type Props = { list: Draft[]; onList: (list: Draft[]) => void }

/** Build a list, check it, then save it all at once. The list is kept in App, so changing screens doesn't lose it. */
export function AddGroceries({ list, onList }: Props) {
  const navigate = useNavigate()
  const known = useKnown()
  const [editing, setEditing] = useState<string | null>(null)
  const [halfTyped, setHalfTyped] = useState('')
  const [saving, setSaving] = useState<'no' | 'busy' | 'failed' | 'notAdded'>('no')

  function add(details: Details) {
    // The ID is made once, so saving again after a lost connection never stores an item twice
    onList([...list, { ...details, id: crypto.randomUUID() }])
    setHalfTyped('')
    setSaving('no')
  }

  async function save() {
    if (halfTyped.trim()) return setSaving('notAdded')
    setSaving('busy')
    try {
      await saveItems(list.map((draft) => ({ ...draft, added_by: 'typed' as const })))
      onList([])
      navigate('/kitchen', { state: { saved: list.length } })
    } catch {
      setSaving('failed')
    }
  }

  return (
    <Screen heading="add">
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        {/* A new key after each item gives an empty form */}
        <GroceryForm key={list.length} known={known} submitLabel={text.add} onSubmit={add} onName={setHalfTyped} />

        <section aria-labelledby="your-list">
          <h2 id="your-list" className="mb-3 text-2xl font-medium text-ink">
            {text.yourList(list.length)}
          </h2>
          {list.length === 0 ? (
            <p>{text.emptyList}</p>
          ) : (
            <>
              <ul className="overflow-hidden rounded-xl border border-line bg-panel text-ink">
                {list.map((draft) => (
                  <li key={draft.id} className="border-b border-line px-5 py-3 last:border-0">
                    {editing === draft.id ? (
                      <div className="py-2">
                        <GroceryForm
                          known={known}
                          start={draft}
                          submitLabel={text.done}
                          onSubmit={(details) => {
                            onList(list.map((other) => (other.id === draft.id ? { ...details, id: draft.id } : other)))
                            setEditing(null)
                          }}
                          onCancel={() => setEditing(null)}
                        />
                      </div>
                    ) : (
                      <>
                        <p className="font-medium break-words">{draft.name}</p>
                        <p className="text-[17px] text-sub">
                          {amountInWords(draft.quantity, draft.unit, draft.unit_label)} ·{' '}
                          <span className={draft.price == null ? 'text-alert' : ''}>{draft.price == null ? text.noPrice : rupees(draft.price)}</span> ·{' '}
                          <span className={draft.expires_on ? '' : 'text-alert'}>{lastDayInWords(draft.expires_on, draft.expiry_is_approx)}</span>
                        </p>
                        <div className="flex gap-6">
                          <button type="button" onClick={() => setEditing(draft.id)} aria-label={`${text.change} ${draft.name}`} className="min-h-12 underline underline-offset-4">
                            {text.change}
                          </button>
                          <button
                            type="button"
                            onClick={() => onList(list.filter((other) => other.id !== draft.id))}
                            aria-label={`${text.remove} ${draft.name}`}
                            className="min-h-12 underline underline-offset-4"
                          >
                            {text.remove}
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {(saving === 'failed' || saving === 'notAdded') && (
                <p role="alert" className="mt-4 text-alert">
                  {saving === 'failed' ? text.notSaved : text.notAdded(halfTyped.trim())}
                </p>
              )}
              <button
                type="button"
                onClick={save}
                disabled={saving === 'busy' || editing !== null}
                className="mt-4 h-15 w-full rounded-full bg-accent text-xl font-medium text-on-accent disabled:opacity-60"
              >
                {saving === 'busy' ? text.saving : text.saveAll(list.length)}
              </button>
            </>
          )}
        </section>
      </div>
    </Screen>
  )
}
