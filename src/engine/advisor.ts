import { serviceById } from './catalog'
import { suggestHours } from './pricing'
import type { MarketComparison, PricingResult, PricingSettings, Profile, ProjectInput, ServiceId } from './types'
import type { QuoteInput, QuoteResult } from './quote'

/**
 * Rule-based review of a calculation. Deterministic: no model, no market data,
 * no invented numbers. Every sentence is generated from the project's own inputs.
 */
export interface Advice {
  key: string
  vars?: Record<string, string | number>
  tone: 'info' | 'warn' | 'good'
}

export interface ScriptFacts {
  title: string
  service: string
  deliverables: number
  hours: number
  revisions: number
  days: number
  price: number
  currency: string
  licence: string
}

export interface AdvisorResult {
  checks: Advice[]
  addOns: string[]
  facts: ScriptFacts
}

const ADD_ONS: Record<string, string[]> = {
  logo: ['addon.brand_guidelines', 'addon.social_kit'],
  brand: ['addon.brand_guidelines', 'addon.presentation'],
  social: ['addon.templates', 'addon.motion'],
  packaging: ['addon.mockups', 'addon.brand_guidelines'],
  editorial: ['addon.cover', 'addon.illustration'],
  uiux: ['addon.design_system', 'addon.handoff'],
  motion: ['addon.storyboard', 'addon.sound'],
  illustration: ['addon.usage_rights', 'addon.social_kit'],
  campaign: ['addon.copywriting', 'addon.motion'],
  presentation: ['addon.templates', 'addon.illustration'],
  custom: ['addon.usage_rights'],
}

export interface AdviseArgs {
  profile: Profile
  settings: PricingSettings
  project: ProjectInput
  result: PricingResult
  market: MarketComparison | null
}

export function advise({ profile, settings, project, result, market }: AdviseArgs): AdvisorResult {
  const checks: Advice[] = []
  const estimate = suggestHours(project, profile, settings)

  if (result.baseHours <= 0) {
    checks.push({ key: 'adv_no_hours', tone: 'warn' })
  } else if (estimate > 0 && Math.abs(result.baseHours - estimate) / estimate > 0.4) {
    checks.push({
      key: 'adv_hours_far_from_estimate',
      tone: 'warn',
      vars: { hours: result.baseHours, estimate },
    })
  }

  if (project.deadlineDays > 0) {
    const perDay = profile.billableHours > 0 ? profile.billableHours / 30 : 0
    const capacity = Math.max(0.5, perDay) * project.deadlineDays
    if (result.totalHours > capacity) {
      checks.push({
        key: 'adv_deadline_tight',
        tone: 'warn',
        vars: { hours: result.totalHours, capacity: Math.round(capacity * 10) / 10, days: project.deadlineDays },
      })
    }
  }

  if (project.expenses === 0) {
    checks.push({ key: 'adv_no_expenses', tone: 'info' })
  }

  if (result.extraRevisionRounds > 0) {
    checks.push({
      key: 'adv_extra_revisions',
      tone: 'info',
      vars: { rounds: result.extraRevisionRounds, hours: result.revisionHours },
    })
  }

  if (result.urgencyPct > 0) {
    checks.push({ key: 'adv_rush_applied', tone: 'info', vars: { pct: Math.round(result.urgencyPct * 100) } })
  }

  if (project.license === 'global' || project.license === 'exclusive') {
    checks.push({ key: 'adv_wide_licence', tone: 'info', vars: { factor: result.licenseMultiplier } })
  }

  if (profile.monthlyHours > 0 && profile.billableHours / profile.monthlyHours < 0.4) {
    checks.push({
      key: 'adv_low_billable_share',
      tone: 'warn',
      vars: { share: Math.round((profile.billableHours / profile.monthlyHours) * 100) },
    })
  }

  if (market && market.status === 'insufficient') {
    checks.push({ key: 'adv_no_market', tone: 'info' })
  }

  if (checks.length === 0) {
    checks.push({ key: 'adv_all_clear', tone: 'good' })
  }

  const service = serviceById(project.service)
  const addOns = ADD_ONS[project.service] ?? ADD_ONS.custom

  return {
    checks,
    addOns,
    facts: {
      title: project.title || service.id,
      service: project.service,
      deliverables: project.deliverables,
      hours: result.totalHours,
      revisions: settings.includedRevisions,
      days: project.deadlineDays,
      price: result.tiers.professional.price,
      currency: result.currency,
      licence: project.license,
    },
  }
}

export interface AdviseQuoteArgs {
  profile: Profile
  settings: PricingSettings
  input: QuoteInput
  result: QuoteResult
  market: MarketComparison | null
}

/**
 * The same rule-based review for the quick quote path. It only speaks about facts the
 * quote engine actually produced: no borrowed estimates, no invented numbers.
 */
export function adviseQuote({ profile, settings, input, result, market }: AdviseQuoteArgs): AdvisorResult {
  const checks: Advice[] = []

  if (result.labourHours <= 0) {
    checks.push({ key: 'adv_no_hours', tone: 'warn' })
  }

  const directCosts =
    (Number(input.expenses) || 0) +
    (Number(input.materials) || 0) +
    (Number(input.equipment) || 0) +
    (Number(input.subcontract) || 0) +
    (Number(input.travel) || 0)
  if (directCosts === 0) {
    checks.push({ key: 'adv_no_expenses', tone: 'info' })
  }

  const extraRounds = Math.max(0, (Number(input.revisions) || 0) - (Number(settings.includedRevisions) || 0))
  if (extraRounds > 0) {
    checks.push({
      key: 'adv_extra_revisions',
      tone: 'info',
      vars: { rounds: extraRounds, hours: Math.round(extraRounds * (Number(settings.revisionRoundHours) || 0) * 10) / 10 },
    })
  }

  if (input.license === 'global' || input.license === 'exclusive') {
    checks.push({ key: 'adv_wide_licence', tone: 'info', vars: { factor: settings.licenseMultipliers[input.license] } })
  }

  if (profile.monthlyHours > 0 && profile.billableHours / profile.monthlyHours < 0.4) {
    checks.push({
      key: 'adv_low_billable_share',
      tone: 'warn',
      vars: { share: Math.round((profile.billableHours / profile.monthlyHours) * 100) },
    })
  }

  if (market && market.status === 'insufficient') {
    checks.push({ key: 'adv_no_market', tone: 'info' })
  }

  if (checks.length === 0) {
    checks.push({ key: 'adv_all_clear', tone: 'good' })
  }

  const service = serviceById(input.serviceId as ServiceId)
  const addOns = ADD_ONS[input.serviceId] ?? ADD_ONS.custom

  return {
    checks,
    addOns,
    facts: {
      title: input.title || service.id,
      service: input.serviceId,
      deliverables: input.quantity,
      hours: result.labourHours,
      revisions: input.revisions,
      days: input.deadlineDays,
      price: result.tiers.recommended.price,
      currency: result.currency,
      licence: input.license,
    },
  }
}
