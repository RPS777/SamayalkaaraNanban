// Picks the words for the chosen language. Screens import their words from here, never from a language's own file.
import type { Schemas } from '../api/client'
import { en, type Words } from './en'
import { ta } from './ta'

export type { Words }

type Language = Schemas['Profile']['language']

/** The picker's choices, each in its own letters. Hindi joins once someone who reads it has checked it. */
export const languages: { code: Language; name: string }[] = [
  { code: 'en-IN', name: 'English' },
  { code: 'ta-IN', name: 'தமிழ்' },
]

// Languages whose screens are ready
const ready = new Map<string, Words>([
  ['en-IN', en],
  ['ta-IN', ta],
])

const KEY = 'nanban-language'

function remembered(): string {
  try {
    return localStorage.getItem(KEY) ?? 'en-IN'
  } catch {
    return 'en-IN'
  }
}

/** The language of the words on screen: the chosen one, or English until that one is ready. */
export const screenLanguage = ready.has(remembered()) ? remembered() : 'en-IN'
export const words: Words = ready.get(screenLanguage) ?? en

/** The words of a language, whatever the screens use. For the first conversation, where the language changes halfway. */
export const wordsIn = (language: string): Words => ready.get(language) ?? en
document.documentElement.lang = screenLanguage

/** The language for grocery names, which can be ready before the screens are. English unless the picker offers it. */
export const nameLanguage: Language = languages.find(({ code }) => code === remembered())?.code ?? 'en-IN'

/** Remembers the language on this phone. True if it changed, so the page must reload to show it. */
export function rememberLanguage(language: Language): boolean {
  if (language === remembered()) return false
  try {
    localStorage.setItem(KEY, language)
  } catch {
    return false // Without storage a reload would change nothing, and would repeat forever
  }
  return true
}
