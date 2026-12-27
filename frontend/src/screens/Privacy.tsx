import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { Screen } from '../components/Screen'
import { ThemeSwitch } from '../components/ThemeSwitch'
import { words as en } from '../text'

const text = en.privacy

// TO DO before going online: the public email address for questions about privacy. Everyone can see it. Empty: not shown.
const CONTACT_EMAIL: string = ''

/** Opens without signing in. Every sentence must stay true, so check it when the app sends or keeps something new. */
export function Privacy({ alone }: { alone?: boolean }) {
  const page = (
    <Screen heading="privacy">
      <div className="grid max-w-2xl gap-8 text-ink">
        {text.parts.map((part) => (
          <section key={part.title}>
            <h2 className="mb-2 text-2xl font-medium">{part.title}</h2>
            <ul className="grid list-disc gap-2 pl-6 text-lg">
              {part.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {'more' in part && (
              <a href={part.more.link} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-12 items-center text-lg underline underline-offset-4">
                {part.more.words}
              </a>
            )}
          </section>
        ))}
        {CONTACT_EMAIL && (
          <section>
            <h2 className="mb-2 text-2xl font-medium">{text.contact}</h2>
            <p className="text-lg">
              {text.write}{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">
                {CONTACT_EMAIL}
              </a>
            </p>
          </section>
        )}
        <p className="text-[17px] text-sub">{text.updated}</p>
        <Link to={alone ? '/' : '/profile'} className="inline-flex min-h-12 items-center justify-self-start underline underline-offset-4">
          {text.back}
        </Link>
      </div>
    </Screen>
  )
  if (!alone) return page
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-12 lg:px-8">
      <header className="flex items-center justify-between py-2.5 lg:py-3.5">
        <Link to="/">
          <Logo />
        </Link>
        <ThemeSwitch />
      </header>
      <main className="pt-6">{page}</main>
    </div>
  )
}
