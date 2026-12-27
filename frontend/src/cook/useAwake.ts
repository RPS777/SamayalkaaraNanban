import { useEffect } from 'react'

/** Keeps the screen on, where the phone allows it. The phone lets go when the person leaves, so ask again when they return. */
export function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let left = false
    async function hold() {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      try {
        const got = await navigator.wakeLock.request('screen')
        if (left) got.release()
        else lock = got
      } catch {
        // Low battery, for example. Cooking goes on
      }
    }
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => {
      left = true
      document.removeEventListener('visibilitychange', hold)
      lock?.release().catch(() => {})
    }
  }, [])
}
