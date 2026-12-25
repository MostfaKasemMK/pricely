import type { ClientType, Complexity, Currency, License, PricingSettings, Profile } from './types'
import type { PricingModel, ServiceNode } from '../catalog/taxonomy'

/**
 * Multi-model pricing engine. Deterministic: the same inputs always produce the
 * same numbers, every line is explainable, and nothing here reads market data.
 *
 * Minimum Sustainable Price = Base Cost (the floor, where the work stops losing money)
 * Recommended Price        = Base Cost / (1 - target margin)
 * Premium Price            = Recommended x premium factor
 *
 * Margin is profit / price. Markup is profit / cost. They are never mixed.
 */

export interface QuoteInput {
  serviceId: string
  model: PricingModel
  title: string
  clientName: string
  clientId?: string
  clientType: ClientType
  currency: Currency
  // Level 1 — essential
  quantity: number
  hours: number
  days: number
  months: number
  // Level 2 — relevant cost detail
  complexity: Complexity
  revisions: number
  license: License
  // Level 3 — advanced, optional
  materials: number
  equipment: number
  wastePct: number
  subcontract: number
  travel: number
  expenses: number
  riskPct: number
  deadlineDays: number
  taxPct: number
  discountPct: number
  notes: string
}

export interface CostLine {
  key: string
  amount: number
  kind: 'labour' | 'material' | 'overhead' | 'pass' | 'total'
}

export interface QuoteTier {
  key: 'minimum' | 'recommended' | 'premium'
  price: number
  profit: number
  margin: number
  markup: number
}

export interface QuoteResult {
  currency: Currency
  model: PricingModel
  hourlyCost: number
  billableHours: number
  labourHours: number
  effectiveHourlyRate: number
  costLines: CostLine[]
  baseCost: number
  tiers: { minimum: QuoteTier; recommended: QuoteTier; premium: QuoteTier }
  taxAmount: number
  discountAmount: number
  totalDue: number
  assumptions: string[]
  confidence: 'high' | 'medium' | 'low'
  warnings: string[]
}

const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))
const round = (v: number, digits = 2): number => {
  const factor = 10 ** digits
  return Math.round(v * factor) / factor
}
export const roundMoney = (v: number, mode: 'nearest' | 'up' = 'nearest'): number =>
  mode === 'up' ? Math.ceil(v / 5) * 5 : Math.round(v / 5) * 5

export const DEFAULT_QUOTE_INPUT: QuoteInput = {
  serviceId: '',
  model: 'fixed',
  title: '',
  clientName: '',
  clientId: undefined,
  clientType: 'small',
  currency: 'EGP',
  quantity: 1,
  hours: 0,
  days: 0,
  months: 1,
  complexity: 'medium',
  revisions: 2,
  license: 'personal',
  materials: 0,
  equipment: 0,
  wastePct: 0,
  subcontract: 0,
  travel: 0,
  expenses: 0,
  riskPct: 0,
  deadlineDays: 30,
  taxPct: 0,
  discountPct: 0,
  notes: '',
}

export interface QuoteArgs {
  profile: Profile
  settings: PricingSettings
  service: ServiceNode
  input: QuoteInput
}

