import { describe, expect, it } from 'vitest'
import { analyseWorth, clamp, computeHourlyCost, computePricing, convertAmount, roundPrice, suggestHours } from './pricing'
import { DEFAULT_SETTINGS } from './types'
import type { PricingSettings, Profile, ProjectInput } from './types'

const profile: Profile = {
  name: 'Test',
  country: 'EG',
  currency: 'EGP',
  specialization: 'logo',
  yearsExperience: 6,
  level: 'senior',
  monthlyExpenses: 6000,
  targetMonthlyIncome: 20000,
  monthlyHours: 160,
  billableHours: 100,
  currentHourlyRate: 150,
  createdAt: '',
  updatedAt: '',
}

const settings: PricingSettings = {
  ...DEFAULT_SETTINGS,
  urgency: { enabled: false, thresholdDays: 14, maxPct: 0.25 },
  licenseMultipliers: { personal: 1, local: 1.1, regional: 1.2, global: 1.4, exclusive: 1.75 },
}

const project: ProjectInput = {
  service: 'logo',
  title: 'Logo',
  clientName: 'Acme',
  clientType: 'small',
  hours: 20,
  hoursSource: 'user',
  deliverables: 3,
  complexity: 'medium',
  research: 'none',
  revisions: 2,
  deadlineDays: 30,
  license: 'personal',
  expenses: 500,
  extras: {},
  clientCountry: 'EG',
  targetMarket: 'EG',
  segment: 'small',
  international: false,
  currency: 'EGP',
  notes: '',
}

const run = (patch: Partial<ProjectInput> = {}, s: Partial<PricingSettings> = {}) =>
  computePricing({ profile, settings: { ...settings, ...s }, project: { ...project, ...patch } })

describe('hourly cost', () => {
  it('divides expenses plus target income by billable hours', () => {
    expect(computeHourlyCost(profile)).toBe(260)
  })
  it('refuses to divide by zero billable hours', () => {
    expect(() => computeHourlyCost({ ...profile, billableHours: 0 })).toThrowError(/billable_hours/)
  })
})

describe('base cost', () => {
  it('adds labour, direct expenses and overhead without double counting', () => {
    const r = run()
    expect(r.laborCost).toBe(5200) // 20h * 260
    expect(r.overhead).toBe(0)
    expect(r.baseCost).toBe(5700)
  })
  it('charges overhead only on labour when configured', () => {
    const r = run({}, { overheadPct: 0.1 })
    expect(r.overhead).toBe(520)
    expect(r.baseCost).toBe(6220)
  })
})

describe('margin is not markup', () => {
  it('prices from a margin, not a markup', () => {
    const r = run()
    const expected = 5700 / (1 - 0.35)
    expect(Math.abs(r.tiers.professional.price - expected)).toBeLessThanOrEqual(5)
    expect(r.tiers.professional.margin).toBeCloseTo(0.35, 1)
    expect(r.tiers.professional.markup).toBeCloseTo(0.538, 2)
    expect(r.tiers.professional.markup).not.toBeCloseTo(r.tiers.professional.margin, 2)
  })
  it('clamps an impossible margin and warns', () => {
    const r = run({}, { targetMargin: 1 })
    expect(r.warnings).toContain('warn_margin_clamped')
    expect(r.tiers.professional.price).toBeGreaterThan(0)
    expect(Number.isFinite(r.tiers.professional.price)).toBe(true)
  })
})

describe('revisions are counted once and only beyond the included rounds', () => {
  it('adds nothing inside the included rounds', () => {
    const r = run({ revisions: 1 })
    expect(r.extraRevisionRounds).toBe(0)
    expect(r.revisionHours).toBe(0)
  })
  it('adds hours for extra rounds', () => {
    const r = run({ revisions: 4 })
    expect(r.extraRevisionRounds).toBe(2)
    expect(r.revisionHours).toBe(3)
    expect(r.totalHours).toBe(23)
    expect(r.laborCost).toBe(5980)
  })
})

