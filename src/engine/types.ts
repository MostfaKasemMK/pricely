import type { CategoryNode, PricingModel, ServiceNode } from '../catalog/taxonomy'
import type { QuoteInput, QuoteResult } from './quote'
export type Lang = 'ar' | 'en'
export type Country = 'EG' | 'SA'
export type Currency = 'EGP' | 'SAR' | 'AED' | 'USD' | 'EUR'
export type ExperienceLevel = 'junior' | 'mid' | 'senior' | 'expert'
export type ClientType = 'startup' | 'small' | 'medium' | 'enterprise'
export type Complexity = 'simple' | 'medium' | 'complex'
export type Research = 'none' | 'light' | 'standard' | 'deep'
export type License = 'personal' | 'local' | 'regional' | 'global' | 'exclusive'
export type ServiceId =
  | 'logo'
  | 'brand'
  | 'social'
  | 'packaging'
  | 'editorial'
  | 'uiux'
  | 'motion'
  | 'illustration'
  | 'campaign'
  | 'presentation'
  | 'custom'

export interface Profile {
  name: string
  country: Country
  currency: Currency
  specialization: ServiceId | ''
  yearsExperience: number
  level: ExperienceLevel
  monthlyExpenses: number
  targetMonthlyIncome: number
  monthlyHours: number
  billableHours: number
  currentHourlyRate: number
  createdAt: string
  updatedAt: string
}

export interface PricingSettings {
  targetMargin: number
  minimumMargin: number
  premiumMultiplier: number
  overheadPct: number
  includedRevisions: number
  revisionRoundHours: number
  urgency: { enabled: boolean; thresholdDays: number; maxPct: number }
  licenseMultipliers: Record<License, number>
  complexityHourFactor: Record<Complexity, number>
  researchHourFactor: Record<Research, number>
  levelHourFactor: Record<ExperienceLevel, number>
  minSampleSize: number
  minConfidence: number
  /** Days the quotation stays valid. 0 means the line is left off the document. */
  quoteValidityDays: number
  /** His own payment wording, printed on the quotation. Empty means left off. */
  paymentTerms: string
}

export const DEFAULT_SETTINGS: PricingSettings = {
  targetMargin: 0.35,
  minimumMargin: 0.15,
  premiumMultiplier: 1.35,
  overheadPct: 0,
  includedRevisions: 2,
  revisionRoundHours: 1.5,
  urgency: { enabled: true, thresholdDays: 14, maxPct: 0.25 },
  licenseMultipliers: { personal: 1, local: 1.1, regional: 1.2, global: 1.4, exclusive: 1.75 },
  complexityHourFactor: { simple: 0.75, medium: 1, complex: 1.5 },
  researchHourFactor: { none: 1, light: 1.05, standard: 1.15, deep: 1.3 },
  levelHourFactor: { junior: 1.3, mid: 1.1, senior: 1, expert: 0.9 },
  minSampleSize: 5,
  minConfidence: 0.5,
  quoteValidityDays: 0,
  paymentTerms: '',
}

export interface ProjectInput {
  service: ServiceId
  title: string
  clientName: string
  clientType: ClientType
  hours: number
  hoursSource: 'user' | 'estimate'
  deliverables: number
  complexity: Complexity
  research: Research
  revisions: number
  deadlineDays: number
  license: License
  expenses: number
  extras: Record<string, number>
  clientCountry: Country
  targetMarket: Country
  segment: ClientType
  international: boolean
  currency: Currency
  notes: string
}

export interface PriceTier {
  key: 'minimum' | 'professional' | 'premium'
  price: number
  profit: number
  margin: number
  markup: number
}

export interface BreakdownLine {
  key: string
  amount: number
  kind: 'derived' | 'cost' | 'subtotal' | 'price' | 'factor'
  meta?: Record<string, number>
}

export interface PricingResult {
  currency: Currency
  hourlyCost: number
  billableHours: number
  baseHours: number
  extraRevisionRounds: number
  revisionHours: number
  totalHours: number
  laborCost: number
  directExpenses: number
  overhead: number
  baseCost: number
  licenseMultiplier: number
  urgencyPct: number
  urgencyDays: number
  tiers: { minimum: PriceTier; professional: PriceTier; premium: PriceTier }
  breakdown: BreakdownLine[]
  warnings: string[]
}

