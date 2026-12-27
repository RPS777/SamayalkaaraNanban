// Everything about signing in. No other file uses Supabase.
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'

export type SignInProblem = 'cancelled' | 'failed' | 'wrong' | 'offline' | 'tooMany' | 'expired' | 'settings' | 'deleted'
type Auth = { status: 'loading' } | { status: 'out'; problem: SignInProblem | null } | { status: 'in'; email: string }

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Coming back from Google, the address holds either ?code=... or ?error=...
const arrived = new URLSearchParams(location.search)
const googleError = arrived.get('error')
if (googleError) cleanAddress()

const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null

let auth: Auth = supabase ? { status: 'loading' } : { status: 'out', problem: 'settings' }
let signOutReason: SignInProblem | null = null
const listeners = new Set<() => void>()

function change(next: Auth) {
  if (auth.status === 'in' && next.status === 'in' && auth.email === next.email) return
  auth = next
  listeners.forEach((listener) => listener())
}

function cleanAddress() {
  history.replaceState(history.state, '', location.pathname)
}

supabase?.auth.onAuthStateChange((event, session) => {
  if (session) return change({ status: 'in', email: session.user.email ?? '' })
  if (event !== 'INITIAL_SESSION') return change({ status: 'out', problem: signOutReason })
  if (googleError) return change({ status: 'out', problem: googleError === 'access_denied' ? 'cancelled' : 'failed' })
  if (arrived.has('code')) {
    cleanAddress()
    return change({ status: 'out', problem: 'failed' })
  }
  change({ status: 'out', problem: null })
})

/** Who is signed in. Screens update by themselves when it changes. */
export function useAuth() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => auth,
  )
}

/** Goes to Google, then comes back to the page the person was on. */
export async function signInWithGoogle(): Promise<SignInProblem | null> {
  if (!supabase) return 'settings'
  if (!navigator.onLine) return 'offline'
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + location.pathname },
  })
  return error ? 'failed' : null
}

export async function signInWithEmail(email: string, password: string): Promise<SignInProblem | null> {
  if (!supabase) return 'settings'
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (!error) return null
  if (isAuthRetryableFetchError(error)) return 'offline'
  if (error.status === 429) return 'tooMany'
  return error.code === 'invalid_credentials' ? 'wrong' : 'failed'
}

/** Signs out on this device only. */
export async function signOut(problem: SignInProblem | null = null) {
  signOutReason = problem // shown on the welcome page
  await supabase?.auth.signOut({ scope: 'local' })
  signOutReason = null
}

/** The login to send to FastAPI. Supabase renews it when it is about to expire. */
export async function getToken({ renew = false } = {}): Promise<string | null> {
  if (!supabase) return null
  const { data } = renew ? await supabase.auth.refreshSession() : await supabase.auth.getSession()
  return data.session?.access_token ?? null
}
