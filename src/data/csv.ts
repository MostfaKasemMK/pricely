import { SERVICES } from '../engine/catalog'
import { parseLooseNumber } from '../engine/number'
import { uid } from './store'
import type { Benchmark, ClientType, Country, Currency, ExperienceLevel, ServiceId } from '../engine/types'

export const CSV_COLUMNS = [
  'country',
  'currency',
  'service',
  'level',
  'segment',
  'min',
  'median',
  'max',
  'source_url',
  'collected_at',
  'verified_at',
  'sample_size',
  'confidence',
  'methodology',
] as const

/** One parsed record plus the line it started on, so an error points at the right row. */
type CsvRecord = { line: number; cells: string[] }

/**
 * Read the whole file as records, not line by line: a quoted field may contain
 * commas and newlines, and a byte-order mark in front of the header is common in
 * exports from Excel and Google Sheets.
 */
export const readCsvRecords = (input: string): CsvRecord[] => {
  const text = input.replace(/^\uFEFF/, '')
  const records: CsvRecord[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let line = 1
  let recordLine = 1
  let started = false

  const endCell = () => {
    cells.push(cell.trim())
    cell = ''
  }
  const endRecord = () => {
    endCell()
    if (cells.some((value) => value.length > 0)) records.push({ line: recordLine, cells })
    cells = []
    started = false
  }

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (!started && char !== '\n' && char !== '\r') {
      recordLine = line
      started = true
    }
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"'
        i += 1
      } else quoted = !quoted
    } else if (char === ',' && !quoted) {
      endCell()
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      endRecord()
      line += 1
    } else {
      if (char === '\n') line += 1
      cell += char
    }
  }
  if (started || cell.length > 0 || cells.length > 0) endRecord()
  return records
}

export function parseCsv(text: string): { rows: Benchmark[]; errors: { line: number; message: string }[] } {
  const errors: { line: number; message: string }[] = []
  const rows: Benchmark[] = []
  const records = readCsvRecords(text)
  if (records.length === 0) return { rows, errors: [{ line: 0, message: 'empty' }] }
  const header = records[0].cells.map((h) => h.toLowerCase())
  const index = (name: string): number => header.indexOf(name)
  const required = ['country', 'currency', 'service', 'min', 'median', 'max', 'source_url', 'sample_size', 'confidence']
  for (const key of required) {
    if (index(key) === -1) errors.push({ line: 1, message: `missing column: ${key}` })
  }
  if (errors.length > 0) return { rows, errors }

  for (let i = 1; i < records.length; i += 1) {
    const cells = records[i].cells
    const get = (name: string): string => {
      const at = index(name)
      return at === -1 ? '' : (cells[at] ?? '')
    }
    const now = new Date().toISOString()
    const country = get('country').toUpperCase() as Country
    const currency = get('currency').toUpperCase() as Currency
    const service = get('service').toLowerCase() as ServiceId
    const level = (get('level').toLowerCase() || 'any') as ExperienceLevel | 'any'
    const segment = (get('segment').toLowerCase() || 'any') as ClientType | 'any'
    // Amounts arrive from spreadsheets as "1,200" or "١٢٠٠"; read them the same
    // way the app reads a typed amount, and treat anything unreadable as missing.
    const num = (name: string): number => parseLooseNumber(get(name)) ?? Number.NaN
    const min = num('min')
    const median = num('median')
    const max = num('max')
    const sampleSize = num('sample_size')
    const confidence = num('confidence')
    const problems: string[] = []
    if (!['EG', 'SA'].includes(country)) problems.push('country')
    if (!['EGP', 'SAR'].includes(currency)) problems.push('currency')
    if (!SERVICES.some((s) => s.id === service)) problems.push('service')
    if (!['junior', 'mid', 'senior', 'expert', 'any'].includes(level)) problems.push('level')
    if (!['startup', 'small', 'medium', 'enterprise', 'any'].includes(segment)) problems.push('segment')
    if (!(min > 0 && median >= min && max >= median)) problems.push('prices')
    if (!(sampleSize > 0)) problems.push('sample_size')
    if (!(confidence >= 0 && confidence <= 1)) problems.push('confidence')
    if (!/^https?:\/\//.test(get('source_url'))) problems.push('source_url')
    if (problems.length > 0) {
      errors.push({ line: records[i].line, message: problems.join(', ') })
      continue
    }
    rows.push({
      id: uid('bm'),
      city: '',
      model: 'any' as const,
      sourceType: 'public' as const,
      country,
      currency,
      service,
      level,
      segment,
      minPrice: min,
      medianPrice: median,
      maxPrice: max,
      sourceUrl: get('source_url'),
      collectedAt: get('collected_at') || now.slice(0, 10),
      verifiedAt: get('verified_at') || null,
      sampleSize,
      confidence,
      methodology: get('methodology'),
      createdAt: now,
      updatedAt: now,
    })
  }
  return { rows, errors }
}

export function toCsv(benchmarks: Benchmark[]): string {
  const escape = (value: string | number | null): string => {
    const text = value === null ? '' : String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const lines = [CSV_COLUMNS.join(',')]
  for (const b of benchmarks) {
    lines.push(
      [
        b.country,
        b.currency,
        b.service,
        b.level,
        b.segment,
        b.minPrice,
        b.medianPrice,
        b.maxPrice,
        b.sourceUrl,
        b.collectedAt,
        b.verifiedAt ?? '',
        b.sampleSize,
        b.confidence,
        b.methodology,
      ]
        .map(escape)
        .join(','),
    )
  }
  return lines.join('\n')
}
