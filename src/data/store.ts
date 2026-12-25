import { DEFAULT_SETTINGS } from '../engine/types'
import type { AppSettings, LocalState, Profile } from '../engine/types'

const DB_NAME = 'pricely'
const DB_VERSION = 1
const STORE = 'state'
const KEY = 'app'

export const DEFAULT_APP_SETTINGS: AppSettings = {
  ...DEFAULT_SETTINGS,
  lang: 'ar',
  adminPinHash: null,
  fx: { pair: 'EGP-SAR', rate: null },
  onboardingDone: false,
}

export const emptyState = (): LocalState => ({
  profile: null,
  settings: { ...DEFAULT_APP_SETTINGS },
  projects: [],
  quotes: [],
  clients: [],
  expenses: [],
  taxonomy: null,
  benchmarks: [],
  audit: [],
  feedback: [],
})

export const uid = (prefix = 'id'): string =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

const hasIDB = (): boolean => {
  // Touching indexedDB can throw outright when the browser blocks storage
  // (private windows, cookies turned off), so the check itself is guarded.
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null
  } catch {
    return false
  }
}

/** Can this browser keep data at all? Asked before we promise to save anything. */
export const storageAvailable = (): boolean => {
  try {
    const probe = 'pricely:probe'
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    return true
  } catch {
    return hasIDB()
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const LS_KEY = 'pricely:state:v1'

function readLocal(): LocalState | null {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? (JSON.parse(raw) as LocalState) : null
  } catch {
    return null
  }
}

function writeLocal(state: LocalState): boolean {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export async function loadState(): Promise<LocalState> {
  const base = emptyState()
  if (!hasIDB()) {
    const local = readLocal()
    return local ? { ...base, ...local, settings: { ...base.settings, ...local.settings } } : base
  }
  try {
    const db = await openDB()
    const stored = await new Promise<LocalState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).get(KEY)
      req.onsuccess = () => resolve(req.result as LocalState | undefined)
      req.onerror = () => reject(req.error)
    })
    db.close()
    if (!stored) return base
    return { ...base, ...stored, settings: { ...base.settings, ...stored.settings } }
  } catch {
    const local = readLocal()
    return local ? { ...base, ...local, settings: { ...base.settings, ...local.settings } } : base
  }
}

/** Returns false when the browser refused to keep the data anywhere. */
export async function saveState(state: LocalState): Promise<boolean> {
  const localOk = writeLocal(state)
  if (!hasIDB()) return localOk
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(state, KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    return true
  } catch {
    return localOk
  }
}

export async function eraseState(): Promise<void> {
  try {
    localStorage.removeItem(LS_KEY)
  } catch {
    /* ignore */
  }
  if (!hasIDB()) return
  try {
    const db = await openDB()
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).delete(KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
    db.close()
  } catch {
    /* ignore */
  }
}

/** Local gate for the admin area. This is a device passcode, not server authentication. */
export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`pricely:${pin}`)
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  let hash = 0
  for (const byte of data) hash = (hash * 31 + byte) >>> 0
  return `fallback-${hash.toString(16)}`
}

export const newProfile = (patch: Partial<Profile> = {}): Profile => {
  const now = new Date().toISOString()
  return {
    name: '',
    country: 'EG',
    currency: 'EGP',
    specialization: 'logo',
    yearsExperience: 3,
    level: 'mid',
    monthlyExpenses: 0,
    targetMonthlyIncome: 0,
    monthlyHours: 160,
    billableHours: 80,
    currentHourlyRate: 0,
    createdAt: now,
    updatedAt: now,
    ...patch,
  }
}
