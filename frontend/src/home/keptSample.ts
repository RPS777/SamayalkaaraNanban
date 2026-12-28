// Remembers that the sample label was there, so it is drawn at once next time instead of pushing the screen down.
const KEY = 'nanban-sample'

/** The email makes sure it is never shown to somebody else signing in here. */
export function hadSample(email: string): boolean {
  try {
    return localStorage.getItem(KEY) === email
  } catch {
    return false
  }
}

export function keepSample(email: string, isOn: boolean) {
  try {
    if (isOn) localStorage.setItem(KEY, email)
    else localStorage.removeItem(KEY)
  } catch {
    // No storage, so the label comes a moment later
  }
}
