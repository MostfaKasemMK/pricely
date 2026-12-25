import { serviceById } from './catalog'
import type {
  BreakdownLine,
  PricingResult,
  PricingSettings,
  PriceTier,
  Profile,
  ProjectInput,
} from './types'

export class EngineError extends Error {
  code: string
  constructor(code: string) {
    super(code)
    this.code = code
    this.name = 'EngineError'
  }
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

export const ROUND_TO = 5
export const roundPrice = (v: number): number => Math.round(v / ROUND_TO) * ROUND_TO
export const round2 = (v: number): number => Math.round(v * 100) / 100

/** Hourly cost = (monthly operating expenses + target monthly income) / billable hours */
export function computeHourlyCost(profile: Profile): number {
  const billable = num(profile.billableHours)
  if (billable <= 0) throw new EngineError('billable_hours')
  return (num(profile.monthlyExpenses) + num(profile.targetMonthlyIncome)) / billable
}

/**
 * Deterministic hours estimate. This is a planning estimate, never a price and never market data.
 * The designer confirms it before it is used in a calculation.
 */
export function suggestHours(project: ProjectInput, profile: Profile, settings: PricingSettings): number {
  const service = serviceById(project.service)
  const deliverables = clamp(Math.round(num(project.deliverables)), 1, 500)
  let hours = service.baseHours + service.hoursPerDeliverable * (deliverables - 1)
  for (const extra of service.extras) {
    const units = clamp(num(project.extras?.[extra.id] ?? extra.default), 0, extra.max)
    hours += extra.hoursPerUnit * units
  }
  hours *= settings.complexityHourFactor[project.complexity] ?? 1
  hours *= settings.researchHourFactor[project.research] ?? 1
  hours *= settings.levelHourFactor[profile.level] ?? 1
  return Math.max(0.5, Math.round(hours * 2) / 2)
}

export interface EngineArgs {
  profile: Profile
  settings: PricingSettings
  project: ProjectInput
}

export function computePricing({ profile, settings, project }: EngineArgs): PricingResult {
  const warnings: string[] = []
  const billableHours = num(profile.billableHours)
  if (billableHours <= 0) throw new EngineError('billable_hours')
  if (num(profile.monthlyHours) > 0 && billableHours > num(profile.monthlyHours)) {
    warnings.push('warn_billable_exceeds_monthly')
  }

  const targetMargin = clamp(num(settings.targetMargin), 0, 0.95)
  const minimumMargin = clamp(num(settings.minimumMargin), 0, 0.95)
  if (targetMargin !== num(settings.targetMargin) || minimumMargin !== num(settings.minimumMargin)) {
    warnings.push('warn_margin_clamped')
  }

  const hourlyCost = computeHourlyCost(profile)

  const baseHours = Math.max(0, num(project.hours))
  if (baseHours <= 0) warnings.push('warn_zero_hours')

  const included = Math.max(0, num(settings.includedRevisions))
  const extraRevisionRounds = Math.max(0, num(project.revisions) - included)
  const revisionHours = round2(extraRevisionRounds * Math.max(0, num(settings.revisionRoundHours)))

  const totalHours = round2(baseHours + revisionHours)
  const laborCost = round2(totalHours * hourlyCost)
  const directExpenses = Math.max(0, num(project.expenses))
  const overheadPct = clamp(num(settings.overheadPct), 0, 0.5)
  // Overhead is charged on labour only, and defaults to 0%, because monthly operating
  // expenses are already inside the hourly cost. Charging them twice would inflate every price.
  const overhead = round2(laborCost * overheadPct)
  const baseCost = round2(laborCost + directExpenses + overhead)

  const licenseMultiplier = Math.max(1, num(settings.licenseMultipliers?.[project.license] ?? 1))

  const urgencyDays = Math.max(0, num(project.deadlineDays))
  const urgencyCfg = settings.urgency ?? { enabled: false, thresholdDays: 0, maxPct: 0 }
  let urgencyPct = 0
  if (urgencyCfg.enabled && urgencyCfg.thresholdDays > 0 && urgencyDays < urgencyCfg.thresholdDays) {
    urgencyPct = clamp(num(urgencyCfg.maxPct) * (1 - urgencyDays / urgencyCfg.thresholdDays), 0, num(urgencyCfg.maxPct))
  }
  const marketFactor = licenseMultiplier * (1 + urgencyPct)

  const tierFor = (key: PriceTier['key'], rawPrice: number): PriceTier => {
    const price = roundPrice(rawPrice)
    const profit = round2(price - baseCost)
    return {
      key,
      price,
      profit,
      margin: price > 0 ? round2(profit / price) : 0,
      markup: baseCost > 0 ? round2(profit / baseCost) : 0,
    }
  }

  const minimum = tierFor('minimum', (baseCost / (1 - minimumMargin)) * marketFactor)
  const professional = tierFor('professional', (baseCost / (1 - targetMargin)) * marketFactor)
  const premiumMultiplier = Math.max(1, num(settings.premiumMultiplier))
  const premium = tierFor('premium', (baseCost / (1 - targetMargin)) * premiumMultiplier * marketFactor)

  if (directExpenses > laborCost * 3 && laborCost > 0) warnings.push('warn_expenses_dominate')

  const breakdown: BreakdownLine[] = [
    { key: 'hourly_cost', kind: 'derived', amount: round2(hourlyCost), meta: { expenses: num(profile.monthlyExpenses), income: num(profile.targetMonthlyIncome), billableHours } },
    { key: 'base_hours', kind: 'derived', amount: baseHours },
    { key: 'revision_hours', kind: 'cost', amount: revisionHours, meta: { rounds: extraRevisionRounds, perRound: num(settings.revisionRoundHours) } },
    { key: 'labor_cost', kind: 'cost', amount: laborCost, meta: { totalHours } },
    { key: 'direct_expenses', kind: 'cost', amount: round2(directExpenses) },
    { key: 'overhead', kind: 'cost', amount: overhead, meta: { pct: overheadPct } },
    { key: 'base_cost', kind: 'subtotal', amount: baseCost },
    { key: 'minimum_margin', kind: 'factor', amount: minimumMargin },
    { key: 'target_margin', kind: 'factor', amount: targetMargin },
    { key: 'premium_multiplier', kind: 'factor', amount: premiumMultiplier },
    { key: 'license_factor', kind: 'factor', amount: licenseMultiplier },
    { key: 'urgency_fee', kind: 'factor', amount: urgencyPct, meta: { days: urgencyDays, thresholdDays: num(urgencyCfg.thresholdDays) } },
    { key: 'price_minimum', kind: 'price', amount: minimum.price },
    { key: 'price_professional', kind: 'price', amount: professional.price },
    { key: 'price_premium', kind: 'price', amount: premium.price },
  ]

  return {
    currency: project.currency,
    hourlyCost: round2(hourlyCost),
    billableHours,
    baseHours,
    extraRevisionRounds,
    revisionHours,
    totalHours,
    laborCost,
    directExpenses: round2(directExpenses),
    overhead,
    baseCost,
    licenseMultiplier,
    urgencyPct: round2(urgencyPct),
    urgencyDays,
    tiers: { minimum, professional, premium },
    breakdown,
    warnings,
  }
}

export interface WorthAnalysis {
  breakEvenHourly: number
  sustainableHourly: number
  currentHourly: number
  requiredBillableHours: number
  availableBillableHours: number
  coverageRatio: number
  gapPerHour: number
  insights: string[]
}

/** Know Your Worth: compares the designer's current rate with the rate their own numbers require. */
export function analyseWorth(profile: Profile): WorthAnalysis {
  const billable = Math.max(0, num(profile.billableHours))
  const expenses = Math.max(0, num(profile.monthlyExpenses))
  const income = Math.max(0, num(profile.targetMonthlyIncome))
  const current = Math.max(0, num(profile.currentHourlyRate))
  const breakEvenHourly = billable > 0 ? expenses / billable : 0
  const sustainableHourly = billable > 0 ? (expenses + income) / billable : 0
  const requiredBillableHours = current > 0 ? (expenses + income) / current : 0
  const coverageRatio = expenses + income > 0 ? (current * billable) / (expenses + income) : 0
  const insights: string[] = []
  if (billable <= 0) insights.push('worth_no_billable_hours')
  if (current > 0 && current < breakEvenHourly) insights.push('worth_below_costs')
  else if (current > 0 && current < sustainableHourly) insights.push('worth_below_sustainable')
  else if (current > 0 && current >= sustainableHourly) insights.push('worth_on_target')
  if (current > 0 && requiredBillableHours > billable) insights.push('worth_hours_shortfall')
  if (expenses === 0) insights.push('worth_no_expenses')
  return {
    breakEvenHourly: round2(breakEvenHourly),
    sustainableHourly: round2(sustainableHourly),
    currentHourly: round2(current),
    requiredBillableHours: round2(requiredBillableHours),
    availableBillableHours: round2(billable),
    coverageRatio: round2(coverageRatio),
    gapPerHour: round2(sustainableHourly - current),
    insights,
  }
}

/** Converts between the two supported currencies using a rate the designer sets themselves. */
export function convertAmount(amount: number, from: string, to: string, rate: number | null): number | null {
  if (from === to) return amount
  if (!rate || rate <= 0) return null
  if (from === 'EGP' && to === 'SAR') return amount * rate
  if (from === 'SAR' && to === 'EGP') return amount / rate
  return null
}
