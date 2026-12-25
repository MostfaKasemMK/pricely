import { describe, expect, it } from 'vitest'
import { parseCsv, readCsvRecords, toCsv } from './csv'
import type { Benchmark } from '../engine/types'

const header = 'country,currency,service,level,segment,min,median,max,source_url,collected_at,verified_at,sample_size,confidence,methodology'
const goodRow = 'EG,EGP,logo,mid,small,2000,3500,6000,https://example.com/survey,2026-12-01,2026-12-02,24,0.8,public survey'

describe('reading csv records', () => {
  it('keeps a comma inside a quoted field', () => {
    const records = readCsvRecords('a,b\n1,"x, y"')
    expect(records[1].cells).toEqual(['1', 'x, y'])
  })
  it('keeps a newline inside a quoted field and still counts lines', () => {
    const records = readCsvRecords('a,b\n1,"line one\nline two"\n2,z')
    expect(records[1].cells[1]).toBe('line one\nline two')
    expect(records[2].line).toBe(4)
  })
  it('reads doubled quotes as one quote', () => {
    expect(readCsvRecords('a\n"he said ""hi"""')[1].cells[0]).toBe('he said "hi"')
  })
  it('handles CRLF line endings', () => {
    expect(readCsvRecords('a,b\r\n1,2\r\n').map((r) => r.cells)).toEqual([['a', 'b'], ['1', '2']])
  })
  it('ignores a byte-order mark in front of the header', () => {
    expect(readCsvRecords('\uFEFFa,b\n1,2')[0].cells).toEqual(['a', 'b'])
  })
  it('skips blank lines', () => {
    expect(readCsvRecords('a\n\n1\n\n').map((r) => r.cells)).toEqual([['a'], ['1']])
  })
})

describe('importing market benchmarks', () => {
  it('imports a clean row', () => {
    const { rows, errors } = parseCsv(`${header}\n${goodRow}`)
    expect(errors).toEqual([])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ country: 'EG', currency: 'EGP', service: 'logo', minPrice: 2000, medianPrice: 3500, maxPrice: 6000, sampleSize: 24, confidence: 0.8 })
  })

  it('reads the columns by name, whatever their order', () => {
    const reordered = 'confidence,sample_size,max,median,min,source_url,segment,level,service,currency,country\n0.9,12,9000,5000,3000,https://example.com/x,any,senior,brand,EGP,EG'
    const { rows, errors } = parseCsv(reordered)
    expect(errors).toEqual([])
    expect(rows[0]).toMatchObject({ minPrice: 3000, medianPrice: 5000, maxPrice: 9000, sampleSize: 12, confidence: 0.9 })
  })

  it('reads thousands separators and Arabic-Indic digits', () => {
    const row = 'EG,EGP,logo,mid,small,"2,000","٣,٥٠٠",6000,https://example.com/survey,2026-12-01,,٢٤,0.8,notes'
    const { rows, errors } = parseCsv(`${header}\n${row}`)
    expect(errors).toEqual([])
    expect(rows[0]).toMatchObject({ minPrice: 2000, medianPrice: 3500, sampleSize: 24 })
  })

  it('keeps a quoted methodology with a comma and a newline', () => {
    const row = `${goodRow.replace('public survey', '"survey, 2026\nsecond line"')}`
    const { rows, errors } = parseCsv(`${header}\n${row}`)
    expect(errors).toEqual([])
    expect(rows[0].methodology).toBe('survey, 2026\nsecond line')
  })

  it('rejects a row whose prices do not line up, and says why', () => {
    const row = 'EG,EGP,logo,mid,small,9000,3500,6000,https://example.com/survey,2026-12-01,,24,0.8,notes'
    const { rows, errors } = parseCsv(`${header}\n${row}`)
    expect(rows).toHaveLength(0)
    expect(errors[0]).toMatchObject({ line: 2, message: 'prices' })
  })

  it('rejects an unreadable amount instead of importing it as zero', () => {
    const row = 'EG,EGP,logo,mid,small,abc,3500,6000,https://example.com/survey,2026-12-01,,24,0.8,notes'
    const { rows, errors } = parseCsv(`${header}\n${row}`)
    expect(rows).toHaveLength(0)
    expect(errors[0].message).toBe('prices')
  })

  it('rejects a missing source link, sample size and confidence out of range', () => {
    const row = 'EG,EGP,logo,mid,small,2000,3500,6000,not-a-link,2026-12-01,,0,1.4,notes'
    const { errors } = parseCsv(`${header}\n${row}`)
    expect(errors[0].message).toBe('sample_size, confidence, source_url')
  })

  it('reports the line a bad row started on, even after a multi-line row', () => {
    const multi = `${goodRow.replace('public survey', '"two\nlines"')}`
    const bad = 'XX,EGP,logo,mid,small,2000,3500,6000,https://example.com/b,2026-12-01,,5,0.5,n'
    const { rows, errors } = parseCsv(`${header}\n${multi}\n${bad}`)
    expect(rows).toHaveLength(1)
    expect(errors[0]).toMatchObject({ line: 4, message: 'country' })
  })

  it('refuses a file that is missing a required column', () => {
    const { rows, errors } = parseCsv('country,currency,service,min,median,max,source_url,sample_size\nEG,EGP,logo,1,2,3,https://x.example,4')
    expect(rows).toHaveLength(0)
    expect(errors[0].message).toBe('missing column: confidence')
  })

  it('counts an empty file as an error, not an empty import', () => {
    expect(parseCsv('   ').errors).toEqual([{ line: 0, message: 'empty' }])
  })

  it('round-trips through toCsv', () => {
    const { rows } = parseCsv(`${header}\n${goodRow}`)
    const text = toCsv(rows)
    const back = parseCsv(text)
    expect(back.errors).toEqual([])
    expect(back.rows[0]).toMatchObject({ minPrice: rows[0].minPrice, sourceUrl: rows[0].sourceUrl, methodology: rows[0].methodology })
  })

  it('survives a benchmark whose methodology holds a comma through export and import', () => {
    const source = parseCsv(`${header}\n${goodRow}`).rows[0] as Benchmark
    const withComma = { ...source, methodology: 'survey, reviewed' }
    const back = parseCsv(toCsv([withComma]))
    expect(back.errors).toEqual([])
    expect(back.rows[0].methodology).toBe('survey, reviewed')
  })
})
