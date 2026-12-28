import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { signOut, useAuth } from '../auth/auth'
import { words as en } from '../text'
import { DeleteAccount } from './DeleteAccount'

const text = en.account
const row = 'flex min-h-14 w-full items-center justify-between gap-4 text-left font-medium text-ink'

/** The gear on the Profile page. It opens a panel: from the bottom of a phone, or under the gear on a laptop. */
export function AccountPanel() {
  const auth = useAuth()
  const gear = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  function show() {
    if (!gear.current || !panel.current) return
    const place = gear.current.getBoundingClientRect()
    panel.current.style.setProperty('--top', `${place.bottom + 10}px`)
    panel.current.style.setProperty('--right', `${document.documentElement.clientWidth - place.right}px`)
    flushSync(() => setOpen(true)) // filled first, so that the close button gets the focus
    panel.current.showModal() // also keeps the keyboard inside, and closes with Esc
  }
  const close = () => panel.current?.close()

  return (
    <>
      <button ref={gear} type="button" onClick={show} aria-label={text.title} aria-haspopup="dialog" className="grid size-12 shrink-0 place-items-center rounded-full border border-sub text-ink">
        <Icon path="M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
      </button>

      <dialog
        ref={panel}
        aria-labelledby="account"
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === event.currentTarget && close()} // a tap outside
        className="card fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain text-lg text-ink backdrop:bg-black/45 max-lg:rounded-b-none lg:top-(--top) lg:right-(--right) lg:bottom-auto lg:left-auto lg:max-h-[calc(100dvh-var(--top)-1rem)] lg:w-[400px] motion-safe:transition-[translate,opacity] motion-safe:duration-250 motion-safe:ease-out motion-safe:starting:opacity-0 motion-safe:max-lg:starting:translate-y-24 motion-safe:lg:starting:-translate-y-2"
      >
        {open && (
          <div className="px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <h2 id="account" className="text-2xl font-medium">
                {text.title}
              </h2>
              <button type="button" onClick={close} aria-label={text.close} className="-mr-2 grid size-12 place-items-center rounded-full">
                <Icon path="M6 6l12 12M18 6L6 18" />
              </button>
            </div>
            <p className="mt-1 text-[17px] text-sub">{text.signedInAs}</p>
            <p className="font-medium wrap-anywhere">{auth.status === 'in' && auth.email}</p>
            <div className="mt-4 divide-y divide-line border-y border-line">
              <button type="button" onClick={() => signOut()} className={row}>
                {text.signOut}
                <Icon path="M10 4H5v16h5M9 12h11M16 8l4 4-4 4" />
              </button>
              <Link to="/privacy" className={row}>
                {en.privacy.link}
                <Icon path="M9 5l7 7-7 7" />
              </Link>
            </div>
            <div className="mt-4 grid">
              <DeleteAccount />
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}

function Icon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 fill-none stroke-current stroke-[1.8]" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}
