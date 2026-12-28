import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Schemas } from '../api/client'
import { signOut, useAuth } from '../auth/auth'
import { Screen } from '../components/Screen'
import { AnswerBox, Pill } from '../profile/AnswerBox'
import { AnswerTiles } from '../profile/AnswerTiles'
import { DeleteAccount } from '../profile/DeleteAccount'
import { caloriesQuestion, inWords, questions, type AnswerValue, type Question } from '../profile/questions'
import { TasteSettings } from '../profile/TasteSettings'
import { useSaving } from '../profile/useSaving'
import { languages, words as en } from '../text'

const text = en.profile
type Saved = Schemas['Profile']
type Box = 'language' | 'answer' | 'taste'

const ask = (id: Question['id']) => questions.find((question) => question.id === id)!
const link = 'min-h-12 underline underline-offset-4'

/** A box for each kind of detail: two columns on a laptop, one on a phone. */
export function Profile({ profile, onChange }: { profile: Saved; onChange: (profile: Saved) => void }) {
  const auth = useAuth()
  const [editing, setEditing] = useState<Question | null>(null)
  const [changed, setChanged] = useState<Box | null>(null) // where to say if it was saved
  const { shown, state, change, forget } = useSaving(profile, onChange)
  const busy = state === 'busy'

  function edit(question: Question | null) {
    setEditing(question)
    forget()
  }

  async function save(id: Question['id'], value: AnswerValue | null) {
    setChanged('answer')
    if (await change({ [id]: value })) setEditing((now) => (now?.id === id ? null : now))
  }

  function chooseLanguage(code: Saved['language']) {
    setEditing(null)
    if (code === profile.language) return
    setChanged('language')
    change({ language: code })
  }

  const notSaved = (box: Box) =>
    state === 'failed' &&
    changed === box && (
      <p role="alert" className="text-alert">
        {text.notSaved}
      </p>
    )

  const editor = editing && (
    <div className="grid gap-3">
      <AnswerBox key={editing.id} question={editing} value={profile[editing.id]} busy={busy} onAnswer={(value) => save(editing.id, value)} />
      {notSaved('answer')}
      <div className="flex flex-wrap gap-x-6">
        {editing === caloriesQuestion && profile.maintenance_kcal !== profile.estimated_kcal && (
          <button type="button" disabled={busy} onClick={() => save('maintenance_kcal', null)} className={link}>
            {text.useEstimate(profile.estimated_kcal.toLocaleString('en-IN'))}
          </button>
        )}
        <button type="button" onClick={() => edit(null)} className={link}>
          {text.cancel}
        </button>
      </div>
    </div>
  )

  const tile = (id: Question['id'], small = false) => ({ question: ask(id), value: profile[id], small })
  const isShort = profile.name.length <= 14 // a long name gets a whole row, and then so does the weight
  const boxes = { onChange: edit, editing: editing?.id, editor }

  return (
    <Screen heading="profile">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="grid min-w-0 gap-5">
          <section aria-labelledby="language" className="card grid gap-3 p-5">
            <h2 id="language" className="text-2xl font-medium text-ink">
              {text.language}
            </h2>
            <div role="group" aria-labelledby="language" className="flex flex-wrap gap-2.5">
              {languages.map(({ code, name }) => (
                <Pill key={code} lang={code} on={profile.language === code} disabled={busy} onClick={() => chooseLanguage(code)}>
                  {name}
                </Pill>
              ))}
            </div>
            {notSaved('language')}
          </section>

          <section aria-labelledby="calories" className="card grid gap-2 p-5 text-ink">
            <h2 id="calories" className="text-2xl font-medium">
              {text.labels.maintenance_kcal}
            </h2>
            {editing === caloriesQuestion ? (
              editor
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="text-4xl font-bold tracking-tight">{inWords(caloriesQuestion, profile.maintenance_kcal)}</p>
                <button
                  type="button"
                  onClick={() => edit(caloriesQuestion)}
                  aria-label={text.changeThis(text.labels.maintenance_kcal)}
                  className="min-h-12 rounded-full border border-sub px-5 text-lg font-medium"
                >
                  {text.change}
                </button>
              </div>
            )}
            <p className="text-[17px] text-sub">{text.estimateNote}</p>
          </section>

          <AnswerTiles
            id="about-you"
            title={text.boxes.you}
            tiles={[tile('name', isShort), tile('birth_year', true), tile('height_cm', true), tile('weight_kg', isShort), tile('sex'), tile('activity')]}
            {...boxes}
          />
        </div>

        <div className="grid min-w-0 gap-5">
          <AnswerTiles id="food" title={text.boxes.food} tiles={[tile('diet'), tile('allergies'), tile('avoid_foods'), tile('favourite_tastes')]} {...boxes} />
          <TasteSettings
            profile={shown}
            saved={state === 'saved' && changed === 'taste'}
            problem={notSaved('taste')}
            onChange={(changes) => {
              setEditing(null)
              setChanged('taste')
              change(changes)
            }}
          />
          <section className="card p-5">
            <p>{en.account.signedInAs}</p>
            <p className="font-medium wrap-anywhere text-ink">{auth.status === 'in' && auth.email}</p>
            <button type="button" onClick={() => signOut()} className="mt-4 h-12 rounded-full border border-sub px-6 font-medium text-ink">
              {en.account.signOut}
            </button>
          </section>
          <Link to="/privacy" className="inline-flex min-h-12 items-center underline underline-offset-4">
            {en.privacy.link}
          </Link>
          <DeleteAccount />
        </div>
      </div>
    </Screen>
  )
}
