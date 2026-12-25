/**
 * Numbers the way people actually type and paste them here: Arabic-Indic digits,
 * thousands separators, a currency word glued on, a stray space. Anything that
 * cannot be read as a number comes back as null instead of a silent zero.
 */

const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g

const toLatinDigits = (text: string): string =>
  text.replace(ARABIC_DIGITS, (d) => {
    const code = d.charCodeAt(0)
    const base = code >= 0x06f0 ? 0x06f0 : 0x0660
    return String(code - base)
  })

/** Read a pasted amount. Returns null when there is no number in the text. */
export const parseLooseNumber = (text: string): number | null => {
  if (typeof text !== 'string') return null
  const cleaned = toLatinDigits(text)
    .replace(/\u066B/g, '.') // Arabic decimal separator
    .replace(/[\u066C\u060C,'’\s]/g, '') // Arabic thousands, comma, apostrophes, spaces
    .replace(/[^\d.+-]/g, '') // currency words, units, anything else
  if (!cleaned || !/\d/.test(cleaned)) return null
  const value = Number(cleaned)
  return Number.isFinite(value) ? value : null
}

/** True when the text carries something a plain number input would refuse. */
export const needsLooseParse = (text: string): boolean => /[\u0660-\u0669\u06F0-\u06F9\u066B\u066C\u060C,'’\s]/.test(text)
