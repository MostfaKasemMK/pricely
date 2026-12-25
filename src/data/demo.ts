import type { PricingSettings, Profile, ProjectInput } from '../engine/types'
import { DEFAULT_SETTINGS } from '../engine/types'

/** Numbers for trying the calculator. They are an example scenario, not market research. */
export const DEMO_PROFILE: Profile = {
  name: 'Demo',
  country: 'EG',
  currency: 'EGP',
  specialization: 'brand',
  yearsExperience: 6,
  level: 'senior',
  monthlyExpenses: 8000,
  targetMonthlyIncome: 25000,
  monthlyHours: 176,
  billableHours: 90,
  currentHourlyRate: 200,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

export const demoProject = (currency: Profile['currency']): ProjectInput => ({
  service: 'logo',
  title: 'Nour Coffee — logo',
  clientName: 'Nour Coffee (demo)',
  clientType: 'small',
  hours: 18,
  hoursSource: 'user',
  deliverables: 3,
  complexity: 'medium',
  research: 'light',
  revisions: 3,
  deadlineDays: 21,
  license: 'local',
  expenses: 600,
  extras: { variations: 2, guidelinePages: 4 },
  clientCountry: 'EG',
  targetMarket: 'EG',
  segment: 'small',
  international: false,
  currency,
  notes: 'Demo scenario. Replace every number with your own.',
})

export const emptyProject = (currency: Profile['currency'], specialization: Profile['specialization']): ProjectInput => ({
  service: (specialization || 'logo') as ProjectInput['service'],
  title: '',
  clientName: '',
  clientType: 'small',
  hours: 0,
  hoursSource: 'user',
  deliverables: 1,
  complexity: 'medium',
  research: 'none',
  revisions: 2,
  deadlineDays: 30,
  license: 'personal',
  expenses: 0,
  extras: {},
  clientCountry: 'EG',
  targetMarket: 'EG',
  segment: 'small',
  international: false,
  currency,
  notes: '',
})

export const settingsWith = (patch: Partial<PricingSettings>): PricingSettings => ({ ...DEFAULT_SETTINGS, ...patch })
