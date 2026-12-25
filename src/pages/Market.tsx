import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { COUNTRIES, CLIENT_TYPES, LEVELS, SERVICES } from '../engine/catalog'
import { isVerified } from '../engine/market'
import type { ClientType, Country, Currency, ExperienceLevel, ServiceId } from '../engine/types'
import { Badge, Callout, Card, EmptyState, Stat, TopBar } from '../ui'
import { Icon } from '../ui/icons'

export default function Market() {
  const { t, tc, go, state, settings, money, num, date } = useApp()
  const [country, setCountry] = useState<Country | 'all'>('all')
  const [service, setService] = useState<ServiceId | 'all'>('all')
  const [level, setLevel] = useState<ExperienceLevel | 'all'>('all')
  const [segment, setSegment] = useState<ClientType | 'all'>('all')
  const [city, setCity] = useState<string>('all')

  const cities = useMemo(() => Array.from(new Set(state.benchmarks.map((b) => b.city).filter(Boolean))), [state.benchmarks])

  const filtered = state.benchmarks.filter(
    (b) =>
      (country === 'all' || b.country === country) &&
      (service === 'all' || b.service === service) &&
      (level === 'all' || b.level === level || b.level === 'any') &&
      (segment === 'all' || b.segment === segment || b.segment === 'any') &&
      (city === 'all' || b.city === city || !b.city),
  )
  const verified = filtered.filter((b) => isVerified(b, settings))

  const aggregates = useMemo(() => {
    const groups = new Map<Currency, typeof verified>()
    verified.forEach((row) => {
      const list = groups.get(row.currency) ?? []
      list.push(row)
      groups.set(row.currency, list)
    })
    return [...groups.entries()].map(([currency, rows]) => ({
      currency,
      count: rows.length,
      min: Math.min(...rows.map((b) => b.minPrice)),
      max: Math.max(...rows.map((b) => b.maxPrice)),
      median: Math.round(rows.reduce((sum, b) => sum + b.medianPrice, 0) / rows.length),
    }))
  }, [verified])

  const select = 'h-10 w-full appearance-none rounded-[12px] border border-line bg-surface px-3 text-[13px]'

  return (
    <div className="page">
      <TopBar
        title={t('market.title')}
        action={
          <div className="flex items-center gap-2">
            <Badge tone={verified.length > 0 ? 'success' : 'muted'}>{tc('market.rows', state.benchmarks.length)}</Badge>
            <button
              type="button"
              onClick={() => go('/admin')}
              className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[12px] text-muted transition hover:text-ink"
            >
              <Icon name="lock" size={13} />
              {t('admin.title')}
            </button>
          </div>
        }
      />
      <p className="mb-4 text-[13px] text-muted">{t('market.subtitle')}</p>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <select className={select} value={country} onChange={(e) => setCountry(e.target.value as Country | 'all')}>
          <option value="all">{t('market.country')}: {t('market.any')}</option>
          {COUNTRIES.map((c) => (
            <option key={c.id} value={c.id}>{t(`country.${c.id}`)}</option>
          ))}
        </select>
        <select className={select} value={service} onChange={(e) => setService(e.target.value as ServiceId | 'all')}>
          <option value="all">{t('market.service')}: {t('market.any')}</option>
          {SERVICES.map((s) => (
            <option key={s.id} value={s.id}>{t(`svc.${s.id}`)}</option>
          ))}
        </select>
        <select className={select} value={level} onChange={(e) => setLevel(e.target.value as ExperienceLevel | 'all')}>
          <option value="all">{t('market.level')}: {t('market.any')}</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{t(`level.${l}`)}</option>
          ))}
        </select>
        <select className={select} value={segment} onChange={(e) => setSegment(e.target.value as ClientType | 'all')}>
          <option value="all">{t('market.segment')}: {t('market.any')}</option>
          {CLIENT_TYPES.map((s) => (
            <option key={s} value={s}>{t(`det.client.${s}`)}</option>
          ))}
        </select>
        {cities.length > 0 ? (
          <select className={select} value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">{t('market.city')}: {t('market.any')}</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        ) : null}
      </div>

      {aggregates.length > 0 ? (
        <div className="mb-3 space-y-2">
          {aggregates.map((aggregate) => (
            <Card key={aggregate.currency}>
              {aggregates.length > 1 ? (
                <div className="mb-2 flex items-center justify-between text-[11.5px] text-muted">
                  <span>{aggregate.currency}</span>
                  <span className="tabnum">{tc('market.rows', aggregate.count)}</span>
                </div>
              ) : null}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'min', label: t('market.min'), value: money(aggregate.min, aggregate.currency) },
                  { key: 'median', label: t('market.median'), value: money(aggregate.median, aggregate.currency) },
                  { key: 'max', label: t('market.max'), value: money(aggregate.max, aggregate.currency) },
                ].map((item) => (
                  <div key={item.key}>
                    <div className="text-[11px] text-muted">{item.label}</div>
                    <div className="numeral mt-1 text-[15px] font-semibold text-ink sm:text-[22px]">{item.value}</div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="space-y-3">
          <EmptyState title={t('market.empty_title')} body={t('market.empty_body')} />
          <Callout tone="info">{t('admin.no_rows')}</Callout>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((benchmark) => {
            const ok = isVerified(benchmark, settings)
            return (
              <Card key={benchmark.id} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium">{t(`svc.${benchmark.service}`)}</div>
                    <div className="mt-0.5 text-[11.5px] text-muted">
                      {t(`country.${benchmark.country}`)}
                      {benchmark.city ? ` · ${benchmark.city}` : ''} ·{' '}
                      {benchmark.model === 'any' ? t('market.any') : t(`model.${benchmark.model}`)} ·{' '}
                      {t(`market.src.${benchmark.sourceType}`)}
                    </div>
                  </div>
                  <Badge tone={ok ? 'success' : 'warn'}>{ok ? t('market.verified') : t('market.unverified')}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2">
                  <Stat label={t('market.min')} value={money(benchmark.minPrice, benchmark.currency)} />
                  <Stat label={t('market.median')} value={money(benchmark.medianPrice, benchmark.currency)} />
                  <Stat label={t('market.max')} value={money(benchmark.maxPrice, benchmark.currency)} />
                </div>
                <div className="mt-3 space-y-1 border-t border-line pt-2 text-[11.5px] text-muted">
                  <div className="flex items-center justify-between">
                    <span>{t('market.sample')}</span>
                    <span className="tabnum">{num(benchmark.sampleSize)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t('market.confidence')}</span>
                    <span className="tabnum">{Math.round(benchmark.confidence * 100)}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t('market.collected')}</span>
                    <span>{date(benchmark.collectedAt)}</span>
                  </div>
                  {benchmark.verifiedAt ? (
                    <div className="flex items-center justify-between">
                      <span>{t('market.verified')}</span>
                      <span>{date(benchmark.verifiedAt)}</span>
                    </div>
                  ) : null}
                  {benchmark.sourceUrl ? (
                    <a
                      href={benchmark.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 flex items-center gap-1 text-accent underline decoration-accent/30 underline-offset-2"
                    >
                      <Icon name="info" size={12} />
                      {t('market.source')}
                    </a>
                  ) : null}
                </div>
              </Card>
            )
          })}
        </div>
      )}

    </div>
  )
}
