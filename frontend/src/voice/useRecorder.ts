import { useCallback, useEffect, useRef, useState } from 'react'

export const LONGEST = 25 // seconds. Sarvam takes up to 30
export const KINDS = ['audio/webm;codecs=opus', 'audio/mp4'] // Android and computers, then iPhone
export type MicProblem = 'refused' | 'noMic' | 'unsupported'

/** Why the mic didn't open. */
export function micProblem(error: unknown): MicProblem {
  const name = error instanceof DOMException ? error.name : ''
  return name === 'NotAllowedError' ? 'refused' : name === 'NotFoundError' || name === 'NotReadableError' ? 'noMic' : 'unsupported'
}

/** Records one short clip. It is handed over once, when it stops, and never kept. Leaving the screen throws it away. */
export function useRecorder(onClip: (clip: Blob) => void, onProblem: (problem: MicProblem) => void) {
  const [state, setState] = useState<'idle' | 'asking' | 'recording'>('idle')
  const [seconds, setSeconds] = useState(0)
  const recorder = useRef<MediaRecorder | null>(null)
  const busy = useRef(false) // changes at once, so a double tap can't start two recordings
  const left = useRef(false)

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }, [])

  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
      stop()
    }
  }, [stop])

  useEffect(() => {
    if (state !== 'recording') return
    const started = Date.now()
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000)
      setSeconds(passed)
      if (passed >= LONGEST) stop()
    }, 200)
    return () => clearInterval(timer)
  }, [state, stop])

  async function start() {
    if (busy.current) return
    // Browsers offer the mic only on https pages and on localhost
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return onProblem('unsupported')
    busy.current = true
    setSeconds(0)
    setState('asking')
    let mic: MediaStream | null = null
    const finish = () => {
      mic?.getTracks().forEach((track) => track.stop()) // turns off the browser's mic light
      recorder.current = null
      busy.current = false
      setState('idle')
    }
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (left.current) return finish()
      const mimeType = KINDS.find((kind) => MediaRecorder.isTypeSupported(kind))
      const made = new MediaRecorder(mic, { mimeType, audioBitsPerSecond: 32_000 })
      const parts: Blob[] = []
      made.ondataavailable = ({ data }) => parts.push(data)
      made.onstop = () => {
        finish()
        if (!left.current) onClip(new Blob(parts, { type: made.mimeType }))
      }
      made.start()
      recorder.current = made
      setState('recording')
    } catch (error) {
      finish()
      if (!left.current) onProblem(micProblem(error))
    }
  }

  return { state, seconds, longest: LONGEST, start, stop }
}
