// Dates as "2026-12-27", always by India's clock, like the backend.
import { screenLanguage, words as en } from '../text'

const isoInIndia = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })
const DAY = 86_400_000

export const today = () => isoInIndia.format(new Date())

export const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

export const daysFromToday = (date: string) => Math.round((Date.parse(date) - Date.parse(today())) / DAY)

/** Such as "9 Jan", with the year only when it isn't this year. */
export function dateInWords(date: string) {
  const year = date.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric'
  return new Intl.DateTimeFormat(screenLanguage, { timeZone: 'UTC', day: 'numeric', month: 'short', year }).format(new Date(date))
}

/** Such as "Use by tomorrow, approx." */
export function lastDayInWords(date: string | null | undefined, isApprox: boolean) {
  const { when } = en.groceries
  if (!date) return when.noDate
  const days = daysFromToday(date)
  const words =
    days < 0 ? when.expired(dateInWords(date)) : days === 0 ? when.today : days === 1 ? when.tomorrow : days <= 7 ? when.inDays(days) : when.on(dateInWords(date))
  return isApprox ? `${words}, ${when.approx}` : words
}
