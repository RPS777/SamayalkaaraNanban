/** A typed number, or null if it isn't one. "1,000" and "1,00,000" are thousands, and "1,5" is one and a half. */
export function readNumber(typed: string): number | null {
  const words = typed.trim()
  const plain = /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(words) ? words.replaceAll(',', '') : words.replace(',', '.')
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : null
}
