import { useCallback, useEffect, useState } from 'react'
import { getKitchen } from '../api/client'
import { words as en } from '../text'

/** Shows whether FastAPI answers and accepts the login. Remove it once Home has real data. */
export function ServerStatus() {
  const [status, setStatus] = useState<'checking' | 'open' | 'closed'>('checking')

  const check = useCallback(() => {
    getKitchen().then(
      () => setStatus('open'),
      () => setStatus('closed'),
    )
  }, [])

  useEffect(check, [check])

  function retry() {
    setStatus('checking')
    check()
  }

  return (
    <div className="mt-6 max-w-xl rounded-xl border border-line bg-panel px-5 py-4 text-ink">
      <p role="status">{en.server[status]}</p>
      {status === 'closed' && (
        <button type="button" onClick={retry} className="mt-3 h-12 rounded-full bg-accent px-6 font-medium text-on-accent">
          {en.server.retry}
        </button>
      )}
    </div>
  )
}
