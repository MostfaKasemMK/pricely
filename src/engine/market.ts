import type { Benchmark, ClientType, Country, Currency, MarketComparison, PricingResult, PricingSettings, ProjectInput, ServiceId, UnmetRequirement } from './types'

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

export const unmetRequirements = (b: Benchmark, settings: PricingSettings): UnmetRequirement[] => {
  const unmet: UnmetRequirement[] = []
  if (!b.verifiedAt) unmet.push('verified')
  if (!(b.sourceUrl && /^https?:\/\//.test(b.sourceUrl))) unmet.push('source')
  if (num(b.sampleSize) < num(settings.minSampleSize)) unmet.push('sample')
  if (num(b.confidence) < num(settings.minConfidence)) unmet.push('confidence')
  if (!(num(b.minPrice) > 0 && num(b.medianPrice) >= num(b.minPrice) && num(b.maxPrice) >= num(b.medianPrice))) unmet.push('prices')
  return unmet
}

export const isVerified = (b: Benchmark, settings: PricingSettings): boolean => unmetRequirements(b, settings).length === 0

const weightedMedian = (rows: Benchmark[]): number => {
  const sorted = [...rows].sort((a, b) => a.medianPrice - b.medianPrice)
  const total = sorted.reduce((sum, r) => sum + Math.max(1, num(r.sampleSize)), 0)
  let acc = 0
  for (const row of sorted) {
    acc += Math.max(1, num(row.sampleSize))
    if (acc >= total / 2) return row.medianPrice
  }
  return sorted[sorted.length - 1]?.medianPrice ?? 0
}

/**
 * Compares a calculation with stored benchmarks. Only verified rows count, and a calculation
 * that was saved keeps the comparison it was saved with, so new data never rewrites history.
 */
export interface MarketLookup {
  market: Country
  service: ServiceId
  segment: ClientType
  price: number
  currency: Currency
}

/**
 * The one comparison used by both pricing paths. Only verified rows count, and the
 * caller says which market, service and segment the price belongs to.
 */
export function comparePrice(
  lookup: MarketLookup,
  benchmarks: Benchmark[],
  settings: PricingSettings,
  level?: string,
): MarketComparison {
  const { currency } = lookup
  const sameMarket = benchmarks.filter(
    (b) => b.country === lookup.market && b.service === lookup.service && b.currency === currency,
  )
  const levelMatched = sameMarket.filter((b) => b.level === 'any' || !level || b.level === level)
  const segmentMatched = levelMatched.filter((b) => b.segment === 'any' || b.segment === lookup.segment)
  const verified = segmentMatched.filter((b) => isVerified(b, settings))

  if (verified.length === 0) {
    const reasonKey =
      benchmarks.length === 0
        ? 'market_empty'
        : sameMarket.length === 0
          ? 'market_no_match'
          : segmentMatched.length === 0
            ? 'market_no_match'
            : 'market_unverified'
    // Name the conditions the closest candidate actually fails, instead of
    // listing every condition as if none of them held.
    const candidates = segmentMatched.length > 0 ? segmentMatched : sameMarket
    const closest = candidates
      .map((b) => ({ b, unmet: unmetRequirements(b, settings) }))
      .sort((x, y) => x.unmet.length - y.unmet.length)[0]
    return {
      status: 'insufficient',
      reasonKey,
      benchmarks: [],
      min: 0,
      median: 0,
      max: 0,
      position: null,
      percentile: null,
      currency,
      unmet: closest ? closest.unmet : undefined,
    }
  }

  const min = Math.min(...verified.map((b) => num(b.minPrice)))
  const max = Math.max(...verified.map((b) => num(b.maxPrice)))
  const median = weightedMedian(verified)
  const price = lookup.price
  const position: MarketComparison['position'] = price < min ? 'below' : price > max ? 'above' : 'within'
  let percentile: number | null = null
  if (median > min && price <= median) percentile = Math.round((50 * (price - min)) / (median - min))
  else if (max > median && price > median) percentile = Math.round(50 + (50 * (price - median)) / (max - median))
  else if (price <= min) percentile = 0
  else percentile = 100

  return {
    status: 'verified',
    reasonKey: 'market_verified',
    benchmarks: verified,
    min,
    median,
    max,
    position,
    percentile: Math.max(0, Math.min(100, percentile ?? 0)),
    currency,
  }
}

/** Project path: the price compared is the recommended (professional) tier. */
export function compareToMarket(
  project: ProjectInput,
  result: PricingResult,
  benchmarks: Benchmark[],
  settings: PricingSettings,
  level?: string,
): MarketComparison {
  return comparePrice(
    {
      market: project.targetMarket,
      service: project.service,
      segment: project.segment,
      price: result.tiers.professional.price,
      currency: result.currency,
    },
    benchmarks,
    settings,
    level,
  )
}

/** Quote path: the quote engine's recommended tier, in the user's own market. */
export function compareQuoteToMarket(
  quote: { market: Country; service: ServiceId; segment: ClientType; price: number; currency: Currency },
  benchmarks: Benchmark[],
  settings: PricingSettings,
  level?: string,
): MarketComparison {
  return comparePrice(quote, benchmarks, settings, level)
}
