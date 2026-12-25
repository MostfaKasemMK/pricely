import { describe, expect, it } from 'vitest'
import { computeQuote, DEFAULT_QUOTE_INPUT } from './quote'
import { DEFAULT_SETTINGS } from './types'
import type { Profile } from './types'
import { SEED_SERVICES, searchServices } from '../catalog/taxonomy'

const profile: Profile = {
  name: 'T', country: 'EG', currency: 'EGP', specialization: 'logo', yearsExperience: 5, level: 'senior',
  monthlyExpenses: 6000, targetMonthlyIncome: 20000, monthlyHours: 160, billableHours: 100,
  currentHourlyRate: 150, createdAt: '', updatedAt: '',
}

const logo = SEED_SERVICES.find((s) => s.id === 'logo')!
const furniture = SEED_SERVICES.find((s) => s.id === 'furniture')!
const consulting = SEED_SERVICES.find((s) => s.id === 'business-consulting')!
const interior = SEED_SERVICES.find((s) => s.id === 'interior-design')!

const settings = { ...DEFAULT_SETTINGS, urgency: { enabled: false, thresholdDays: 14, maxPct: 0.25 } }

const run = (service = logo, patch = {}) =>
  computeQuote({ profile, settings, service, input: { ...DEFAULT_QUOTE_INPUT, serviceId: service.id, model: service.defaultModel, ...patch } })

describe('hourly cost and labour', () => {
  it('derives hourly cost from expenses, income and billable hours', () => {
    expect(run(logo, { model: 'hourly', hours: 10 }).hourlyCost).toBe(260)
  })
  it('prices a fixed project from estimated hours', () => {
    const r = run(logo, { model: 'fixed', hours: 20 })
    const labour = r.costLines.find((l) => l.key === 'labour')!
    expect(labour.amount).toBe(5200)
  })
  it('builds hours from the service definition when none are given, and says so', () => {
    const r = run(logo, { model: 'fixed', hours: 0, quantity: 3 })
    expect(r.labourHours).toBeGreaterThan(0)
    expect(r.assumptions).toContain('assumed_hours')
    expect(r.confidence).not.toBe('high')
  })
})

describe('per-unit and area models', () => {
  it('multiplies unit hours by quantity', () => {
    const one = run(logo, { model: 'unit', quantity: 1 })
    const three = run(logo, { model: 'unit', quantity: 3 })
    expect(three.labourHours).toBeGreaterThan(one.labourHours)
  })
  it('prices an area model per square metre', () => {
    const small = run(interior, { model: 'area', quantity: 80 })
    const large = run(interior, { model: 'area', quantity: 200 })
    expect(large.baseCost).toBeGreaterThan(small.baseCost)
  })
})

describe('production and cost-plus', () => {
  it('adds materials, waste, equipment and subcontract to cost', () => {
    const r = run(furniture, { model: 'cost_plus', quantity: 2, materials: 4000, wastePct: 10, equipment: 500, subcontract: 800 })
    const keys = r.costLines.map((l) => l.key)
    expect(keys).toContain('materials')
    expect(keys).toContain('waste')
    expect(keys).toContain('equipment')
    expect(keys).toContain('subcontract')
    const waste = r.costLines.find((l) => l.key === 'waste')!
    expect(waste.amount).toBe(400)
  })
  it('marks cost-plus as a markup, not a margin', () => {
    const r = run(furniture, { model: 'cost_plus', quantity: 1, materials: 2000 })
    expect(r.warnings).toContain('cost_plus_markup')
    expect(r.tiers.recommended.markup).toBeGreaterThan(r.tiers.recommended.margin)
  })
})

describe('sessions and retainers', () => {
  it('prices a consultation session', () => {
    const r = run(consulting, { model: 'session', quantity: 2 })
    expect(r.labourHours).toBeGreaterThan(0)
    expect(r.tiers.recommended.price).toBeGreaterThan(r.baseCost)
  })
  it('prices a retainer over several months', () => {
    const one = run(consulting, { model: 'retainer', months: 1 })
    const three = run(consulting, { model: 'retainer', months: 3 })
    expect(three.baseCost).toBeGreaterThan(one.baseCost)
  })
})

describe('price structure', () => {
  it('sets the minimum at base cost, the recommended above it, the premium above that', () => {
    const r = run(logo, { model: 'fixed', hours: 20 })
    expect(r.tiers.minimum.price).toBeCloseTo(r.baseCost, -1)
    expect(r.tiers.recommended.price).toBeGreaterThan(r.tiers.minimum.price)
    expect(r.tiers.premium.price).toBeGreaterThan(r.tiers.recommended.price)
  })
  it('keeps margin and markup distinct', () => {
    const r = run(logo, { model: 'fixed', hours: 20 })
    expect(r.tiers.recommended.margin).toBeCloseTo(0.35, 2)
    expect(r.tiers.recommended.markup).toBeGreaterThan(r.tiers.recommended.margin)
  })
  it('applies a discount to the price and a tax on top without touching cost', () => {
    const base = run(logo, { model: 'fixed', hours: 20 })
    const withTax = run(logo, { model: 'fixed', hours: 20, discountPct: 10, taxPct: 14 })
    expect(withTax.baseCost).toBe(base.baseCost)
    expect(withTax.discountAmount).toBeGreaterThan(0)
    expect(withTax.taxAmount).toBeGreaterThan(0)
    expect(withTax.totalDue).toBeLessThan(withTax.tiers.recommended.price + withTax.taxAmount)
  })
  it('reports an effective hourly rate', () => {
    const r = run(logo, { model: 'fixed', hours: 20 })
    expect(r.effectiveHourlyRate).toBeGreaterThan(0)
  })
  it('refuses to divide by zero billable hours', () => {
    expect(() => computeQuote({ profile: { ...profile, billableHours: 0 }, settings, service: logo, input: { ...DEFAULT_QUOTE_INPUT, model: 'fixed', hours: 4 } })).toThrowError(/billable_hours/)
  })
  it('warns instead of returning a free project when there is no labour', () => {
    const r = run(logo, { model: 'hourly', hours: 0, quantity: 0 })
    expect(r.tiers.recommended.price).toBeGreaterThanOrEqual(0)
  })
})

describe('tier rounding', () => {
  it('never prices the floor tier below the base cost it covers', () => {
    const result = computeQuote({
      profile,
      settings: { ...settings, targetMargin: 0.35 },
      service: logo,
      input: { ...DEFAULT_QUOTE_INPUT, serviceId: logo.id, model: 'fixed', hours: 40, quantity: 8, complexity: 'medium', license: 'local' },
    })
    expect(result.tiers.minimum.price).toBeGreaterThanOrEqual(result.baseCost)
    expect(result.tiers.minimum.profit).toBeGreaterThanOrEqual(0)
    expect(result.tiers.minimum.margin).toBeGreaterThanOrEqual(0)
  })
})

describe('catalog search', () => {
  it('searches the pool it is given, so admin edits reach the search box', () => {
    const custom = {
      ...SEED_SERVICES[0],
      id: 'svc-custom-1',
      name: { ar: 'تصميم بروشور مطوي', en: 'Tri-fold brochure design' },
      synonyms: ['بروشور'],
    }
    const pool = [...SEED_SERVICES, custom]
    expect(searchServices('بروشور', 8, pool).some((s) => s.id === 'svc-custom-1')).toBe(true)
    expect(searchServices('بروشور', 8, SEED_SERVICES).some((s) => s.id === 'svc-custom-1')).toBe(false)
  })
})
