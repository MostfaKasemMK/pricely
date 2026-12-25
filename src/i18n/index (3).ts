import { ar, en, type Dict } from './dict'

export { en }
import type { Currency, Lang } from '../engine/types'

export type { Lang }

export interface LanguageMeta {
  code: string
  name: string
  dir: 'rtl' | 'ltr'
  builtIn?: boolean
}

/** Languages the app can switch to. A language becomes selectable only when its
 *  dictionary is complete, so nothing is ever half translated. */
export const BUILT_IN_LANGUAGES: LanguageMeta[] = [
  { code: 'ar', name: 'العربية', dir: 'rtl', builtIn: true },
  { code: 'en', name: 'English', dir: 'ltr', builtIn: true },
]

export const LANGUAGES: LanguageMeta[] = [...BUILT_IN_LANGUAGES]

/** Built-in languages plus every imported dictionary, ready for the selector. */
export const listLanguages = (): LanguageMeta[] => [
  ...BUILT_IN_LANGUAGES,
  ...Object.entries(extraLanguages).map(([code, language]) => ({ code, name: language.name, dir: language.dir, builtIn: false })),
]

export const dictionaryFor = (lang: Lang): Dict => (lang === 'ar' ? ar : en)

/** Share of English keys a dictionary actually translates. */
export function coverageOf(dict: Record<string, string>): number {
  const total = Object.keys(en).length
  if (total === 0) return 0
  const done = Object.keys(en).filter((key) => typeof dict[key] === 'string' && dict[key].length > 0).length
  return done / total
}

export function missingKeys(dict: Record<string, string>): string[] {
  return Object.keys(en).filter((key) => typeof dict[key] !== 'string' || dict[key].length === 0)
}

export function coverage(lang: Lang): number {
  const total = Object.keys(en).length
  if (total === 0) return 0
  const dict = dictionaryFor(lang) as unknown as Record<string, string>
  const done = Object.keys(en).filter((key) => typeof dict[key] === 'string' && dict[key].length > 0).length
  return done / total
}

export const isComplete = (lang: Lang): boolean => coverage(lang) >= 0.995

export type ExtraLanguage = { name: string; dir: 'rtl' | 'ltr'; dict: Record<string, string> }

let extraLanguages: Record<string, ExtraLanguage> = {}

/** Called by the app whenever the stored settings change. */
export function setExtraLanguages(next: Record<string, ExtraLanguage> | undefined): void {
  extraLanguages = next ?? {}
}

export const getExtraLanguages = (): Record<string, ExtraLanguage> => extraLanguages

export const dir = (lang: Lang, dictLocale?: string): 'rtl' | 'ltr' =>
  (dictLocale && extraLanguages[dictLocale]?.dir) || (lang === 'ar' ? 'rtl' : 'ltr')

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>, dictLocale?: string): string {
  const extra = dictLocale ? extraLanguages[dictLocale] : undefined
  const dict: Record<string, string> = extra ? { ...en, ...extra.dict } : lang === 'ar' ? ar : en
  let text = dict[key] ?? en[key] ?? key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.split(`{${k}}`).join(String(v))
    }
  }
  return text
}

export type CountForm = 'one' | 'two' | 'few' | 'many'

/** Arabic picks a different noun form for 1, 2, 3-10 and 11+. English only needs singular and plural. */
export const countForm = (lang: Lang, n: number): CountForm => {
  if (lang !== 'ar') return n === 1 ? 'one' : 'many'
  const abs = Math.abs(n)
  if (abs === 1) return 'one'
  if (abs === 2) return 'two'
  const rest = abs % 100
  if (rest >= 3 && rest <= 10) return 'few'
  return 'many'
}

/** Translate a count label with the right noun form for the number. */
export function translateCount(lang: Lang, key: string, n: number, dictLocale?: string): string {
  const extra = dictLocale ? extraLanguages[dictLocale] : undefined
  const dict: Record<string, string> = extra ? { ...en, ...extra.dict } : lang === 'ar' ? ar : en
  const form = countForm(lang, n)
  const text = dict[`${key}_${form}`] ?? dict[key] ?? en[`${key}_${form}`] ?? en[key] ?? key
  return text.split('{n}').join(formatNumber(n))
}

const CURRENCY_LABEL: Record<Currency, { en: string; ar: string }> = {
  EGP: { en: 'EGP', ar: 'ج.م' },
  SAR: { en: 'SAR', ar: 'ر.س' },
  AED: { en: 'AED', ar: 'د.إ' },
  USD: { en: 'USD', ar: '$' },
  EUR: { en: 'EUR', ar: '€' },
}

export const CURRENCIES: Currency[] = ['EGP', 'SAR', 'AED', 'USD', 'EUR']

const group = (value: number, digits = 0): string =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

export function formatMoney(amount: number, currency: Currency, lang: Lang, digits = 0): string {
  const label = CURRENCY_LABEL[currency][lang]
  const safe = Number.isFinite(amount) ? amount : 0
  const negative = safe < 0
  const body = group(Math.abs(safe), digits)
  // Non-breaking space so the currency never wraps away from its number on narrow screens.
  return `${negative ? '−' : ''}${body}\u00A0${label}`
}

export function formatNumber(value: number, digits = 0): string {
  const safe = Number.isFinite(value) ? value : 0
  if (digits <= 0) return group(safe, 0)
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(safe)
}

export function formatPercent(value: number, digits = 0): string {
  return `${group(value * 100, digits)}%`
}

export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

export const currencyLabel = (currency: Currency, lang: Lang): string => CURRENCY_LABEL[currency][lang]
