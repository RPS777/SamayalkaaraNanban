import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { getProfile, type Schemas } from './api/client'
import { useAuth } from './auth/auth'
import { Layout } from './components/Layout'
import { forgetKeptList, keepList, keptList } from './groceries/keepList'
import { AddGroceries, type Draft } from './screens/AddGroceries'
import { Budget } from './screens/Budget'
import { Cook, type Cooking } from './screens/Cook'
import { CookWithMe } from './screens/CookWithMe'
import { Dish } from './screens/Dish'
import { Home } from './screens/Home'
import { Kitchen } from './screens/Kitchen'
import { NotFound } from './screens/NotFound'
import { Profile } from './screens/Profile'
import { ProfileChat } from './screens/ProfileChat'
import { Welcome } from './screens/Welcome'
import { rememberLanguage, words as en } from './text'

export default function App() {
  const auth = useAuth()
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
  const [cooking, setCooking] = useState<Cooking>({ wish: '', found: null, seen: [] })

  useEffect(forgetKeptList, [])

  // The words are chosen when the page loads, so a new language needs one reload
  useEffect(() => {
    if (typeof profile === 'string' || !rememberLanguage(profile.language)) return
    keepList(email, groceryList)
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

  if (profile === 'loading') return <Opening />
  if (profile === 'failed') return <CannotOpen onRetry={() => setProfile('loading')} />
  if (profile === 'new') return <ProfileChat onDone={setProfile} />

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="kitchen" element={<Kitchen />} />
          <Route path="cook" element={<Cook cooking={cooking} onCooking={setCooking} />} />
          <Route path="cook/:id" element={
              <Dish
                ideas={cooking.found?.dishes ?? []}
                onChanged={(dish) => setCooking((now) => (now.found ? { ...now, found: { ...now.found, dishes: now.found.dishes.map((old) => (old.id === dish.id ? dish : old)) } } : now))}
                onCooked={() => setCooking({ wish: '', found: null, seen: [] })}
              />
            }
           />
          <Route path="cook/:id/steps" element={<CookWithMe />} />
          <Route path="budget" element={<Budget profile={profile} onProfile={setProfile} />} />
          <Route path="profile" element={<Profile profile={profile} onChange={setProfile} />} />
          <Route path="add" element={<AddGroceries list={groceryList} onList={setGroceryList} />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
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
