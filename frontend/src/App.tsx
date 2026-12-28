import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { getProfile, getSampleKitchen, type Schemas } from './api/client'
import { useAuth } from './auth/auth'
import { Layout } from './components/Layout'
import { hadSample, keepSample } from './home/keptSample'
import { SampleLabel } from './home/SampleLabel'
import { Intro } from './intro/Intro'
import { afterSignOut, firstOpening, skipNextOpening } from './intro/when'
import { forgetKeptList, keepList, keptList } from './groceries/keepList'
import { AddGroceries, type Draft } from './screens/AddGroceries'
import { Budget } from './screens/Budget'
import { Cook, type Cooking } from './screens/Cook'
import { CookWithMe } from './screens/CookWithMe'
import { Dish } from './screens/Dish'
import { Home } from './screens/Home'
import { Kitchen } from './screens/Kitchen'
import { NotFound } from './screens/NotFound'
import { Privacy } from './screens/Privacy'
import { Profile } from './screens/Profile'
import { ProfileChat } from './screens/ProfileChat'
import { TalkTest } from './screens/TalkTest'
import { Welcome } from './screens/Welcome'
import { rememberLanguage, words as en } from './text'

export default function App() {
  return (
    <BrowserRouter>
      <Opened />
    </BrowserRouter>
  )
}

const nothingCooking: Cooking = { wish: '', found: null, seen: [], using: null }

/** The animated opening, over whatever the app shows. The app loads under it. */
function Opened() {
  const auth = useAuth()
  const [opening, setOpening] = useState(firstOpening)
  const [before, setBefore] = useState(auth.status)
  const done = useCallback(() => setOpening(null), [])

  if (before !== auth.status) {
    setBefore(auth.status)
    if (auth.status === 'out' && auth.problem) setOpening(null) // a problem must be seen at once
    else if (auth.status === 'out' && before === 'in') setOpening(afterSignOut())
  }

  return (
    <>
      <Everyone />
      {opening && <Intro length={opening} onDone={done} />}
    </>
  )
}

function Everyone() {
  const auth = useAuth()
  const { pathname } = useLocation()
  const isPrivacy = pathname === '/privacy'
  const isBack = useNavigationType() === 'POP'

  // A new screen starts at its top. This runs before the screen's own effects, which may scroll to something else.
  useLayoutEffect(() => {
    if (!isBack) window.scrollTo(0, 0)
  }, [pathname, isBack, auth.status])

  if (isPrivacy && auth.status !== 'in') return <Privacy alone /> // no sign-in needed
  if (auth.status === 'loading') return <Opening />
  if (auth.status === 'out') return <Welcome problem={auth.problem} />
  // The key makes a different person start fresh, never with the last person's profile
  return <SignedIn key={auth.email} email={auth.email} />
}

/** New people meet Nanban first, because safe dishes depend on their diet and allergies. */
function SignedIn({ email }: { email: string }) {
  const [profile, setProfile] = useState<Schemas['Profile'] | 'loading' | 'failed' | 'new'>('loading')
  const [groceryList, setGroceryList] = useState<Draft[]>(() => keptList(email))

  // Kept here, so that looking at one dish doesn't lose the others
  const [cooking, setCooking] = useState<Cooking>(nothingCooking)
  const isPrivacy = useLocation().pathname === '/privacy'

  // Every screen says so while there are samples. The number makes screens load again when they come or go.
  const [hasSample, setHasSample] = useState(() => hadSample(email))
  const [sampleChanges, setSampleChanges] = useState(0)
  const changeSample = useCallback((isOn: boolean) => {
    setHasSample(isOn)
    setSampleChanges((changes) => changes + 1)
    setCooking(nothingCooking)
  }, [])

  useEffect(() => keepSample(email, hasSample), [email, hasSample])

  useEffect(forgetKeptList, [])

  // The words are chosen when the page loads, so a new language needs one reload
  useEffect(() => {
    if (typeof profile === 'string' || !rememberLanguage(profile.language)) return
    keepList(email, groceryList)
    skipNextOpening()
    location.reload()
  }, [profile, email, groceryList])

  useEffect(() => {
    if (profile !== 'loading') return
    let left = false
    getProfile().then(
      (found) => left || setProfile(found ?? 'new'),
      () => left || setProfile('failed'),
    )
    return () => {
      left = true
    }
  }, [profile])

  // Asked again when someone comes back, because another phone may have changed it, or the first try failed
  useEffect(() => {
    const look = () => document.visibilityState === 'visible' && getSampleKitchen().then(({ is_on }) => setHasSample(is_on), () => {})
    look()
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])

  if (isPrivacy && typeof profile === 'string') return <Privacy alone />
  if (profile === 'loading') return <Opening />
  if (profile === 'failed') return <CannotOpen onRetry={() => setProfile('loading')} />
  if (profile === 'new') return <ProfileChat onDone={setProfile} />

  return (
      <Routes key={sampleChanges}>
        <Route element={<Layout label={hasSample && <SampleLabel onCleared={() => changeSample(false)} />} />}>
          <Route index element={<Home name={profile.name} ideas={cooking.found?.dishes ?? []} hasSample={hasSample} onSample={() => changeSample(true)} />} />
          <Route path="kitchen" element={<Kitchen />} />
          <Route path="cook" element={<Cook cooking={cooking} onCooking={setCooking} />} />
          <Route path="cook/:id" element={
              <Dish
                ideas={cooking.found?.dishes ?? []}
                onChanged={(dish) => setCooking((now) => (now.found ? { ...now, found: { ...now.found, dishes: now.found.dishes.map((old) => (old.id === dish.id ? dish : old)) } } : now))}
                onCooked={() => setCooking(nothingCooking)}
              />
            }
           />
          <Route path="cook/:id/steps" element={<CookWithMe />} />
          <Route path="budget" element={<Budget profile={profile} onProfile={setProfile} />} />
          <Route path="profile" element={<Profile profile={profile} onChange={setProfile} />} />
          <Route path="add" element={<AddGroceries list={groceryList} onList={setGroceryList} />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="talk-test" element={<TalkTest />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
  )
}

function Opening() {
  return (
    <p role="status" className="p-8 text-sub">
      {en.opening}
    </p>
  )
}

function CannotOpen({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="mx-auto max-w-xl p-8">
      <p role="alert">{en.server.closed}</p>
      <button type="button" onClick={onRetry} className="mt-4 h-12 rounded-full bg-accent px-6 font-medium text-on-accent">
        {en.server.retry}
      </button>
    </main>
  )
}
