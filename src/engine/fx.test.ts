import { describe, expect, it } from 'vitest'
import { missingRateCurrencies, sumInBase, toBase } from './fx'

describe('currency conversion', () => {
  it('returns the amount untouched when it is already the base currency', () => {
    expect(toBase(1000, 'EGP', 'EGP', {})).toBe(1000)
  })
  it('divides by the user rate when one exists', () => {
    expect(toBase(1000, 'USD', 'EGP', { USD: 50 })).toBe(20)
  })
  it('returns null rather than pretending a missing rate means 1:1', () => {
    expect(toBase(1000, 'EUR', 'EGP', {})).toBeNull()
    expect(toBase(1000, 'EUR', 'EGP', { EUR: 0 })).toBeNull()
  })
  it('lists the currencies that would be left out of a total', () => {
    expect(missingRateCurrencies(['EGP', 'USD', 'EUR'], 'EGP', { USD: 50 })).toEqual(['EUR'])
  })
})

describe('summing across currencies', () => {
  it('adds rows in the base currency as they are', () => {
    const { total, missing } = sumInBase([{ amount: 1000, currency: 'EGP' }, { amount: 500, currency: 'EGP' }], 'EGP', {})
    expect(total).toBe(1500)
    expect(missing).toEqual([])
  })
  it('converts a row it has a rate for', () => {
    const { total, missing } = sumInBase([{ amount: 1000, currency: 'EGP' }, { amount: 100, currency: 'USD' }], 'EGP', { USD: 50 })
    expect(total).toBe(1002)
    expect(missing).toEqual([])
  })
  it('leaves a row out and names its currency instead of counting it as the base', () => {
    const { total, missing } = sumInBase([{ amount: 1000, currency: 'EGP' }, { amount: 5000, currency: 'SAR' }], 'EGP', {})
    expect(total).toBe(1000)
    expect(missing).toEqual(['SAR'])
  })
  it('names each missing currency once', () => {
    const { missing } = sumInBase([{ amount: 1, currency: 'SAR' }, { amount: 2, currency: 'SAR' }, { amount: 3, currency: 'USD' }], 'EGP', {})
    expect(missing).toEqual(['SAR', 'USD'])
  })
  it('does not let a zero amount in an unknown currency block the total', () => {
    const { total, missing } = sumInBase([{ amount: 1000, currency: 'EGP' }, { amount: 0, currency: 'SAR' }], 'EGP', {})
    expect(total).toBe(1000)
    expect(missing).toEqual([])
  })
  it('ignores a broken amount without losing the rest', () => {
    const { total } = sumInBase([{ amount: Number.NaN, currency: 'EGP' }, { amount: 700, currency: 'EGP' }], 'EGP', {})
    expect(total).toBe(700)
  })
})
