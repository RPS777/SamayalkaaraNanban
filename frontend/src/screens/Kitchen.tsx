import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getKitchen, type Schemas } from '../api/client'
import { Screen } from '../components/Screen'
import { Basics } from '../groceries/Basics'
import { KitchenItem } from '../groceries/KitchenItem'
import { useKnown } from '../groceries/useKnown'
import { words as en } from '../text'

const text = en.groceries
const groupOrder = ['expired', 'use_soon', 'fresh'] as const
type Group = (typeof groupOrder)[number]

export function Kitchen() {
  const saved = (useLocation().state as { saved?: number } | null)?.saved
  const navigate = useNavigate()
  const known = useKnown()
  const [kitchen, setKitchen] = useState<Schemas['Kitchen'] | null>(null)
  const [failed, setFailed] = useState(false)
  const [openItem, setOpenItem] = useState<string | null>(null)
  const [message, setMessage] = useState(saved ? text.savedToKitchen(saved) : '')

  // Say "saved" once, not again after a refresh
  useEffect(() => {
    if (saved) navigate('.', { replace: true, state: null })
  }, [saved, navigate])

  const load = useCallback(() => {
    getKitchen().then(
      (found) => {
        setKitchen(found)
        setFailed(false)
      },
      () => setFailed(true),
    )
  }, [])

  useEffect(() => {
    load()
    // The groups change at midnight, so look again when someone comes back to the app
    const onReturn = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onReturn)
    return () => document.removeEventListener('visibilitychange', onReturn)
  }, [load])

  function done(result: string) {
    setMessage(result)
    setOpenItem(null)
    load()
  }

  const itemsOf = (group: Group) =>
    kitchen?.[group].map((item) => (
      <KitchenItem
        key={item.id}
        item={item}
        known={known}
        isOpen={openItem === item.id}
        onToggle={() => setOpenItem(openItem === item.id ? null : item.id)}
        onDone={done}
      />
    ))

  const isEmpty = kitchen && groupOrder.every((group) => kitchen[group].length === 0)

  return (
    <Screen heading="kitchen">
      <p role="status" className={message ? 'mb-5 text-ink' : ''}>
        {message}
      </p>
      {failed && (
        <div role="alert" className="mb-5">
          <p>{en.server.closed}</p>
          <button type="button" onClick={load} className="mt-3 h-12 rounded-full bg-accent px-6 font-medium text-on-accent">
            {en.server.retry}
          </button>
        </div>
      )}
      {!kitchen && !failed && <p>{en.server.checking}</p>}
      {isEmpty && (
        <>
          <p>{text.emptyKitchen}</p>
          <Link to="/add" className="mt-5 inline-flex h-15 items-center rounded-full bg-accent px-8 text-xl font-medium text-on-accent">
            {en.addGroceries}
          </Link>
        </>
      )}
      {kitchen && kitchen.expired.length > 0 && (
        <section aria-labelledby="expired" className="mb-7 overflow-hidden rounded-[1.25rem] border-2 border-danger bg-danger/8 text-ink">
          <div className="flex items-center gap-3.5 px-5 py-4">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-9 shrink-0 text-danger" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4 2.8 20h18.4ZM12 10v4.5M12 17.3v.1" />
            </svg>
            <div className="min-w-0 wrap-anywhere">
              <h2 id="expired" className="text-2xl leading-tight font-bold text-danger">
                {text.groups.expired.title} ({kitchen.expired.length})
              </h2>
              <p className="text-[17px]">{text.groups.expired.about}</p>
            </div>
          </div>
          <ul className="border-t border-danger/40">{itemsOf('expired')}</ul>
        </section>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {kitchen &&
          (['use_soon', 'fresh'] as const)
            .filter((group) => kitchen[group].length > 0)
            .map((group) => (
              <section key={group} aria-labelledby={group}>
                {/* Stays at the top while its list scrolls, so it's always clear which group this is */}
                <h2 id={group} className="sticky top-0 z-[5] -mx-4 bg-page px-4 py-2 text-2xl font-medium text-ink lg:static lg:mx-0 lg:px-0">
                  {text.groups[group].title} ({kitchen[group].length})
                </h2>
                <p className="mb-3 text-[17px]">{text.groups[group].about}</p>
                <ul className="card overflow-hidden text-ink">{itemsOf(group)}</ul>
              </section>
            ))}
      </div>
      {kitchen && <Basics basics={kitchen.basics ?? []} known={known} onDone={load} />}
    </Screen>
  )
}