export type BenchmarkSource = 'public' | 'survey' | 'own' | 'client' | 'other'

export interface Benchmark {
  id: string
  country: Country
  city: string
  model: PricingModel | 'any'
  sourceType: BenchmarkSource
  currency: Currency
  service: ServiceId
  level: ExperienceLevel | 'any'
  segment: ClientType | 'any'
  minPrice: number
  medianPrice: number
  maxPrice: number
  sourceUrl: string
  collectedAt: string
  verifiedAt: string | null
  sampleSize: number
  confidence: number
  methodology: string
  createdAt: string
  updatedAt: string
}

/** Which verification conditions a benchmark failed, so the screen can name them. */
export type UnmetRequirement = 'verified' | 'source' | 'sample' | 'confidence' | 'prices'

export interface MarketComparison {
  status: 'verified' | 'insufficient'
  reasonKey: string
  benchmarks: Benchmark[]
  min: number
  median: number
  max: number
  position: 'below' | 'within' | 'above' | null
  percentile: number | null
  currency: Currency
  /** Only set when a benchmark exists but did not qualify. */
  unmet?: UnmetRequirement[]
}

export type ProjectStatus = 'draft' | 'quoted' | 'accepted' | 'declined' | 'completed'

export interface ProjectRecord {
  id: string
  createdAt: string
  updatedAt: string
  input: ProjectInput
  profileSnapshot: Profile
  settingsSnapshot: PricingSettings
  result: PricingResult
  market: MarketComparison | null
  status: ProjectStatus
  quotedPrice: number | null
  acceptedPrice: number | null
  paidAmount: number | null
  actualHours: number | null
  demo: boolean
  quoteNumber: string
}

export interface AuditEntry {
  id: string
  at: string
  actor: string
  action: string
  target: string
  detail: string
}

export interface FeedbackEntry {
  id: string
  at: string
  message: string
  contact: string
}

export interface AppSettings extends PricingSettings {
  lang: Lang
  adminPinHash: string | null
  fx: { pair: 'EGP-SAR'; rate: number | null }
  fxRates?: Partial<Record<Currency, number | null>>
  /** Imported dictionaries. A language only becomes selectable when it covers every key. */
  customLanguages?: Record<string, { name: string; dir: 'rtl' | 'ltr'; dict: Record<string, string> }>
  /** Code of the imported dictionary used for the interface, when one is chosen. */
  dictLocale?: string
  onboardingDone: boolean
}

export interface Client {
  id: string
  name: string
  company: string
  email: string
  phone: string
  type: ClientType
  currency: Currency
  notes: string
  createdAt: string
  updatedAt: string
}

export type ExpenseCategory = 'software' | 'rent' | 'equipment' | 'marketing' | 'salary' | 'other'

export interface Expense {
  id: string
  label: string
  amount: number
  currency: Currency
  category: ExpenseCategory
  date: string
  recurring: boolean
  notes: string
  createdAt: string
}

export interface LocalState {
  profile: Profile | null
  settings: AppSettings
  projects: ProjectRecord[]
  quotes: QuoteProjectRecord[]
  clients: Client[]
  expenses: Expense[]
  benchmarks: Benchmark[]
  audit: AuditEntry[]
  feedback: FeedbackEntry[]
  taxonomy: { categories: CategoryNode[]; services: ServiceNode[] } | null
}

export interface QuoteLine {
  id: string
  description: string
  qty: number
  unitPrice: number
}

export interface QuoteProjectRecord {
  id: string
  createdAt: string
  updatedAt: string
  input: QuoteInput
  serviceName: { en: string; ar: string }
  categoryId: string
  result: QuoteResult
  profileSnapshot: Profile
  settingsSnapshot: PricingSettings
  items?: QuoteLine[]
  status: ProjectStatus
  quotedPrice: number | null
  acceptedPrice: number | null
  paidAmount: number | null
  actualHours: number | null
  demo: boolean
  quoteNumber: string
}
