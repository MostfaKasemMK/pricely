import type { ClientType, Complexity, Country, Currency, ExperienceLevel, License, Research, ServiceId } from './types'

export interface ServiceExtra {
  id: string
  hoursPerUnit: number
  default: number
  max: number
}

export interface ServiceDef {
  id: ServiceId
  baseHours: number
  hoursPerDeliverable: number
  defaultDeliverables: number
  extras: ServiceExtra[]
}

export const SERVICES: ServiceDef[] = [
  { id: 'logo', baseHours: 6, hoursPerDeliverable: 1.5, defaultDeliverables: 3, extras: [{ id: 'variations', hoursPerUnit: 1.5, default: 2, max: 10 }, { id: 'guidelinePages', hoursPerUnit: 0.75, default: 0, max: 60 }] },
  { id: 'brand', baseHours: 20, hoursPerDeliverable: 2, defaultDeliverables: 6, extras: [{ id: 'guidelinePages', hoursPerUnit: 1, default: 12, max: 80 }, { id: 'applications', hoursPerUnit: 2, default: 3, max: 40 }] },
  { id: 'social', baseHours: 4, hoursPerDeliverable: 0.75, defaultDeliverables: 12, extras: [{ id: 'templates', hoursPerUnit: 1, default: 0, max: 30 }, { id: 'copywriting', hoursPerUnit: 0.5, default: 0, max: 60 }] },
  { id: 'packaging', baseHours: 8, hoursPerDeliverable: 3, defaultDeliverables: 2, extras: [{ id: 'dielines', hoursPerUnit: 2, default: 1, max: 20 }, { id: 'mockups', hoursPerUnit: 1.5, default: 2, max: 20 }] },
  { id: 'editorial', baseHours: 8, hoursPerDeliverable: 1.5, defaultDeliverables: 16, extras: [{ id: 'cover', hoursPerUnit: 3, default: 1, max: 4 }, { id: 'imageRetouch', hoursPerUnit: 0.5, default: 0, max: 100 }] },
  { id: 'uiux', baseHours: 12, hoursPerDeliverable: 3, defaultDeliverables: 8, extras: [{ id: 'flows', hoursPerUnit: 2, default: 2, max: 30 }, { id: 'designSystem', hoursPerUnit: 8, default: 0, max: 4 }] },
  { id: 'motion', baseHours: 6, hoursPerDeliverable: 1, defaultDeliverables: 20, extras: [{ id: 'storyboard', hoursPerUnit: 3, default: 1, max: 6 }, { id: 'soundDesign', hoursPerUnit: 2, default: 0, max: 4 }] },
  { id: 'illustration', baseHours: 5, hoursPerDeliverable: 2, defaultDeliverables: 3, extras: [{ id: 'detailedStyle', hoursPerUnit: 2, default: 0, max: 6 }] },
  { id: 'campaign', baseHours: 16, hoursPerDeliverable: 2.5, defaultDeliverables: 6, extras: [{ id: 'channels', hoursPerUnit: 3, default: 2, max: 12 }, { id: 'copywriting', hoursPerUnit: 4, default: 0, max: 4 }] },
  { id: 'presentation', baseHours: 5, hoursPerDeliverable: 0.5, defaultDeliverables: 20, extras: [{ id: 'charts', hoursPerUnit: 0.5, default: 0, max: 60 }] },
  { id: 'custom', baseHours: 8, hoursPerDeliverable: 2, defaultDeliverables: 2, extras: [] },
]

export const serviceById = (id: ServiceId): ServiceDef => SERVICES.find((s) => s.id === id) ?? SERVICES[SERVICES.length - 1]

export const COUNTRIES: { id: Country; currency: Currency }[] = [
  { id: 'EG', currency: 'EGP' },
  { id: 'SA', currency: 'SAR' },
]

export const CLIENT_TYPES: ClientType[] = ['startup', 'small', 'medium', 'enterprise']
export const COMPLEXITIES: Complexity[] = ['simple', 'medium', 'complex']
export const RESEARCH_LEVELS: Research[] = ['none', 'light', 'standard', 'deep']
export const LICENSES: License[] = ['personal', 'local', 'regional', 'global', 'exclusive']
export const LEVELS: ExperienceLevel[] = ['junior', 'mid', 'senior', 'expert']
