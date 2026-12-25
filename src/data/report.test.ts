import { describe, expect, it } from 'vitest'
import { expensesCsv, quotesCsv, toCsv } from './report'
import type { Expense, QuoteProjectRecord } from '../engine/types'

describe('csv export', () => {
  it('quotes cells that contain a comma, a quote or a newline', () => {
    expect(toCsv(['a', 'b'], [['x,y', 'he said "hi"']])).toBe('a,b\n"x,y","he said ""hi"""')
  })

  it('writes one header row plus one row per quote', () => {
    const quote = {
      quoteNumber: 'PRC-1',
      createdAt: '2026-12-24T10:00:00.000Z',
      status: 'quoted',
      serviceName: { en: 'Logo design', ar: 'تصميم لوجو' },
      input: { title: 'Logo, phase 1', clientName: 'Nour' },
      result: { currency: 'EGP', tiers: { minimum: { price: 1000 }, recommended: { price: 2000 }, premium: { price: 3000 } } },
      quotedPrice: null,
      acceptedPrice: null,
      paidAmount: null,
      demo: false,
    } as unknown as QuoteProjectRecord
    const csv = quotesCsv([quote])
    const lines = csv.split('\n')
    expect(lines).toHaveLength(2)
    expect(lines[1]).toContain('"Logo, phase 1"')
    expect(lines[1]).toContain('2000')
  })

  it('marks recurring expenses as monthly', () => {
    const expense = { date: '2026-12-01', label: 'Figma', category: 'software', currency: 'EGP', amount: 900, recurring: true, notes: '' } as Expense
    expect(expensesCsv([expense]).split('\n')[1]).toBe('2026-12-01,Figma,software,EGP,900,monthly,')
  })
})
