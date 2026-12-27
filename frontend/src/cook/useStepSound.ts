import { useCallback, useEffect, useRef, useState } from 'react'
import { getStepSound, type Schemas } from '../api/client'
import { player } from './sound'

type State = 'quiet' | 'speaking' | 'failed' | 'blocked'

/** Nanban's voice. Each step is fetched once, and the next one while this one plays. Only the newest request may speak. */
export function useStepSound(dish: Schemas['Dish'], step: number) {
  const [state, setState] = useState<State>('quiet')
  const kept = useRef(new Map<number, Promise<string>>())
  const newest = useRef(0)
  const { id, language } = dish
  const last = dish.steps.length

  const fetchStep = useCallback(
    (number: number) => {
      const known = kept.current.get(number)
      if (known) return known
      const coming = getStepSound(id, number, language).then((sound) => URL.createObjectURL(sound))
      kept.current.set(number, coming)
      coming.catch(() => kept.current.delete(number)) // so that Repeat tries again
      return coming
    },
    [id, language],
  )

  const quiet = useCallback(() => {
    newest.current++
    player.pause()
    setState('quiet')
  }, [])

  const play = useCallback(async (sound: Promise<string>) => {
    const mine = ++newest.current
    player.pause()
    try {
      const address = await sound
      if (mine !== newest.current) return
      player.src = address
      player.onended = () => mine === newest.current && setState('quiet')
      await player.play()
      if (mine === newest.current) setState('speaking')
    } catch (error) {
      if (mine === newest.current) setState(error instanceof DOMException && error.name === 'NotAllowedError' ? 'blocked' : 'failed')
    }
  }, [])

  const speakStep = useCallback(() => play(fetchStep(step)), [play, fetchStep, step])
  /** An answer, as base64 MP3. */
  const speak = useCallback((sound: string) => play(Promise.resolve(`data:audio/mpeg;base64,${sound}`)), [play])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- it only changes after the sound has arrived
    speakStep()
    fetchStep(step)
      .then(() => (step < last ? fetchStep(step + 1) : null))
      .catch(() => {})
    return quiet
  }, [speakStep, fetchStep, quiet, step, last])

  useEffect(() => {
    const sounds = kept.current
    return () => {
      sounds.forEach((sound) => sound.then(URL.revokeObjectURL, () => {}))
      sounds.clear()
    }
  }, [])

  return { state, speakStep, speak, quiet }
}