export function computeQuote({ profile, settings, service, input }: QuoteArgs): QuoteResult {
  const billableHours = n(profile.billableHours)
  if (billableHours <= 0) throw new Error('billable_hours')
  const hourlyCost = (n(profile.monthlyExpenses) + n(profile.targetMonthlyIncome)) / billableHours

  const assumptions: string[] = []
  const warnings: string[] = []
  const complexityFactor = settings.complexityHourFactor[input.complexity] ?? 1

  // Hours per unit of work, from the service definition, adjusted by complexity.
  const unitHours = Math.max(0, n(service.hoursPerUnit)) * complexityFactor
  const baseHours = Math.max(0, n(service.baseHours)) * complexityFactor

  let labourHours = 0
  switch (input.model) {
    case 'hourly':
      labourHours = n(input.hours)
      if (labourHours <= 0) {
        labourHours = baseHours + unitHours * Math.max(1, n(input.quantity))
        assumptions.push('assumed_hours')
      }
      break
    case 'daily':
      labourHours = n(input.days) * 8
      if (labourHours <= 0) {
        labourHours = baseHours + unitHours * Math.max(1, n(input.quantity))
        assumptions.push('assumed_days')
      }
      break
    case 'session':
      labourHours = Math.max(1, n(input.quantity)) * (baseHours || 2)
      if (n(input.hours) > 0) labourHours = n(input.hours)
      break
    case 'retainer':
      labourHours = Math.max(1, n(input.months)) * (baseHours || 20)
      break
    case 'area':
      labourHours = Math.max(0, n(input.quantity)) * (unitHours || 0.3)
      if (labourHours <= 0) {
        labourHours = baseHours
        assumptions.push('assumed_area')
      }
      break
    case 'unit':
    case 'quantity':
    case 'cost_plus':
      labourHours = baseHours + unitHours * Math.max(0, n(input.quantity))
      break
    case 'custom':
      labourHours = n(input.hours)
      break
    case 'fixed':
    default:
      labourHours = n(input.hours)
      if (labourHours <= 0) {
        labourHours = baseHours + unitHours * Math.max(1, n(input.quantity))
        assumptions.push('assumed_hours')
      }
      break
  }

  const revisionHours = Math.max(0, n(input.revisions) - n(settings.includedRevisions)) * n(settings.revisionRoundHours)
  labourHours = round(labourHours + revisionHours, 2)

  const labourCost = round(labourHours * hourlyCost)
  const materials = Math.max(0, n(input.materials))
  const waste = round(materials * clamp(n(input.wastePct) / 100, 0, 0.5))
  const equipment = Math.max(0, n(input.equipment))
  const subcontract = Math.max(0, n(input.subcontract))
  const travel = Math.max(0, n(input.travel))
  const expenses = Math.max(0, n(input.expenses))
  const overheadPct = clamp(n(settings.overheadPct), 0, 0.5)
  const overhead = round(labourCost * overheadPct)

  const allLines: CostLine[] = [
    { key: 'labour', amount: labourCost, kind: 'labour' },
    { key: 'materials', amount: materials, kind: 'material' },
    { key: 'waste', amount: waste, kind: 'material' },
    { key: 'equipment', amount: equipment, kind: 'material' },
    { key: 'subcontract', amount: subcontract, kind: 'pass' },
    { key: 'travel', amount: travel, kind: 'pass' },
    { key: 'expenses', amount: expenses, kind: 'pass' },
    { key: 'overhead', amount: overhead, kind: 'overhead' },
  ]
  const costLines: CostLine[] = allLines.filter((line) => line.amount > 0)

  const rawCost = round(labourCost + materials + waste + equipment + subcontract + travel + expenses + overhead)
  const risk = round(rawCost * clamp(n(input.riskPct) / 100, 0, 0.5))
  if (risk > 0) costLines.push({ key: 'risk', amount: risk, kind: 'overhead' })
  const baseCost = round(rawCost + risk)
  costLines.push({ key: 'base_cost', amount: baseCost, kind: 'total' })

  // Rush fee is a price factor, never a cost.
  const urgency = settings.urgency
  let rushPct = 0
  if (urgency?.enabled && urgency.thresholdDays > 0 && n(input.deadlineDays) < urgency.thresholdDays) {
    rushPct = clamp(n(urgency.maxPct) * (1 - n(input.deadlineDays) / urgency.thresholdDays), 0, n(urgency.maxPct))
  }
  const licenseFactor = Math.max(1, n(settings.licenseMultipliers?.[input.license] ?? 1))
  const priceFactor = licenseFactor * (1 + rushPct)

  const targetMargin = clamp(n(settings.targetMargin), 0, 0.95)
  const premiumFactor = Math.max(1, n(settings.premiumMultiplier))

  const tier = (key: QuoteTier['key'], raw: number): QuoteTier => {
    // Never let rounding put a tier below the cost it is meant to cover.
    let price = roundMoney(raw)
    if (price < raw) price = roundMoney(raw, 'up')
    const profit = round(price - baseCost)
    return {
      key,
      price,
      profit,
      margin: price > 0 ? round(profit / price, 4) : 0,
      markup: baseCost > 0 ? round(profit / baseCost, 4) : 0,
    }
  }

  let recommendedRaw: number
  let minimumRaw: number
  let premiumRaw: number

  if (input.model === 'cost_plus') {
    // Cost-plus is a markup on cost, by definition. Shown as markup, never as margin.
    const markupPct = clamp(n(settings.targetMargin), 0, 2)
    minimumRaw = baseCost * priceFactor
    recommendedRaw = baseCost * (1 + markupPct) * priceFactor
    premiumRaw = recommendedRaw * premiumFactor
    warnings.push('cost_plus_markup')
  } else {
    minimumRaw = baseCost * priceFactor
    recommendedRaw = (baseCost / (1 - targetMargin)) * priceFactor
    premiumRaw = (baseCost / (1 - targetMargin)) * premiumFactor * priceFactor
  }

  const minimum = tier('minimum', minimumRaw)
  const recommended = tier('recommended', recommendedRaw)
  const premium = tier('premium', premiumRaw)

  const discountAmount = round((recommended.price * clamp(n(input.discountPct) / 100, 0, 0.9)))
  const taxAmount = round((recommended.price - discountAmount) * clamp(n(input.taxPct) / 100, 0, 0.5))
  const totalDue = round(recommended.price - discountAmount + taxAmount)

  if (n(input.hours) <= 0 && (input.model === 'hourly' || input.model === 'custom')) assumptions.push('no_hours')
  if (n(input.quantity) <= 0 && ['unit', 'quantity', 'area', 'session'].includes(input.model)) assumptions.push('no_quantity')
  if (materials === 0 && (input.model === 'cost_plus' || service.questionSet === 'production')) assumptions.push('no_materials')

  const confidence: QuoteResult['confidence'] =
    assumptions.length === 0 ? 'high' : assumptions.length <= 2 ? 'medium' : 'low'

  if (labourHours <= 0) warnings.push('no_labour')

  return {
    currency: input.currency,
    model: input.model,
    hourlyCost: round(hourlyCost),
    billableHours,
    labourHours,
    effectiveHourlyRate: labourHours > 0 ? round(recommended.price / labourHours) : 0,
    costLines,
    baseCost,
    tiers: { minimum, recommended, premium },
    taxAmount,
    discountAmount,
    totalDue,
    assumptions,
    confidence,
    warnings,
  }
}
