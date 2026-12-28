// What Nanban asks, in order. The words are in text/. The rules match backend/app/contracts.py.
import type { Schemas } from '../api/client'
import { words as en, type Words } from '../text'

export type Answers = Pick<
  Schemas['ProfileInput'],
  'name' | 'diet' | 'allergies' | 'avoid_foods' | 'favourite_tastes' | 'birth_year' | 'sex' | 'height_cm' | 'weight_kg' | 'activity'
>
export type AnswerValue = string | number | string[]

export type Question = { id: keyof Answers | 'maintenance_kcal' } & (
  | { kind: 'text'; max: number }
  | { kind: 'number'; min: number; max: number; whole: boolean }
  /** `several`: more than one can be tapped. Each option includes the ones before it, so the last one tapped is the answer. */
  | { kind: 'choice'; options: Record<string, string>; several?: boolean }
  | { kind: 'many'; options: Record<string, string> }
)

/** The questions with their choices, in the words of one language. */
export const questionsIn = ({ options }: Words['profile']): (Question & { id: keyof Answers })[] => [
  { id: 'name', kind: 'text', max: 60 },
  { id: 'diet', kind: 'choice', options: options.diet, several: true },
  { id: 'allergies', kind: 'many', options: options.allergies },
  { id: 'avoid_foods', kind: 'many', options: {} },
  { id: 'favourite_tastes', kind: 'many', options: options.favourite_tastes },
  { id: 'birth_year', kind: 'number', min: 1920, max: 2008, whole: true },
  { id: 'sex', kind: 'choice', options: options.sex },
  { id: 'height_cm', kind: 'number', min: 100, max: 250, whole: false },
  { id: 'weight_kg', kind: 'number', min: 30, max: 300, whole: false },
  { id: 'activity', kind: 'choice', options: options.activity },
]
export const questions = questionsIn(en.profile)

export const caloriesQuestion: Question = { id: 'maintenance_kcal', kind: 'number', min: 1000, max: 6000, whole: true }

/** An answer in words, such as "172 cm" or "Peanuts, Milk". */
export function inWords(question: Question, value: AnswerValue, text = en.profile): string {
  if (question.kind === 'choice') return question.options[String(value)]
  if (question.kind === 'many') {
    const words = value as string[]
    return words.length ? words.map((word) => question.options[word] ?? word).join(', ') : text.none
  }
  if (question.kind === 'text' || question.id === 'birth_year') return String(value)
  return `${Number(value).toLocaleString('en-IN')} ${text.units[question.id as keyof typeof text.units]}`
}
