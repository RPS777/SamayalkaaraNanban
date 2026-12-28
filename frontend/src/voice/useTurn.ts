import { useCallback, useEffect, useRef, useState } from 'react'
import { player, soundTools } from '../cook/sound'
import { LOOK_EVERY, speechEnd } from './speechEnd'
import { KINDS, LONGEST, micProblem, type MicProblem } from './useRecorder'

type State = 'quiet' | 'speaking' | 'opening' | 'listening'
/** What came of listening. `cancelled` means that someone stopped it or left. */
export type Listened = { clip: Blob } | { clip: null; why: 'nobody' | 'cancelled' | MicProblem }

/** iPhones play softly while a page is set up for the mic. Safari lets a page say what it is doing; others don't have this. */
function phoneIsFor(use: 'playback' | 'auto') {
  const { audioSession } = navigator as { audioSession?: { type: string } }
  if (audioSession) audioSession.type = use
}

/**
 * The two halves of a conversation: Nanban speaks, then the person does, without tapping.
 * The mic is off while he speaks, so he never hears himself. Call unlockSound() in a tap before the first of them.
 */
export function useTurn() {
  const [state, setState] = useState<State>('quiet')
  const cancel = useRef<() => void>(() => {})
  const finish = useRef<() => void>(() => {})

  /** Stops speaking or listening. What was recorded is thrown away. */
  const stop = useCallback(() => cancel.current(), [])
  /** They tapped Done, for rooms too noisy to hear the end. */
  const done = useCallback(() => finish.current(), [])

  /** Plays a sound to its end. False if it was stopped or couldn't play. */
  const say = useCallback((address: string) => {
    cancel.current()
    return new Promise<boolean>((resolve) => {
      let over = false
      const end = (finished: boolean) => {
        if (over) return
        over = true
        player.onended = player.onerror = null
        player.pause()
        setState('quiet')
        resolve(finished)
      }
      cancel.current = () => end(false)
      phoneIsFor('playback')
      setState('speaking')
      player.src = address
      player.onended = () => end(true)
      player.onerror = () => end(false)
      player.play().catch(() => end(false))
    })
  }, [])

  /** Opens the mic, and closes it when they stop talking. `onOpen` is when they can start. */
  const listen = useCallback((onOpen?: () => void) => {
    cancel.current()
    return new Promise<Listened>((resolve) => {
      let mic: MediaStream | null = null
      let recorder: MediaRecorder | null = null
      let ear: MediaStreamAudioSourceNode | null = null
      let looking: ReturnType<typeof setInterval> | undefined
      let over = false
      const parts: Blob[] = []

      const end = (result: Listened) => {
        if (over) return
        over = true
        clearInterval(looking)
        if (recorder?.state === 'recording') recorder.stop()
        ear?.disconnect()
        mic?.getTracks().forEach((track) => track.stop()) // turns off the browser's mic light
        finish.current = () => {}
        setState('quiet')
        resolve(result)
      }
      cancel.current = () => end({ clip: null, why: 'cancelled' })
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return end({ clip: null, why: 'unsupported' })

      const open = async () => {
        phoneIsFor('auto')
        mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
        if (over) return mic.getTracks().forEach((track) => track.stop())
        const made = new MediaRecorder(mic, { mimeType: KINDS.find((kind) => MediaRecorder.isTypeSupported(kind)), audioBitsPerSecond: 32_000 })
        recorder = made
        made.ondataavailable = ({ data }) => parts.push(data)
        made.onstop = () => end({ clip: new Blob(parts, { type: made.mimeType }) })
        made.start()
        onOpen?.()
        finish.current = () => made.state === 'recording' && made.stop()
        // A call or another app can take the mic away
        mic.getAudioTracks()[0].onended = () => end({ clip: null, why: 'noMic' })

        const tools = soundTools()
        await tools.resume().catch(() => {})
        if (over) return
        const meter = tools.createAnalyser()
        meter.fftSize = 2048
        ear = tools.createMediaStreamSource(mic)
        ear.connect(meter)
        const wave = new Float32Array(meter.fftSize)
        const look = speechEnd()
        const started = Date.now()
        setState('listening')
        looking = setInterval(() => {
          if (Date.now() - started >= LONGEST * 1000) return finish.current()
          if (tools.state !== 'running') return // it can't hear how loud it is, so only Done or the time limit ends this
          meter.getFloatTimeDomainData(wave)
          const heard = look(Math.sqrt(wave.reduce((sum, height) => sum + height * height, 0) / wave.length))
          if (heard === 'finished') finish.current()
          if (heard === 'nobody') end({ clip: null, why: 'nobody' })
        }, LOOK_EVERY)
      }
      setState('opening')
      open().catch((error) => end({ clip: null, why: micProblem(error) }))
    })
  }, [])

  useEffect(() => {
    // Phones stop sound and the mic in the background, so don't pretend to go on
    const hidden = () => document.visibilityState === 'hidden' && stop()
    document.addEventListener('visibilitychange', hidden)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      stop()
    }
  }, [stop])

  return { state, say, listen, stop, done }
}
