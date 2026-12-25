import type { LocalState } from '../engine/types'

/**
 * Backup files: what goes out, and what is allowed back in.
 *
 * A restore replaces the user's live data, so an import must never accept a
 * file it cannot recognise. The marker lets us tell our own exports apart from
 * any other JSON, and the shape check keeps a stray file from wiping a real
 * one. Older exports (a plain state object with no marker) stay restorable.
 */

export const BACKUP_FORMAT = 'pricely-backup'
export const BACKUP_VERSION = 1

/** Every key a restore is allowed to write. Anything else in the file is ignored. */
export const STATE_KEYS = [
  'profile',
  'settings',
  'projects',
  'quotes',
  'clients',
  'expenses',
  'benchmarks',
  'audit',
  'feedback',
  'taxonomy',
] as const

export type BackupState = Pick<LocalState, (typeof STATE_KEYS)[number]>

export const backupFileName = (now = new Date()): string => `pricely-backup-${now.toISOString().slice(0, 10)}.json`

/** The exact text written to disk. State keys stay at the top level so older builds can still read it. */
export const exportBackup = (state: LocalState, now = new Date()): string =>
  JSON.stringify(
    {
      ...state,
      [BACKUP_FORMAT]: { version: BACKUP_VERSION, exportedAt: now.toISOString() },
    },
    null,
    2,
  )

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const KNOWN_ARRAYS = ['projects', 'quotes', 'clients', 'expenses', 'benchmarks', 'audit', 'feedback'] as const

export type BackupParse = { ok: true; state: Partial<BackupState>; exportedAt: string | null } | { ok: false; reason: 'unreadable' | 'unrecognised' }

/**
 * Read a backup file. Accepts this build's exports and plain older ones, and
 * refuses anything that does not carry a settings object plus the records a
 * backup is made of, so a wrong file can never silently empty the app.
 */
export const parseBackup = (text: string): BackupParse => {
  const body = text.replace(/^\uFEFF/, '').trim()
  if (!body) return { ok: false, reason: 'unreadable' }

  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    return { ok: false, reason: 'unreadable' }
  }

  if (!isObject(parsed)) return { ok: false, reason: 'unrecognised' }

  const marked = isObject(parsed[BACKUP_FORMAT])
  const hasSettings = isObject(parsed.settings)
  const hasRecords = KNOWN_ARRAYS.some((key) => Array.isArray(parsed[key]))

  // Either our own marked file, or a full plain state. A lone "settings" key is
  // not a backup: restoring it would wipe everything else.
  if (!hasSettings || !(marked || hasRecords)) return { ok: false, reason: 'unrecognised' }

  const state: Partial<BackupState> = {}
  for (const key of STATE_KEYS) {
    if (key in parsed) (state as Record<string, unknown>)[key] = parsed[key]
  }

  const marker = marked ? (parsed[BACKUP_FORMAT] as Record<string, unknown>) : null
  const exportedAt = marker && typeof marker.exportedAt === 'string' ? marker.exportedAt : null

  return { ok: true, state, exportedAt }
}

/** Apply a parsed backup over the live state. Missing keys keep what is there. */
export const applyBackup = <T extends LocalState>(state: T, incoming: Partial<BackupState>): T => ({
  ...state,
  ...incoming,
  settings: { ...state.settings, ...(incoming.settings ?? {}) },
})
