import { screenLanguage } from '../text'

/** "2026-12" as "Dec", or as "December 2026". */
export const monthInWords = (month: string, size: 'short' | 'long') =>
  new Intl.DateTimeFormat(screenLanguage, { timeZone: 'UTC', month: size, year: size === 'long' ? 'numeric' : undefined }).format(new Date(`${month}-01`))