describe('licence and urgency are independent and applied once', () => {
  it('multiplies by the licence factor exactly once', () => {
    const base = run({ license: 'personal' }).tiers.professional.price
    const global = run({ license: 'global' }).tiers.professional.price
    expect(Math.abs(global - base * 1.4)).toBeLessThanOrEqual(10)
  })
  it('charges no rush fee far from the deadline', () => {
    const r = run({}, { urgency: { enabled: true, thresholdDays: 14, maxPct: 0.25 } })
    expect(r.urgencyPct).toBe(0)
  })
  it('charges the full rush fee at zero days and scales down', () => {
    const zero = run({ deadlineDays: 0 }, { urgency: { enabled: true, thresholdDays: 14, maxPct: 0.25 } })
    const half = run({ deadlineDays: 7 }, { urgency: { enabled: true, thresholdDays: 14, maxPct: 0.25 } })
    expect(zero.urgencyPct).toBe(0.25)
    expect(half.urgencyPct).toBe(0.13)
  })
  it('combines licence and urgency without compounding either twice', () => {
    const plain = run({ license: 'personal', deadlineDays: 30 }, { urgency: { enabled: true, thresholdDays: 14, maxPct: 0.25 } })
    const both = run({ license: 'global', deadlineDays: 0 }, { urgency: { enabled: true, thresholdDays: 14, maxPct: 0.25 } })
    expect(Math.abs(both.tiers.professional.price - plain.tiers.professional.price * 1.4 * 1.25)).toBeLessThanOrEqual(15)
  })
})

describe('three tiers', () => {
  it('orders minimum below professional below premium', () => {
    const r = run()
    expect(r.tiers.minimum.price).toBeLessThan(r.tiers.professional.price)
    expect(r.tiers.professional.price).toBeLessThan(r.tiers.premium.price)
  })
  it('builds premium from the configured multiplier', () => {
    const r = run()
    expect(Math.abs(r.tiers.premium.price - r.tiers.professional.price * 1.35)).toBeLessThanOrEqual(10)
  })
  it('keeps every tier above base cost', () => {
    const r = run()
    for (const tier of Object.values(r.tiers)) expect(tier.price).toBeGreaterThan(r.baseCost)
  })
})

describe('guards', () => {
  it('warns when billable hours exceed monthly hours', () => {
    const r = computePricing({ profile: { ...profile, billableHours: 200 }, settings, project })
    expect(r.warnings).toContain('warn_billable_exceeds_monthly')
  })
  it('warns on zero hours instead of producing a free project', () => {
    const r = run({ hours: 0 })
    expect(r.warnings).toContain('warn_zero_hours')
    expect(r.tiers.professional.price).toBeGreaterThan(0)
  })
  it('never returns a negative price', () => {
    const r = run({ expenses: -500, hours: -3 })
    expect(r.tiers.minimum.price).toBeGreaterThanOrEqual(0)
  })
})

describe('hours estimate', () => {
  it('is deterministic and scales with complexity', () => {
    const simple = suggestHours({ ...project, complexity: 'simple' }, profile, settings)
    const medium = suggestHours({ ...project, complexity: 'medium' }, profile, settings)
    const complex = suggestHours({ ...project, complexity: 'complex' }, profile, settings)
    expect(simple).toBeLessThan(medium)
    expect(medium).toBeLessThan(complex)
    expect(suggestHours({ ...project, complexity: 'medium' }, profile, settings)).toBe(medium)
  })
})

describe('worth analysis', () => {
  it('compares the current rate with the sustainable rate', () => {
    const w = analyseWorth(profile)
    expect(w.sustainableHourly).toBe(260)
    expect(w.breakEvenHourly).toBe(60)
    expect(w.currentHourly).toBe(150)
    expect(w.insights).toContain('worth_below_sustainable')
    expect(w.requiredBillableHours).toBeCloseTo(173.33, 1)
  })
})

describe('rounding and conversion', () => {
  it('rounds prices to the nearest five units', () => {
    expect(roundPrice(6823.5)).toBe(6825)
    expect(roundPrice(0)).toBe(0)
  })
  it('converts only with a rate the designer supplied', () => {
    expect(convertAmount(1000, 'EGP', 'SAR', null)).toBeNull()
    expect(convertAmount(1000, 'EGP', 'SAR', 0.076)).toBe(76)
    expect(convertAmount(76, 'SAR', 'EGP', 0.076)).toBeCloseTo(1000, 3)
    expect(convertAmount(500, 'EGP', 'EGP', null)).toBe(500)
  })
  it('clamps values', () => {
    expect(clamp(5, 0, 1)).toBe(1)
  })
})
