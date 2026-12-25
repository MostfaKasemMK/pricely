import type { Currency } from './types'

export type Rates = Partial<Record<Currency, number | null>>

/**
 * Convert an amount into the base currency using the rates the user entered.
 * Rates are "how many units of this currency equal one unit of the base".
 * Returns null when no usable rate exists, so callers can leave the amount out
 * of a total instead of quietly treating it as the base currency.
 */
export function toBase(amount: number, currency: Currency, base: Currency, rates: Rates): number | null {
  if (!Number.isFinite(amount)) return null
  if (currency === base) return amount
  const rate = rates[currency]
  if (!rate || !Number.isFinite(rate) || rate <= 0) return null
  return amount / rate
}

export function missingRateCurrencies(currencies: Currency[], base: Currency, rates: Rates): Currency[] {
  return Array.from(new Set(currencies)).filter((currency) => currency !== base && toBase(1, currency, base, rates) === null)
}

export type AmountIn = { amount: number; currency: Currency }

/**
 * Add up amounts that may be in different currencies, using only the rates the
 * user gave. A currency with no rate is reported back instead of being counted
 * as if it were the base currency, so a total never quietly changes meaning.
 */
export function sumInBase(rows: AmountIn[], base: Currency, rates: Rates): { total: number; missing: Currency[] } {
  let total = 0
  const missing = new Set<Currency>()
  for (const row of rows) {
    const amount = Number(row.amount) || 0
    // Zero is zero in every currency: it never makes a total incomplete.
    if (amount === 0) continue
    const value = toBase(amount, row.currency, base, rates)
    if (value === null) missing.add(row.currency)
    else total += value
  }
  return { total, missing: Array.from(missing) }
}
