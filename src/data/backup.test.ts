import { describe, expect, it } from 'vitest'
import { applyBackup, backupFileName, exportBackup, parseBackup } from './backup'
import { emptyState } from './store'
import type { LocalState } from '../engine/types'

const seeded = (): LocalState => {
  const base = emptyState()
  return {
    ...base,
    profile: { ...base.settings, id: 'p1', name: 'مصطفى', title: 'مصمم', currency: 'EGP' } as unknown as LocalState['profile'],
    projects: [{ id: 'pr1' } as unknown as LocalState['projects'][number]],
    quotes: [
      { id: 'q1', status: 'quoted', acceptedPrice: 9000 } as unknown as LocalState['quotes'][number],
      { id: 'q2', status: 'draft' } as unknown as LocalState['quotes'][number],
    ],
    clients: [{ id: 'c1', name: 'عميل' } as unknown as LocalState['clients'][number]],
    expenses: [{ id: 'e1', amount: 350 } as unknown as LocalState['expenses'][number]],
    benchmarks: [{ id: 'b1' } as unknown as LocalState['benchmarks'][number]],
  }
}

describe('backup export', () => {
  it('keeps every record and a version marker', () => {
    const state = seeded()
    const text = exportBackup(state, new Date('2026-12-25T10:00:00.000Z'))
    const parsed = JSON.parse(text)
    expect(parsed.quotes).toHaveLength(2)
    expect(parsed.clients).toHaveLength(1)
    expect(parsed.expenses).toHaveLength(1)
    expect(parsed.benchmarks).toHaveLength(1)
    expect(parsed.settings).toBeTruthy()
    expect(parsed['pricely-backup']).toEqual({ version: 1, exportedAt: '2026-12-25T10:00:00.000Z' })
  })

  it('names the file by date', () => {
    expect(backupFileName(new Date('2026-12-25T10:00:00.000Z'))).toBe('pricely-backup-2026-12-25.json')
  })

  it('round-trips through parse with nothing lost', () => {
    const state = seeded()
    const parsed = parseBackup(exportBackup(state))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const restored = applyBackup(emptyState(), parsed.state)
    expect(restored.quotes).toHaveLength(2)
    expect(restored.quotes[0].acceptedPrice).toBe(9000)
    expect(restored.clients[0].name).toBe('عميل')
    expect(restored.settings.targetMargin).toBe(state.settings.targetMargin)
  })
})

describe('backup import guards', () => {
  it('accepts an older plain-state backup with no marker', () => {
    const legacy = JSON.stringify({ settings: { lang: 'ar' }, quotes: [], clients: [] })
    const parsed = parseBackup(legacy)
    expect(parsed.ok).toBe(true)
  })

  it('accepts a file with a byte-order mark', () => {
    const text = `\uFEFF${JSON.stringify({ settings: {}, quotes: [] })}`
    expect(parseBackup(text).ok).toBe(true)
  })

  it('refuses settings-only JSON, which would wipe the records', () => {
    expect(parseBackup('{"settings":{}}')).toEqual({ ok: false, reason: 'unrecognised' })
  })

  it('refuses a JSON array or a bare value', () => {
    expect(parseBackup('[]').ok).toBe(false)
    expect(parseBackup('"hello"').ok).toBe(false)
    expect(parseBackup('null').ok).toBe(false)
  })

  it('refuses broken JSON and empty text', () => {
    expect(parseBackup('{oops')).toEqual({ ok: false, reason: 'unreadable' })
    expect(parseBackup('   ')).toEqual({ ok: false, reason: 'unreadable' })
  })

  it('ignores keys that are not part of a backup', () => {
    const parsed = parseBackup(JSON.stringify({ settings: {}, quotes: [], hacker: { drop: true } }))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect('hacker' in parsed.state).toBe(false)
  })

  it('keeps current settings a backup does not mention', () => {
    const live = seeded()
    const parsed = parseBackup(JSON.stringify({ settings: { lang: 'en' }, quotes: [] }))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const restored = applyBackup(live, parsed.state)
    expect(restored.settings.lang).toBe('en')
    expect(restored.settings.targetMargin).toBe(live.settings.targetMargin)
    expect(restored.quotes).toHaveLength(0)
    expect(restored.clients).toHaveLength(1)
  })
})
