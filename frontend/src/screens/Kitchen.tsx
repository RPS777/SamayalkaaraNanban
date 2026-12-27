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
      <div className="grid items-start gap-7 lg:grid-cols-3">
        {kitchen &&
          groupOrder
            .filter((group) => kitchen[group].length > 0)
            .map((group) => (
              <section key={group} aria-labelledby={group}>
                <h2 id={group} className={`mb-1 text-2xl font-medium ${group === 'expired' ? 'text-alert' : 'text-ink'}`}>
                  {text.groups[group].title} ({kitchen[group].length})
                </h2>
                <p className="mb-3 text-[17px]">{text.groups[group].about}</p>
                <ul className="overflow-hidden rounded-xl border border-line bg-panel text-ink">
                  {kitchen[group].map((item) => (
                    <KitchenItem
                      key={item.id}
                      item={item}
                      known={known}
                      isOpen={openItem === item.id}
                      onToggle={() => setOpenItem(openItem === item.id ? null : item.id)}
                      onDone={done}
                    />
                  ))}
                </ul>
              </section>
            ))}
      </div>
      {kitchen && <Basics basics={kitchen.basics ?? []} known={known} onDone={load} />}
    </Screen>
  )
}
