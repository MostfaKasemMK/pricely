import { describe, expect, it } from 'vitest'
import { advise, adviseQuote } from './advisor'
import { computePricing, suggestHours } from './pricing'
import { computeQuote, DEFAULT_QUOTE_INPUT } from './quote'
import { DEFAULT_SETTINGS } from './types'
import type { Profile, ProjectInput } from './types'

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

const run = (patch: Partial<ProjectInput> = {}, p: Partial<Profile> = {}) => {
  const profileArg = { ...profile, ...p }
  const projectArg = { ...project, ...patch }
  const result = computePricing({ profile: profileArg, settings: DEFAULT_SETTINGS, project: projectArg })
  return advise({ profile: profileArg, settings: DEFAULT_SETTINGS, project: projectArg, result, market: null })
}

describe('rule-based advisor', () => {
  it('flags a missing hour estimate', () => {
    const advice = run({ hours: 0 })
    expect(advice.checks.map((c) => c.key)).toContain('adv_no_hours')
  })
  it('flags hours far from the deterministic estimate', () => {
    const estimate = suggestHours(project, profile, DEFAULT_SETTINGS)
    const advice = run({ hours: estimate * 3 })
    expect(advice.checks.map((c) => c.key)).toContain('adv_hours_far_from_estimate')
  })
  it('flags a deadline the working hours cannot carry', () => {
    const advice = run({ deadlineDays: 1 })
    expect(advice.checks.map((c) => c.key)).toContain('adv_deadline_tight')
  })
  it('notes missing direct expenses', () => {
    const advice = run({ expenses: 0 })
    expect(advice.checks.map((c) => c.key)).toContain('adv_no_expenses')
  })
  it('notes extra revision rounds and rush fees', () => {
    const advice = run({ revisions: 4, deadlineDays: 2 })
    const keys = advice.checks.map((c) => c.key)
    expect(keys).toContain('adv_extra_revisions')
    expect(keys).toContain('adv_rush_applied')
  })
  it('says all clear when the inputs are sane', () => {
    const estimate = suggestHours(project, profile, DEFAULT_SETTINGS)
    const advice = run({ hours: estimate, deadlineDays: 60, revisions: 2, expenses: 400 })
    expect(advice.checks.map((c) => c.key)).toContain('adv_all_clear')
  })
  it('suggests add-ons per service without inventing prices', () => {
    const advice = run()
    expect(advice.addOns.length).toBeGreaterThan(0)
    for (const addOn of advice.addOns) expect(addOn.startsWith('addon.')).toBe(true)
  })
  it('carries the real numbers for the communication script', () => {
    const advice = run()
    const result = computePricing({ profile, settings: DEFAULT_SETTINGS, project })
    expect(advice.facts.price).toBe(result.tiers.professional.price)
    expect(advice.facts.hours).toBe(result.totalHours)
    expect(advice.facts.currency).toBe('EGP')
  })
  it('is deterministic', () => {
    expect(run()).toEqual(run())
  })
})

describe('quote advisor', () => {
  const input = { ...DEFAULT_QUOTE_INPUT, serviceId: 'logo', hours: 18, revisions: 4, license: 'global' as const, expenses: 0 }
  const service = { id: 'logo', name: { en: 'Logo design', ar: 'تصميم لوجو' }, categoryId: 'creative' } as never
  const result = computeQuote({ profile, settings: DEFAULT_SETTINGS, service, input })

  it('only speaks about facts the quote engine produced', () => {
    const advice = adviseQuote({ profile, settings: DEFAULT_SETTINGS, input, result, market: null })
    const keys = advice.checks.map((c) => c.key)
    expect(keys).toContain('adv_no_expenses')
    expect(keys).toContain('adv_extra_revisions')
    expect(keys).toContain('adv_wide_licence')
    expect(keys).not.toContain('adv_hours_far_from_estimate')
    expect(keys).not.toContain('adv_deadline_tight')
    expect(advice.facts.price).toBe(result.tiers.recommended.price)
  })
  it('says the market is missing when the comparison is insufficient', () => {
    const advice = adviseQuote({
      profile,
      settings: DEFAULT_SETTINGS,
      input,
      result,
      market: { status: 'insufficient', reasonKey: 'market_empty', benchmarks: [], min: 0, median: 0, max: 0, position: null, percentile: null, currency: 'EGP' },
    })
    expect(advice.checks.map((c) => c.key)).toContain('adv_no_market')
  })
})
