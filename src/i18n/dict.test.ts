import { describe, expect, it } from 'vitest'
import { ar, en } from './dict'
import { BUILT_IN_LANGUAGES, coverage, coverageOf, isComplete, missingKeys, countForm, translateCount } from './index'

describe('dictionary completeness', () => {
  it('has the same keys in Arabic and English', () => {
    const enKeys = Object.keys(en).sort()
    const arKeys = Object.keys(ar).sort()
    expect(arKeys.filter((key) => !enKeys.includes(key))).toEqual([])
    expect(enKeys.filter((key) => !arKeys.includes(key))).toEqual([])
  })

  it('never shows an empty string for a key', () => {
    for (const [key, value] of Object.entries(en)) expect(value.length, key).toBeGreaterThan(0)
    for (const [key, value] of Object.entries(ar)) expect(value.length, key).toBeGreaterThan(0)
  })

  it('reports every built-in language as complete', () => {
    for (const language of BUILT_IN_LANGUAGES) {
      expect(isComplete(language.code as 'ar' | 'en'), language.code).toBe(true)
      expect(coverage(language.code as 'ar' | 'en')).toBe(1)
    }
  })

  it('refuses a partial translation and names the missing keys', () => {
    const partial: Record<string, string> = { 'nav.home': 'Accueil' }
    expect(coverageOf(partial)).toBeLessThan(0.995)
    expect(missingKeys(partial).length).toBeGreaterThan(0)
    expect(coverageOf({ ...en })).toBe(1)
  })
})

describe('count labels', () => {
  it('picks the Arabic noun form for 1, 2, 3-10 and 11+', () => {
    expect(countForm('ar', 1)).toBe('one')
    expect(countForm('ar', 2)).toBe('two')
    expect(countForm('ar', 4)).toBe('few')
    expect(countForm('ar', 10)).toBe('few')
    expect(countForm('ar', 11)).toBe('many')
    expect(countForm('ar', 103)).toBe('few')
    expect(countForm('en', 1)).toBe('one')
    expect(countForm('en', 2)).toBe('many')
  })

  it('reads correctly in both languages', () => {
    expect(translateCount('ar', 'projects.count', 1)).toBe('مشروع واحد')
    expect(translateCount('ar', 'projects.count', 2)).toBe('مشروعان')
    expect(translateCount('ar', 'projects.count', 4)).toBe('4 مشاريع')
    expect(translateCount('ar', 'projects.count', 11)).toBe('11 مشروع')
    expect(translateCount('ar', 'projects.count', 103)).toBe('103 مشاريع')
    expect(translateCount('ar', 'market.rows', 0)).toBe('0 مرجع')
    expect(translateCount('ar', 'market.rows', 3)).toBe('3 مراجع')
    expect(translateCount('en', 'projects.count', 1)).toBe('1 project')
    expect(translateCount('en', 'projects.count', 4)).toBe('4 projects')
  })
})
