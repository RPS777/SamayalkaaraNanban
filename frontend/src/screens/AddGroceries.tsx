import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { readSpokenGroceries, saveItems } from '../api/client'
import { Screen } from '../components/Screen'
import { amountInWords, rupees } from '../groceries/amounts'
import { lastDayInWords } from '../groceries/dates'
import { GroceryForm, type CheckField, type Details, type Start } from '../groceries/GroceryForm'
import { findKnown, useKnown } from '../groceries/useKnown'
import { words as en } from '../text'
import { MicButton } from '../voice/MicButton'

const text = en.groceries
export type Draft = Start & { id: string; added_by: 'typed' | 'voice'; check: CheckField[] }
type Complete = Draft & Pick<Details, 'quantity' | 'unit'>

type Props = { list: Draft[]; onList: Dispatch<SetStateAction<Draft[]>> }

/** Orange when a detail is missing or unclear. */
const alertIf = (draft: Draft, ...fields: CheckField[]) =>
  fields.some((field) => draft.check.includes(field)) || (fields.includes('price') && draft.price == null) ? 'text-alert' : ''

/** Build a list, check it, then save it all at once. The list is kept in App, so changing screens doesn't lose it. */
export function AddGroceries({ list, onList }: Props) {
  const navigate = useNavigate()
  const [listen] = useState(Boolean((useLocation().state as { listen?: boolean } | null)?.listen))
  const known = useKnown()
  const [editing, setEditing] = useState<string | null>(null)
  const [halfTyped, setHalfTyped] = useState('')
  const [saving, setSaving] = useState<'no' | 'busy' | 'failed' | 'notAdded' | 'incomplete'>('no')
  const [heard, setHeard] = useState('')
  const [timesSpoken, setTimesSpoken] = useState(0)
  const isBasic = (draft: Draft) => Boolean(findKnown(known, draft.name)?.is_basic)
  /** A kitchen basic is never measured, so it doesn't need an amount. */
  const complete = (draft: Draft): Complete | null => {
    const { quantity, unit } = draft
    if (!draft.name) return null
    if (quantity !== null && unit !== null) return { ...draft, quantity, unit }
    return isBasic(draft) ? { ...draft, quantity: 1, unit: 'piece', unit_label: null } : null
  }
  // Listen once, not again after a refresh
  useEffect(() => {
    if (listen) navigate('.', { replace: true, state: null })
  }, [listen, navigate])

  const listTop = useRef<HTMLElement>(null)

  // On a phone the list is below the form. Until it is on screen, a bar above the menu leads to it.
  const [listSeen, setListSeen] = useState(true)
  useEffect(() => {
    if (!listTop.current) return
    const watcher = new IntersectionObserver(([list]) => setListSeen(list.isIntersecting), { rootMargin: '0px 0px -140px 0px' })
    watcher.observe(listTop.current)
    return () => watcher.disconnect()
  }, [])

  // After the new items are drawn. On a phone the list is below the form, so people wouldn't see them.
  useEffect(() => {
    if (timesSpoken) listTop.current?.scrollIntoView({ block: 'start' })
  }, [timesSpoken])

  function add(details: Details) {
    // The ID is made once, so saving again after a lost connection never stores an item twice
    onList((now) => [...now, { ...details, id: crypto.randomUUID(), added_by: 'typed', check: [] }])
    setHalfTyped('')
    setSaving('no')
  }

  async function addSpoken(clip: Blob) {
    const { heard, items } = await readSpokenGroceries(clip)
    const spoken = items.map(({ name, category, quantity, unit, unit_label, price, expires_on, expiry_is_approx, check_fields }) => ({
      ...{ category, quantity, unit, price, expires_on, expiry_is_approx, check: check_fields },
      name: name ?? '',
      unit_label: unit_label ?? null,
      id: crypto.randomUUID(),
      added_by: 'voice' as const,
    }))
    onList((now) => [...now, ...spoken])
    setHeard(heard ?? '')
    setSaving('no')
    setTimesSpoken((times) => times + 1)
  }

  async function save() {
    if (halfTyped.trim()) return setSaving('notAdded')
    const ready = list.map(complete).filter((draft) => draft !== null)
    if (ready.length < list.length) return setSaving('incomplete')
    setSaving('busy')
    try {
      await saveItems(
        ready.map(({ id, name, category, quantity, unit, unit_label, price, expires_on, expiry_is_approx, added_by }) => ({
          id, name, category, quantity, unit, unit_label, price, expires_on, expiry_is_approx, added_by,
        })),
      )
      // Only what was saved leaves the list, in case something spoken arrived meanwhile
      onList((now) => now.filter(({ id }) => !list.some((saved) => saved.id === id)))
      navigate('/kitchen', { state: { saved: list.length } })
    } catch {
      setSaving('failed')
    }
  }

  return (
    <Screen heading="add">
      <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-8">
        <div className="grid min-w-0 gap-5">
          <MicButton onClip={addSpoken} startNow={listen} />
          {/* A new key after each item gives an empty form */}
          <GroceryForm key={list.length} cards known={known} submitLabel={text.add} onSubmit={add} onName={setHalfTyped} />
        </div>

        {/* On a laptop it stays in view beside the form, and a long list scrolls inside it */}
        <section ref={listTop} aria-labelledby="your-list" className="card flex min-w-0 scroll-mt-4 flex-col p-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)]">
          <h2 id="your-list" className="mb-3 text-2xl font-medium text-ink">
            {text.yourList(list.length)}
          </h2>
          {heard && (
            <p role="status" className="mb-3 text-[17px] wrap-anywhere">
              {text.heard} “{heard}”
            </p>
          )}
          {list.length === 0 ? (
            <p>{text.emptyList}</p>
          ) : (
            <>
              <ul className="-mx-5 border-y border-line text-ink lg:min-h-0 lg:overflow-y-auto">
                {list.map((draft) => (
                  <li key={draft.id} className="border-b border-line px-5 py-3 last:border-0">
                    {editing === draft.id ? (
                      <div className="py-2">
                        <GroceryForm
                          known={known}
                          start={draft}
                          check={draft.check}
                          submitLabel={text.done}
                          onSubmit={(details) => {
                            onList((now) => now.map((other) => (other.id === draft.id ? { ...other, ...details, check: [] } : other)))
                            setSaving('no')
                            setEditing(null)
                          }}
                          onCancel={() => setEditing(null)}
                        />
                      </div>
                    ) : (
                      <>
                        <p className={`font-medium wrap-anywhere ${alertIf(draft, 'name')}`}>{draft.name || text.noName}</p>
                        <p className="text-[17px] text-sub">
                          <span className={isBasic(draft) ? '' : alertIf(draft, 'quantity', 'unit')}>
                            {isBasic(draft) ? en.basics.noAmount : draft.quantity === null || !draft.unit ? text.noAmount : amountInWords(draft.quantity, draft.unit, draft.unit_label)}
                          </span>{' '}
                          ·{' '}
                          <span className={alertIf(draft, 'price')}>{draft.price == null ? text.noPrice : rupees(draft.price)}</span> ·{' '}
                          <span className={draft.expires_on ? alertIf(draft, 'expires_on') : 'text-alert'}>{lastDayInWords(draft.expires_on, draft.expiry_is_approx)}</span>
                        </p>
                        {isBasic(draft) && <p className="mt-1 text-[17px]">{en.basics.savedAs}</p>}
                        <div className="flex gap-6">
                          <button type="button" onClick={() => setEditing(draft.id)} aria-label={`${text.change} ${draft.name}`} className="min-h-12 underline underline-offset-4">
                            {text.change}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onList((now) => now.filter((other) => other.id !== draft.id))
                              setSaving('no')
                            }}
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
              {(saving === 'failed' || saving === 'notAdded' || saving === 'incomplete') && (
                <p role="alert" className="mt-4 text-alert">
                  {saving === 'failed' ? text.notSaved : saving === 'incomplete' ? text.incomplete : text.notAdded(halfTyped.trim())}
                </p>
              )}
              <button
                type="button"
                onClick={save}
                disabled={saving === 'busy' || editing !== null}
                className="mt-4 h-15 w-full shrink-0 rounded-full bg-accent text-xl font-medium text-on-accent disabled:opacity-60"
              >
                {saving === 'busy' ? text.saving : text.saveAll(list.length)}
              </button>
            </>
          )}
        </section>
      </div>
      {list.length > 0 && !listSeen && (
        <button
          type="button"
          onClick={() => listTop.current?.scrollIntoView({ block: 'start' })}
          className="fixed inset-x-4 bottom-[calc(83px+env(safe-area-inset-bottom))] z-10 flex min-h-14 items-center justify-center gap-3 rounded-full bg-ink px-6 text-lg font-medium text-page shadow-lg lg:hidden"
        >
          {text.yourList(list.length)}
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </button>
      )}
    </Screen>
  )
}
