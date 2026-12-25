import { describe, expect, it } from 'vitest'
import { needsLooseParse, parseLooseNumber } from './number'

describe('reading a typed or pasted amount', () => {
  it('reads a plain number', () => {
    expect(parseLooseNumber('1200')).toBe(1200)
    expect(parseLooseNumber('12.75')).toBe(12.75)
  })
  it('reads thousands separators', () => {
    expect(parseLooseNumber('1,200')).toBe(1200)
    expect(parseLooseNumber('1 200')).toBe(1200)
    expect(parseLooseNumber('1,200,000')).toBe(1200000)
    expect(parseLooseNumber('1٬200')).toBe(1200)
    expect(parseLooseNumber('1،200')).toBe(1200)
  })
  it('reads Arabic-Indic digits', () => {
    expect(parseLooseNumber('٥٠٠')).toBe(500)
    expect(parseLooseNumber('۱۲۵۰')).toBe(1250)
    expect(parseLooseNumber('١٢٫٥')).toBe(12.5)
  })
  it('ignores a currency word or unit around the number', () => {
    expect(parseLooseNumber('1,200 ج.م')).toBe(1200)
    expect(parseLooseNumber('EGP 900')).toBe(900)
    expect(parseLooseNumber('900 ر.س')).toBe(900)
  })
  it('keeps a negative sign', () => {
    expect(parseLooseNumber('-250')).toBe(-250)
  })
  it('returns null when there is no number at all', () => {
    expect(parseLooseNumber('')).toBeNull()
    expect(parseLooseNumber('مفيش')).toBeNull()
    expect(parseLooseNumber('  ')).toBeNull()
  })
  it('knows which text a number input would have thrown away', () => {
    expect(needsLooseParse('1,200')).toBe(true)
    expect(needsLooseParse('٥٠٠')).toBe(true)
    expect(needsLooseParse('1200')).toBe(false)
    expect(needsLooseParse('12.75')).toBe(false)
  })
})
