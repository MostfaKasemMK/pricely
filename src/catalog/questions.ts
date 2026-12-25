import type { PricingModel, QuestionSetId } from './taxonomy'
import type { QuoteInput } from '../engine/quote'

export type FieldId =
  | 'hours'
  | 'days'
  | 'months'
  | 'quantity'
  | 'complexity'
  | 'revisions'
  | 'license'
  | 'materials'
  | 'wastePct'
  | 'equipment'
  | 'subcontract'
  | 'travel'
  | 'expenses'
  | 'riskPct'
  | 'deadlineDays'
  | 'taxPct'
  | 'discountPct'
  | 'notes'

export interface QuestionField {
  id: FieldId
  level: 1 | 2 | 3
  kind: 'number' | 'select' | 'text'
  unit?: 'hours' | 'days' | 'months' | 'units' | 'area' | 'sessions' | 'percent' | 'money'
  options?: string[]
  step?: number
  max?: number
}

/** Level 1 — the minimum needed for a useful estimate, chosen by pricing model. */
const ESSENTIAL: Record<PricingModel, FieldId[]> = {
  hourly: ['hours'],
  daily: ['days'],
  fixed: ['hours', 'quantity'],
  unit: ['quantity'],
  quantity: ['quantity'],
  area: ['quantity'],
  session: ['quantity'],
  retainer: ['months'],
  cost_plus: ['quantity', 'materials'],
  custom: ['hours', 'expenses'],
}

const LEVEL2: Record<QuestionSetId, FieldId[]> = {
  creative: ['complexity', 'revisions', 'license'],
  tech: ['complexity', 'revisions', 'license'],
  production: ['complexity', 'materials', 'wastePct', 'equipment'],
  engineering: ['complexity', 'revisions', 'license', 'travel'],
  consulting: ['complexity', 'revisions', 'license'],
}

const LEVEL3: FieldId[] = ['expenses', 'subcontract', 'travel', 'riskPct', 'deadlineDays', 'taxPct', 'discountPct', 'notes']

export const FIELD_META: Record<FieldId, Omit<QuestionField, 'id' | 'level'>> = {
  hours: { kind: 'number', unit: 'hours', step: 0.5, max: 5000 },
  days: { kind: 'number', unit: 'days', step: 1, max: 400 },
  months: { kind: 'number', unit: 'months', step: 1, max: 60 },
  quantity: { kind: 'number', unit: 'units', step: 1, max: 100000 },
  complexity: { kind: 'select', options: ['simple', 'medium', 'complex'] },
  revisions: { kind: 'number', unit: 'units', step: 1, max: 40 },
  license: { kind: 'select', options: ['personal', 'local', 'regional', 'global', 'exclusive'] },
  materials: { kind: 'number', unit: 'money', step: 50 },
  wastePct: { kind: 'number', unit: 'percent', step: 1, max: 50 },
  equipment: { kind: 'number', unit: 'money', step: 50 },
  subcontract: { kind: 'number', unit: 'money', step: 50 },
  travel: { kind: 'number', unit: 'money', step: 50 },
  expenses: { kind: 'number', unit: 'money', step: 50 },
  riskPct: { kind: 'number', unit: 'percent', step: 1, max: 50 },
  deadlineDays: { kind: 'number', unit: 'days', step: 1, max: 400 },
  taxPct: { kind: 'number', unit: 'percent', step: 1, max: 50 },
  discountPct: { kind: 'number', unit: 'percent', step: 1, max: 90 },
  notes: { kind: 'text' },
}

export function fieldsFor(model: PricingModel, set: QuestionSetId): { level1: FieldId[]; level2: FieldId[]; level3: FieldId[] } {
  const level1 = ESSENTIAL[model] ?? ['hours']
  const level2 = (LEVEL2[set] ?? LEVEL2.creative).filter((id) => !level1.includes(id))
  const level3 = LEVEL3.filter((id) => !level1.includes(id) && !level2.includes(id))
  return { level1, level2, level3 }
}

export const defaultFor = (id: FieldId): QuoteInput[keyof QuoteInput] => {
  switch (id) {
    case 'complexity':
      return 'medium'
    case 'license':
      return 'personal'
    case 'revisions':
      return 2
    case 'deadlineDays':
      return 30
    case 'months':
      return 1
    case 'quantity':
      return 1
    case 'notes':
      return ''
    default:
      return 0
  }
}
