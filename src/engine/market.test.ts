import { describe, expect, it } from 'vitest'
import { compareQuoteToMarket, compareToMarket, isVerified, unmetRequirements } from './market'
import { computePricing } from './pricing'
import { DEFAULT_SETTINGS } from './types'
import type { Benchmark, Profile, ProjectInput } from './types'

const profile: Profile = {
  name: 'T', country: 'EG', currency: 'EGP', specialization: 'logo', yearsExperience: 5, level: 'senior',
  monthlyExpenses: 6000, targetMonthlyIncome: 20000, monthlyHours: 160, billableHours: 100,
  currentHourlyRate: 150, createdAt: '', updatedAt: '',
}
const project: ProjectInput = {
  service: 'logo', title: 'Logo', clientName: '', clientType: 'small', hours: 20, hoursSource: 'user',
  deliverables: 3, complexity: 'medium', research: 'none', revisions: 2, deadlineDays: 30,
  license: 'personal', expenses: 500, extras: {}, clientCountry: 'EG', targetMarket: 'EG',
  segment: 'small', international: false, currency: 'EGP', notes: '',
}
const result = computePricing({ profile, settings: DEFAULT_SETTINGS, project })

const bench = (patch: Partial<Benchmark> = {}): Benchmark => ({
  id: 'b1', country: 'EG', city: '', model: 'any', sourceType: 'public',
  currency: 'EGP', service: 'logo', level: 'any', segment: 'small',
  minPrice: 4000, medianPrice: 8000, maxPrice: 15000, sourceUrl: 'https://example.com/report',
  collectedAt: '2026-11-01', verifiedAt: '2026-11-05', sampleSize: 20, confidence: 0.8,
  methodology: 'survey', createdAt: '', updatedAt: '', ...patch,
})

describe('market comparison', () => {
  it('reports insufficient data when the database is empty', () => {
    const c = compareToMarket(project, result, [], DEFAULT_SETTINGS)
    expect(c.status).toBe('insufficient')
    expect(c.reasonKey).toBe('market_empty')
    expect(c.benchmarks).toHaveLength(0)
  })
  it('ignores unverified rows', () => {
    const c = compareToMarket(project, result, [bench({ verifiedAt: null })], DEFAULT_SETTINGS)
    expect(c.status).toBe('insufficient')
    expect(c.reasonKey).toBe('market_unverified')
  })
  it('ignores rows with too small a sample or no source', () => {
    expect(isVerified(bench({ sampleSize: 2 }), DEFAULT_SETTINGS)).toBe(false)
    expect(isVerified(bench({ sourceUrl: '' }), DEFAULT_SETTINGS)).toBe(false)
    expect(isVerified(bench(), DEFAULT_SETTINGS)).toBe(true)
  })
  it('compares a verified match and positions the price', () => {
    const c = compareToMarket(project, result, [bench()], DEFAULT_SETTINGS)
    expect(c.status).toBe('verified')
    expect(c.min).toBe(4000)
    expect(c.max).toBe(15000)
    expect(['below', 'within', 'above']).toContain(c.position)
    expect(c.percentile).toBeGreaterThanOrEqual(0)
    expect(c.percentile).toBeLessThanOrEqual(100)
  })
  it('does not mix currencies', () => {
    const c = compareToMarket(project, result, [bench({ currency: 'SAR' })], DEFAULT_SETTINGS)
    expect(c.status).toBe('insufficient')
  })
})

describe('quote path comparison', () => {
  const lookup = { market: 'EG' as const, service: 'logo' as const, segment: 'small' as const, price: 9000, currency: 'EGP' as const }

  it('refuses to compare when nothing is verified', () => {
    const c = compareQuoteToMarket(lookup, [bench({ verifiedAt: null })], DEFAULT_SETTINGS)
    expect(c.status).toBe('insufficient')
    expect(c.reasonKey).toBe('market_unverified')
  })
  it('refuses a sample below the settings minimum', () => {
    const c = compareQuoteToMarket(lookup, [bench({ sampleSize: 2 })], DEFAULT_SETTINGS)
    expect(c.status).toBe('insufficient')
  })
  it('refuses confidence below the settings minimum', () => {
    const c = compareQuoteToMarket(lookup, [bench({ confidence: 0.3 })], DEFAULT_SETTINGS)
    expect(c.status).toBe('insufficient')
  })
  it('compares the recommended price against a verified row', () => {
    const c = compareQuoteToMarket(lookup, [bench()], DEFAULT_SETTINGS)
    expect(c.status).toBe('verified')
    expect(c.min).toBe(4000)
    expect(c.max).toBe(15000)
    expect(c.position).toBe('within')
  })
})

describe('naming what a benchmark still needs', () => {
  const lookup = { market: 'EG' as const, service: 'logo' as const, segment: 'small' as const, price: 9000, currency: 'EGP' as const }

  it('names only the checked flag when everything else is in place', () => {
    expect(unmetRequirements(bench({ verifiedAt: null }), DEFAULT_SETTINGS)).toEqual(['verified'])
    const c = compareQuoteToMarket(lookup, [bench({ verifiedAt: null })], DEFAULT_SETTINGS)
    expect(c.unmet).toEqual(['verified'])
  })
  it('names the sample and the confidence when both are below the bar', () => {
    const c = compareQuoteToMarket(lookup, [bench({ sampleSize: 2, confidence: 0.1 })], DEFAULT_SETTINGS)
    expect(c.unmet).toEqual(['sample', 'confidence'])
  })
  it('names a missing source link', () => {
    expect(unmetRequirements(bench({ sourceUrl: '' }), DEFAULT_SETTINGS)).toEqual(['source'])
  })
  it('names prices that are out of order', () => {
    expect(unmetRequirements(bench({ minPrice: 9000, medianPrice: 5000 }), DEFAULT_SETTINGS)).toEqual(['prices'])
  })
  it('picks the closest candidate when several rows fail differently', () => {
    const far = bench({ id: 'far', verifiedAt: null, sampleSize: 1, confidence: 0.1, sourceUrl: '' })
    const near = bench({ id: 'near', verifiedAt: null })
    const c = compareQuoteToMarket(lookup, [far, near], DEFAULT_SETTINGS)
    expect(c.unmet).toEqual(['verified'])
  })
  it('says nothing about requirements when no benchmark matches at all', () => {
    const c = compareQuoteToMarket({ ...lookup, service: 'brand' }, [bench()], DEFAULT_SETTINGS)
    expect(c.reasonKey).toBe('market_no_match')
    expect(c.unmet).toBeUndefined()
  })
})
