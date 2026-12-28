import { useEffect, useRef, useState } from 'react'
import type { Schemas } from '../api/client'
import { changeProfile } from './changeProfile'

type Profile = Schemas['Profile']
type Changes = Partial<Schemas['ProfileInput']>

/**
 * Saves changes one after another, because each save sends the whole profile and two at once could undo each other.
 * Quick taps join into the next save. `shown` has them at once, and goes back if saving fails.
 */
export function useSaving(profile: Profile, onChange: (profile: Profile) => void) {
  const [hoped, setHoped] = useState<Changes>({})
  const [state, setState] = useState<'ready' | 'busy' | 'saved' | 'failed'>('ready')
  const saved = useRef(profile)
  const waiting = useRef<Changes | null>(null)
  const running = useRef<Promise<boolean> | null>(null)

  useEffect(() => {
    if (!running.current) saved.current = profile
  }, [profile])

  async function run() {
    let worked = true
    try {
      while (waiting.current) {
        const next = waiting.current
        waiting.current = null
        saved.current = await changeProfile(saved.current, next)
      }
    } catch {
      waiting.current = null
      worked = false
    }
    running.current = null
    onChange(saved.current)
    setHoped({})
    setState(worked ? 'saved' : 'failed')
    return worked
  }

  /** True once it is saved. */
  function change(changes: Changes) {
    waiting.current = { ...waiting.current, ...changes }
    setHoped((now) => ({ ...now, ...changes }))
    setState('busy')
    running.current ??= run()
    return running.current
  }

  return { shown: { ...profile, ...hoped }, state, change, forget: () => setState((now) => (now === 'busy' ? now : 'ready')) }
}
