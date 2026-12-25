import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { computeQuote } from '../engine/quote'
import { compareQuoteToMarket } from '../engine/market'
import { adviseQuote } from '../engine/advisor'
import type { QuoteLine, QuoteProjectRecord, ServiceId } from '../engine/types'
import { uid } from '../data/store'
import { Badge, Button, Callout, Card, EmptyState, NumberInput, Row, SectionLabel, Stat, TopBar } from '../ui'
import { Icon } from '../ui/icons'

const nextQuoteNumber = (count: number): string => {
  const now = new Date()
  return `PRC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(count + 1).padStart(3, '0')}`
}

const unitKey = (key: 'piece' | 'day' | 'rev' | 'hour', n: number): string =>
  `adv_unit.${key}_${Number(n) === 1 ? 'one' : 'many'}`

export default function QuoteResults() {
  const { t, lang, go, draftQuote, effectiveProfile, settings, state, money, num, pct, setDraftQuote, addQuote, toast, catalog } = useApp()
  const existing = draftQuote?.editingId ? (state.quotes ?? []).find((q) => q.id === draftQuote.editingId) : undefined
  const [items, setItems] = useState<QuoteLine[]>(existing?.items ?? [])
  const service = draftQuote ? catalog.services.find((s) => s.id === draftQuote.input.serviceId) ?? null : null

  const result = useMemo(() => {
    if (!draftQuote || !service) return null
    try {
      return computeQuote({ profile: effectiveProfile, settings, service, input: draftQuote.input })
    } catch {
      return null
    }
  }, [draftQuote, service, effectiveProfile, settings])

  const market = useMemo(() => {
    if (!draftQuote || !service || !result) return null
    return compareQuoteToMarket(
      {
        market: effectiveProfile.country,
        service: service.id as ServiceId,
        segment: draftQuote.input.clientType,
        price: result.tiers.recommended.price,
        currency: result.currency,
      },
      state.benchmarks ?? [],
      settings,
      effectiveProfile.level,
    )
  }, [draftQuote, service, result, state.benchmarks, settings, effectiveProfile.country, effectiveProfile.level])

  const advice = useMemo(() => {
    if (!draftQuote || !result) return null
    return adviseQuote({ profile: effectiveProfile, settings, input: draftQuote.input, result, market })
  }, [draftQuote, result, effectiveProfile, settings, market])

  if (!draftQuote || !service || !result) {
    return (
      <div className="page">
        <TopBar title={t('res.title')} onBack={() => go('/new')} />
        <EmptyState
          title={t('error.engine')}
          body={t('onb.billable_hours_help')}
          action={
            <Button size="sm" variant="secondary" onClick={() => go('/profile')}>
              {t('worth.edit')}
            </Button>
          }
        />
      </div>
    )
  }

  const tiers = [result.tiers.minimum, result.tiers.recommended, result.tiers.premium]

  const itemsTotal = items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0), 0)

  const seedItems = () => {
    const price = result.tiers.recommended.price
    setItems([
      { id: uid('li'), description: `${service.name[lang]} — ${t('li.main_deliverable')}`, qty: 1, unitPrice: price },
    ])
  }

  const patchItem = (id: string, changes: Partial<QuoteLine>) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)))

  const addItem = () => setItems((current) => [...current, { id: uid('li'), description: '', qty: 1, unitPrice: 0 }])
  const removeItem = (id: string) => setItems((current) => current.filter((item) => item.id !== id))
  const applyTotal = () => setItems((current) => current.map((item) => (item.id === current[0]?.id ? { ...item, unitPrice: result.tiers.recommended.price } : item)))

  const save = () => {
    const record: QuoteProjectRecord = {
      id: uid('qte'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      input: draftQuote.input,
      serviceName: service.name,
      categoryId: service.categoryId,
      result,
      profileSnapshot: effectiveProfile,
      settingsSnapshot: settings,
      items: items.length > 0 ? items : undefined,
      status: 'draft',
      quotedPrice: null,
      acceptedPrice: null,
      paidAmount: null,
      actualHours: null,
      demo: draftQuote.demo,
      quoteNumber: nextQuoteNumber(state.quotes.length),
    }
    addQuote(record)
    toast(t('res.saved'))
    go(`/projects/${record.id}`)
  }

  const summary = `${service.name[lang]} — ${money(result.tiers.recommended.price, result.currency)} · ${t('res.minimum')} ${money(result.tiers.minimum.price, result.currency)} · ${t('res.premium')} ${money(result.tiers.premium.price, result.currency)}`

  return (
    <div className="page">
      <TopBar
        title={draftQuote.input.title || service.name[lang]}
        onBack={() => go('/home')}
        action={draftQuote.demo ? <Badge tone="muted">{t('common.demo')}</Badge> : null}
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        <Badge tone="accent">{t(`model.${result.model}`)}</Badge>
        <Badge tone={result.confidence === 'high' ? 'success' : result.confidence === 'medium' ? 'warn' : 'danger'}>
          {t(`confidence.${result.confidence}`)}
        </Badge>
        <Badge tone="muted">{service.name[lang]}</Badge>
      </div>

      <div className="space-y-2.5 lg:grid lg:grid-cols-3 lg:gap-4 lg:space-y-0">
        {tiers.map((tier) => {
          const isRecommended = tier.key === 'recommended'
          return (
            <div
              key={tier.key}
              className={`rounded-[22px] border p-5 ${isRecommended ? 'border-accent bg-ink text-white shadow-lift' : 'border-line bg-surface'}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[12px] font-semibold uppercase tracking-[0.16em] ${isRecommended ? 'text-white/60' : 'text-muted'}`}>
                  {t(`tier.${tier.key}`)}
                </span>
                {isRecommended ? <Badge tone="accent">{t('res.recommended')}</Badge> : null}
              </div>
              <div className={`numeral mt-2 text-[38px] font-semibold leading-none ${isRecommended ? 'text-white' : 'text-ink'}`}>
                {money(tier.price, result.currency)}
              </div>
              <div className={`mt-2 text-[12px] ${isRecommended ? 'text-white/60' : 'text-muted'}`}>{t(`tier.${tier.key}_note`)}</div>
              <div className={`mt-3 flex gap-4 border-t pt-3 text-[11.5px] ${isRecommended ? 'border-white/10 text-white/60' : 'border-line text-muted'}`}>
                <span>
                  {t('res.profit')}: <span className={`tabnum ${isRecommended ? 'text-white' : 'text-ink'}`}>{money(tier.profit, result.currency)}</span>
                </span>
                <span>
                  {t('res.margin')}: <span className={`tabnum ${isRecommended ? 'text-white' : 'text-ink'}`}>{pct(tier.margin, 1)}</span>
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-5 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6">
        <div className="min-w-0">
          <div>
            <SectionLabel
              action={
                items.length === 0 ? (
                  <button type="button" onClick={seedItems} className="text-[12px] font-medium text-accent">
                    {t('li.start')}
                  </button>
                ) : (
                  <button type="button" onClick={addItem} className="text-[12px] font-medium text-accent">
                    {t('li.add')}
                  </button>
                )
              }
            >
              {t('li.title')}
            </SectionLabel>

            {items.length === 0 ? (
              <Callout tone="info">{t('li.empty')}</Callout>
            ) : (
              <Card>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="rounded-[14px] border border-line p-3">
                      <input
                        className="w-full border-0 bg-transparent p-0 text-[14px] font-medium outline-none"
                        value={item.description}
                        placeholder={t('li.description')}
                        onChange={(event) => patchItem(item.id, { description: event.target.value })}
                      />
                      <div className="mt-2 flex items-center gap-2">
                        <NumberInput value={item.qty} onChange={(v) => patchItem(item.id, { qty: v })} step={1} />
                        <span className="text-[12px] text-muted">×</span>
                        <NumberInput value={item.unitPrice} onChange={(v) => patchItem(item.id, { unitPrice: v })} step={50} suffix={result.currency} />
                        <span className="tabnum ms-auto shrink-0 text-[13px] font-semibold">
                          {money((Number(item.qty) || 0) * (Number(item.unitPrice) || 0), result.currency)}
                        </span>
                      </div>
                      <div className="mt-2 flex justify-end">
                        <button type="button" onClick={() => removeItem(item.id)} className="text-[11.5px] text-muted">
                          {t('common.delete')}
                        </button>
                      </div>
                    </div>
                  ))}
                  <Row label={t('li.total')} value={money(itemsTotal, result.currency)} strong />
                  {Math.abs(itemsTotal - result.tiers.recommended.price) > 1 ? (
                    <button type="button" onClick={applyTotal} className="block w-full text-start">
                      <Callout tone="warn">
                        {t('li.differs', {
                          lines: money(itemsTotal, result.currency),
                          price: money(result.tiers.recommended.price, result.currency),
                        })}
                      </Callout>
                    </button>
                  ) : (
                    <Callout tone="success">{t('li.matches')}</Callout>
                  )}
                </div>
              </Card>
            )}
          </div>

          {result.assumptions.length > 0 ? (
            <div className="mt-3">
              <Callout tone="warn" title={t('qr.assumptions')}>
                <ul className="mt-1 space-y-1">
                  {result.assumptions.map((key) => (
                    <li key={key}>· {t(`assumption.${key}`)}</li>
                  ))}
                </ul>
              </Callout>
            </div>
          ) : null}

          {result.warnings.length > 0 ? (
            <div className="mt-3 space-y-2">
              {result.warnings.map((key) => (
                <Callout key={key} tone="info">
                  {t(`qwarning.${key}`)}
                </Callout>
              ))}
            </div>
          ) : null}

          <div className="mt-6">
            <SectionLabel>{t('res.market_title')}</SectionLabel>
            {market && market.status === 'verified' ? (
              <Card>
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] text-muted">{t(`market.q_position_${market.position ?? 'within'}`)}</span>
                  <Badge tone="success">
                    <Icon name="shield" size={12} />
                    {t('market.verified_badge')}
                  </Badge>
                </div>
                <div className="mt-4">
                  <div className="relative h-2 rounded-full bg-[#EFEFEC]">
                    <div className="absolute inset-y-0 rounded-full bg-accent/25" style={{ left: 0, right: 0 }} />
                    <div
                      className="absolute -top-1 h-4 w-1 rounded-full bg-ink"
                      style={{
                        insetInlineStart: `${Math.min(100, Math.max(0, market.max > market.min ? ((result.tiers.recommended.price - market.min) / (market.max - market.min)) * 100 : 50))}%`,
                      }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-muted tabnum">
                    <span>{money(market.min, market.currency)}</span>
                    <span className="text-ink">{money(market.median, market.currency)}</span>
                    <span>{money(market.max, market.currency)}</span>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5 border-t border-line pt-3">
                  {market.benchmarks.map((benchmark) => (
                    <a
                      key={benchmark.id}
                      href={benchmark.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between text-[11.5px] text-muted underline decoration-line underline-offset-2"
                    >
                      <span className="truncate">{benchmark.methodology || benchmark.sourceUrl}</span>
                      <span className="shrink-0">
                        {t('market.sample')} {benchmark.sampleSize}
                      </span>
                    </a>
                  ))}
                </div>
              </Card>
            ) : (
              <Card className="border-dashed bg-surface/60">
                <div className="text-[13.5px] font-medium">{t('market.empty_title')}</div>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">
                  {market?.reasonKey === 'market_unverified' && market.unmet && market.unmet.length > 0
                    ? t('market.why_unverified_list', {
                        list: market.unmet
                          .map((key) =>
                            t(`market.req.${key}`, { minSample: num(settings.minSampleSize), minConf: num(settings.minConfidence, 2) }),
                          )
                          .join('، '),
                      })
                    : t(`market.why_${(market?.reasonKey || 'market_empty').replace('market_', '')}`, {
                        minSample: num(settings.minSampleSize),
                        minConf: num(settings.minConfidence, 2),
                      })}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">{t('market.empty_body')}</p>
              </Card>
            )}
          </div>

          {advice ? (
            <div className="mt-6">
              <SectionLabel>{t('adv_title')}</SectionLabel>
              <Card>
                <p className="mb-3 text-[11px] leading-relaxed text-muted">{t('adv_note')}</p>
                <ul className="space-y-2.5">
                  {advice.checks.map((check) => (
                    <li key={check.key} className="flex gap-2 text-[12.5px] leading-relaxed">
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                          check.tone === 'warn' ? 'bg-warn' : check.tone === 'good' ? 'bg-success' : 'bg-accent'
                        }`}
                      />
                      <span className={check.tone === 'warn' ? 'text-ink' : 'text-muted'}>
                        {t(check.key, {
                          ...(check.vars ?? {}),
                          hours: check.vars?.hours !== undefined ? num(Number(check.vars.hours), 1) : '',
                          estimate: check.vars?.estimate !== undefined ? num(Number(check.vars.estimate), 1) : '',
                          capacity: check.vars?.capacity !== undefined ? num(Number(check.vars.capacity), 1) : '',
                        })}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 border-t border-line pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{t('adv_addons')}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {advice.addOns.map((addOn) => (
                      <span key={addOn} className="rounded-full bg-[#F1F1EE] px-3 py-1.5 text-[12px] text-ink">
                        {t(addOn)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 rounded-[14px] bg-[#FAFAF8] p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{t('adv_script_title')}</div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink">
                    {t('adv_script_body', {
                      title: advice.facts.title,
                      deliverables: num(advice.facts.deliverables),
                      days: num(advice.facts.days),
                      hours: num(advice.facts.hours, 1),
                      price: money(advice.facts.price, result.currency),
                      revisions: num(advice.facts.revisions),
                      licence: t(`det.license.${advice.facts.licence}`),
                      pieceUnit: t(unitKey('piece', advice.facts.deliverables)),
                      dayUnit: t(unitKey('day', advice.facts.days)),
                      hourUnit: t(unitKey('hour', advice.facts.hours)),
                      revUnit: t(unitKey('rev', advice.facts.revisions)),
                    })}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      const text = t('adv_script_body', {
                        title: advice.facts.title,
                        deliverables: num(advice.facts.deliverables),
                        days: num(advice.facts.days),
                        hours: num(advice.facts.hours, 1),
                        price: money(advice.facts.price, result.currency),
                        revisions: num(advice.facts.revisions),
                        licence: t(`det.license.${advice.facts.licence}`),
                        pieceUnit: t(unitKey('piece', advice.facts.deliverables)),
                        dayUnit: t(unitKey('day', advice.facts.days)),
                        hourUnit: t(unitKey('hour', advice.facts.hours)),
                        revUnit: t(unitKey('rev', advice.facts.revisions)),
                      })
                      try {
                        await navigator.clipboard.writeText(text)
                        toast(t('res.copied'))
                      } catch {
                        toast(t('common.error'))
                      }
                    }}
                    className="mt-3 text-[12px] font-medium text-accent"
                  >
                    {t('adv_copy')}
                  </button>
                </div>
              </Card>
            </div>
          ) : null}
        </div>

        <aside className="mt-4 space-y-4 lg:mt-0 lg:sticky lg:top-6">
          <div className="grid grid-cols-2 gap-3 rounded-[20px] border border-line bg-surface p-4">
            <Stat label={t('res.cost')} value={money(result.baseCost, result.currency)} />
            <Stat label={t('qr.labour_hours')} value={num(result.labourHours, 1)} hint={t('common.hours')} />
            <Stat label={t('qr.effective_rate')} value={money(result.effectiveHourlyRate, result.currency)} hint={t('common.per_hour')} />
            <Stat label={t('res.markup')} value={pct(result.tiers.recommended.markup, 0)} tone="success" />
          </div>

          <div className="mt-4">
            <SectionLabel>{t('qr.cost_breakdown')}</SectionLabel>
            <Card>
              {result.costLines.map((line) => (
                <Row
                  key={line.key}
                  label={t(`cost.${line.key}`)}
                  value={money(line.amount, result.currency)}
                  strong={line.kind === 'total'}
                />
              ))}
            </Card>
          </div>

          {result.taxAmount > 0 || result.discountAmount > 0 ? (
            <div className="mt-4">
              <SectionLabel>{t('qr.totals')}</SectionLabel>
              <Card>
                <Row label={t('qr.recommended_price')} value={money(result.tiers.recommended.price, result.currency)} />
                {result.discountAmount > 0 ? <Row label={t('qr.discount')} value={`− ${money(result.discountAmount, result.currency)}`} /> : null}
                {result.taxAmount > 0 ? <Row label={t('qr.tax')} value={money(result.taxAmount, result.currency)} /> : null}
                <Row label={t('qr.total_due')} value={money(result.totalDue, result.currency)} strong />
              </Card>
            </div>
          ) : null}

          <div className="space-y-2">
            <Button full onClick={save}>
              {t('res.save')}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" icon="edit" onClick={() => go('/new')}>
                {t('res.edit')}
              </Button>
              <Button
                variant="secondary"
                icon="copy"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(summary)
                    toast(t('res.copied'))
                  } catch {
                    toast(t('common.error'))
                  }
                }}
              >
                {t('res.copy_summary')}
              </Button>
            </div>
            <p className="pt-1 text-center text-[11px] text-muted">
              <Icon name="info" size={12} className="inline" /> {t('qr.confidence_note')}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
