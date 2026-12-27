import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { signInWithEmail, signInWithGoogle, type SignInProblem } from '../auth/auth'
import { Dabba } from '../components/Dabba'
import { Logo } from '../components/Logo'
import { ThemeSwitch } from '../components/ThemeSwitch'
import { words as en } from '../text'

const text = en.welcome

/** What everyone sees before signing in. */
export function Welcome({ problem: firstProblem }: { problem: SignInProblem | null }) {
  const [problem, setProblem] = useState(firstProblem)
  const [isNew, setIsNew] = useState(false)
  const [withEmail, setWithEmail] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = `${text.heading.join(' ')} | Nanban`
  }, [])

  function switchTo(signUp: boolean) {
    setIsNew(signUp)
    setWithEmail(false)
    setProblem(null)
  }

  // Google makes the account on the first visit, so signing up and signing in are the same step
  async function google() {
    setProblem(await signInWithGoogle())
  }

  async function email(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setProblem(null)
    setBusy(true)
    const result = await signInWithEmail(String(form.get('email')).trim(), String(form.get('password')))
    setBusy(false)
    setProblem(result)
  }

  return (
    <div lang="en-IN" className="mx-auto max-w-[1240px] px-4 pb-12 lg:px-8">
      <header className="flex items-center justify-between py-2.5 lg:py-3.5">
        <Logo />
        <ThemeSwitch />
      </header>
      <main className="mt-4 grid items-center gap-8 lg:mt-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <h1 className="text-[42px] leading-[1.04] font-light tracking-tight text-balance lg:text-7xl">
            {text.heading[0]} <span className="font-bold">{text.heading[1]}</span>
          </h1>
          <p className="mt-5 max-w-xl text-xl text-sub">{text.pitch}</p>

          <div className="mt-8 max-w-md">
            <h2 className="text-2xl font-medium">{isNew ? text.signUpTitle : text.signInTitle}</h2>
            <p className="mt-1 mb-4 flex flex-wrap items-center gap-x-2 text-sub">
              {isNew ? text.haveAccount : text.newHere}
              <button type="button" onClick={() => switchTo(!isNew)} className="min-h-12 font-medium text-alert underline underline-offset-4">
                {isNew ? text.signIn : text.signUp}
              </button>
            </p>
            {problem && (
              <p role="alert" className="mb-4 rounded-xl border border-alert bg-panel px-5 py-4">
                {text.problems[problem]}
              </p>
            )}
            <button
              type="button"
              onClick={google}
              className="flex h-15 w-full items-center justify-center gap-3 rounded-full border border-sub bg-white text-xl font-medium text-[#1f1f1f]"
            >
              <GoogleLogo />
              {isNew ? text.signUpGoogle : text.signInGoogle}
            </button>

            {isNew ? (
              <p className="mt-4 text-center text-sub">{text.signUpNote}</p>
            ) : withEmail ? (
              <form onSubmit={email} className="mt-7 grid gap-4">
                <Field label={text.email} name="email" type="email" autoComplete="username" autoFocus />
                <Field label={text.password} name="password" type="password" autoComplete="current-password" />
                <button
                  type="submit"
                  disabled={busy}
                  className="h-14 rounded-full bg-accent text-xl font-medium text-on-accent disabled:opacity-60"
                >
                  {busy ? text.signingIn : text.signIn}
                </button>
              </form>
            ) : (
              <button type="button" onClick={() => setWithEmail(true)} className="mt-3 min-h-12 w-full text-sub underline underline-offset-4">
                {text.useEmail}
              </button>
            )}
            <Link to="/privacy" className="mt-3 flex min-h-12 items-center justify-center text-sub underline underline-offset-4">
              {en.privacy.link}
            </Link>
          </div>
        </div>
        <Dabba className="mx-auto w-full max-w-[300px] lg:max-w-[480px]" />
      </main>
    </div>
  )
}

function Field({ label, ...input }: { label: string; name: string; type: string; autoComplete: string; autoFocus?: boolean }) {
  return (
    <label className="grid gap-1.5 text-sub">
      {label}
      <input required {...input} className="h-13 w-full rounded-lg border border-sub bg-panel px-4 text-ink" />
    </label>
  )
}

function GoogleLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-6">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}
