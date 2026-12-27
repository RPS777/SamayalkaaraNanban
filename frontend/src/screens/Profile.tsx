import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Schemas } from '../api/client'
import { signOut, useAuth } from '../auth/auth'
import { Screen } from '../components/Screen'
import { AnswerBox, Pill } from '../profile/AnswerBox'
import { DeleteAccount } from '../profile/DeleteAccount'
import { AnswerList } from '../profile/AnswerList'
import { changeProfile } from '../profile/changeProfile'
import { caloriesQuestion, questions, type AnswerValue, type Question } from '../profile/questions'
import { TasteSettings } from '../profile/TasteSettings'
import { languages, screenLanguage, words as en } from '../text'

const text = en.profile
type Saved = Schemas['Profile']

export function Profile({ profile, onChange }: { profile: Saved; onChange: (profile: Saved) => void }) {
  const auth = useAuth()
  const [editing, setEditing] = useState<Question | null>(null)
  const [saving, setSaving] = useState<'no' | 'busy' | 'failed'>('no')

  function edit(question: Question | null) {
    setEditing(question)
    setSaving('no')
  }

  const save = (id: Question['id'] | 'language', value: AnswerValue | null) => change({ [id]: value })

  async function change(changes: Partial<Schemas['ProfileInput']>) {
    setSaving('busy')
    try {
      onChange(await changeProfile(profile, changes))
      edit(null)
    } catch {
      setSaving('failed')
    }
  }

  function chooseLanguage(code: Saved['language']) {
    edit(null)
    if (code !== profile.language) save('language', code)
  }

  const notSaved = saving === 'failed' && (
    <p role="alert" className="text-alert">
      {text.notSaved}
    </p>
  )

  const editor = editing && (
    <div className="grid gap-3">
      <AnswerBox question={editing} value={profile[editing.id]} busy={saving === 'busy'} onAnswer={(value) => save(editing.id, value)} />
      {notSaved}
      <div className="flex flex-wrap gap-x-6">
        {editing === caloriesQuestion && profile.maintenance_kcal !== profile.estimated_kcal && (
          <button type="button" onClick={() => save('maintenance_kcal', null)} className="min-h-12 underline underline-offset-4">
            {text.useEstimate(profile.estimated_kcal.toLocaleString('en-IN'))}
          </button>
        )}
        <button type="button" onClick={() => edit(null)} className="min-h-12 underline underline-offset-4">
          {text.cancel}
        </button>
      </div>
    </div>
  )

  return (
    <Screen heading="profile">
      <div className="grid max-w-2xl gap-6">
        <section aria-labelledby="language" className="grid gap-3 rounded-xl border border-line bg-panel px-5 py-4">
          <h2 id="language" className="text-[17px]">
            {text.language}
          </h2>
          <div role="group" aria-labelledby="language" className="flex flex-wrap gap-2.5">
            {languages.map(({ code, name }) => (
              <Pill key={code} lang={code} on={profile.language === code} disabled={saving === 'busy'} onClick={() => chooseLanguage(code)}>
                {name}
              </Pill>
            ))}
          </div>
          {profile.language === 'ta-IN' && screenLanguage !== 'ta-IN' && <p className="text-[17px]">{text.tamilComing}</p>}
          {!editing && notSaved}
        </section>
        <AnswerList
          rows={[caloriesQuestion, ...questions].map((question) => ({ question, value: profile[question.id] }))}
          onChange={edit}
          editing={editing?.id}
          editor={editor}
        />
        <p className="text-[17px]">{text.estimateNote}</p>
        <TasteSettings
          profile={profile}
          busy={saving === 'busy'}
          onChange={(changes) => {
            setEditing(null)
            change(changes)
          }}
        />
        <section className="rounded-xl border border-line bg-panel px-5 py-4">
          <p>{en.account.signedInAs}</p>
          <p className="font-medium break-words text-ink">{auth.status === 'in' && auth.email}</p>
          <button type="button" onClick={() => signOut()} className="mt-4 h-12 rounded-full border border-sub px-6 font-medium text-ink">
            {en.account.signOut}
          </button>
        </section>
        <Link to="/privacy" className="inline-flex min-h-12 items-center underline underline-offset-4">
          {en.privacy.link}
        </Link>
        <DeleteAccount />
      </div>
    </Screen>
  )
}
