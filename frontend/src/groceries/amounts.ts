// The app stores only g, ml and piece. People see and type kg and litres too.
import type { Schemas } from '../api/client'
import { words as en } from '../text'

type StoredUnit = Schemas['Item']['unit']
export type TypedUnit = keyof typeof en.groceries.units

export const typedUnits: Record<TypedUnit, { stored: StoredUnit; times: number }> = {
  g: { stored: 'g', times: 1 },
  kg: { stored: 'g', times: 1000 },
  ml: { stored: 'ml', times: 1 },
  litre: { stored: 'ml', times: 1000 },
  piece: { stored: 'piece', times: 1 },
}

/** The backend saves "bunch" and "packet" in English. Any other label is shown as it is. */
export const labelInWords = (label: string) => (en.groceries.unitLabels as Record<string, string>)[label] ?? label

const tidy = (n: number) => Math.round(n * 100) / 100

export const toStored = (amount: number, unit: TypedUnit) => tidy(amount * typedUnits[unit].times)

/** The friendliest way to show a stored amount: 1500 g is 1.5 kg. */
export function toTyped(quantity: number, unit: StoredUnit): { amount: number; unit: TypedUnit } {
  if (quantity >= 1000 && unit === 'g') return { amount: quantity / 1000, unit: 'kg' }
  if (quantity >= 1000 && unit === 'ml') return { amount: quantity / 1000, unit: 'litre' }
  return { amount: quantity, unit }
}

export function amountInWords(quantity: number, unit: StoredUnit, label: string | null | undefined) {
  const typed = toTyped(quantity, unit)
  return `${typed.amount.toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${unit === 'piece' && label ? labelInWords(label) : en.groceries.units[typed.unit]}`
}

/** ₹60, or ₹60.50 */
export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: Math.round(amount * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

