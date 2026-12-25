import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { advise } from '../engine/advisor'
import { compareToMarket } from '../engine/market'
import { computePricing, convertAmount } from '../engine/pricing'
import { serviceById } from '../engine/catalog'
import type { BreakdownLine, ProjectRecord } from '../engine/types'
import { uid } from '../data/store'
import { Badge, Button, Callout, Card, EmptyState, Row, SectionLabel, Stat, TopBar } from '../ui'
import { Icon } from '../ui/icons'

const quoteNumber = (count: number): string => {
  const now = new Date()
  return `PRC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(count + 1).padStart(3, '0')}`
}

const unitKey = (key: 'piece' | 'day' | 'rev' | 'hour', n: number): string =>
  `adv_unit.${key}_${Number(n) === 1 ? 'one' : 'many'}`

export default function Results() {
  const { draft, effectiveProfile, settings, state, t, money, num, pct, go, setDraft, addProject, updateProject, toast } = useApp()
  const [showBreakdown, setShowBreakdown] = useState(false)

  const result = useMemo(() => {
    if (!draft) return null
    try {
      return computePricing({ profile: effectiveProfile, settings, project: draft.input })
    } catch {
      return null
    }
  }, [draft, effectiveProfile, settings])

  const market = useMemo(() => {
    if (!draft || !result) return null
    return compareToMarket(draft.input, result, state.benchmarks, settings, effectiveProfile.level)
  }, [draft, result, state.benchmarks, settings, effectiveProfile.level])

  const advice = useMemo(() => {
    if (!draft || !result) return null
    return advise({ profile: effectiveProfile, settings, project: draft.input, result, market })
  }, [draft, result, market, effectiveProfile, settings])

  if (!draft || !result) {
    return (
      <div className="page">
        <TopBar title={t('res.title')} onBack={() => go('/home')} />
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

  const base = effectiveProfile.currency
  const quoteCurrency = draft.input.currency
  const rate = settings.fx.rate
  const showConverted = quoteCurrency !== base && Boolean(rate)
  const display = (value: number): string =>
    showConverted ? money(convertAmount(value, base, quoteCurrency, rate) ?? value, quoteCurrency) : money(value, base)

  const tiers = [result.tiers.minimum, result.tiers.professional, result.tiers.premium]
  const service = serviceById(draft.input.service)

  const lineValue = (line: BreakdownLine): string => {
    switch (line.kind) {
      case 'derived':
        return line.key === 'hourly_cost' ? money(line.amount) : `${num(line.amount, 1)} ${t('common.hours')}`
      case 'cost':
        return line.key === 'revision_hours' ? `${num(line.amount, 1)} ${t('common.hours')}` : money(line.amount)
      case 'subtotal':
        return money(line.amount)
      case 'factor':
        return ['minimum_margin', 'target_margin', 'urgency_fee'].includes(line.key) ? pct(line.amount, 1) : `× ${num(line.amount, 2)}`
      case 'price':
      default:
        return money(line.amount)
    }
  }

  const formula = (line: BreakdownLine): string | null => {
    const meta = line.meta ?? {}
    switch (line.key) {
      case 'hourly_cost':
        return t('bd.formula_hourly', { expenses: money(meta.expenses ?? 0), income: money(meta.income ?? 0), billableHours: num(meta.billableHours ?? 0) })
      case 'labor_cost':
        return t('bd.formula_labor', { totalHours: num(meta.totalHours ?? 0, 1), hourlyCost: money(result.hourlyCost) })
      case 'revision_hours':
        return t('bd.formula_revisions', { rounds: num(meta.rounds ?? 0), perRound: num(meta.perRound ?? 0, 1) })
      case 'overhead':
        return t('bd.formula_overhead', { pct: pct(meta.pct ?? 0, 1) })
      case 'minimum_margin':
        return t('bd.formula_margin', { margin: pct(line.amount, 0) })
      case 'target_margin':
        return t('bd.formula_margin', { margin: pct(line.amount, 0) })
      case 'premium_multiplier':
        return t('bd.formula_premium', { multiplier: num(line.amount, 2) })
      case 'license_factor':
        return t('bd.formula_license', { factor: num(line.amount, 2), license: t(`det.license.${draft.input.license}`) })
      case 'urgency_fee':
        return line.amount > 0 ? t('bd.formula_urgency', { pct: pct(line.amount, 1), days: num(meta.days ?? 0) }) : null
      default:
        return null
    }
  }

  const save = () => {
    if (draft.editingId) {
      updateProject(draft.editingId, {
        input: draft.input,
        result,
        market,
        profileSnapshot: effectiveProfile,
        settingsSnapshot: settings,
      })
      toast(t('common.saved'))
      go(`/projects/${draft.editingId}`)
      return
    }
    const record: ProjectRecord = {
      id: uid('prj'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      input: draft.input,
      profileSnapshot: effectiveProfile,
      settingsSnapshot: settings,
      result,
      market,
      status: 'draft',
      quotedPrice: null,
      acceptedPrice: null,
      paidAmount: null,
      actualHours: null,
      demo: draft.demo,
      quoteNumber: quoteNumber(state.projects.length),
    }
    addProject(record)
    toast(t('res.saved'))
    go(`/projects/${record.id}`)
  }

  const share = async () => {
    const summary = `${draft.input.title || t(`svc.${draft.input.service}`)} — ${display(result.tiers.professional.price)} (${t('res.professional')}) · ${t('res.minimum')} ${display(result.tiers.minimum.price)} · ${t('res.premium')} ${display(result.tiers.premium.price)}`
    try {
      if (navigator.share) await navigator.share({ title: draft.input.title || 'Pricely', text: summary })
      else {
        await navigator.clipboard.writeText(summary)
        toast(t('res.copied'))
      }
    } catch {
      toast(t('res.copied'))
    }
  }

  const copySummary = async () => {
    const summary = `${draft.input.title || t(`svc.${draft.input.service}`)} — ${display(result.tiers.professional.price)} (${t('res.professional')}) · ${t('res.minimum')} ${display(result.tiers.minimum.price)} · ${t('res.premium')} ${display(result.tiers.premium.price)}`
    try {
      await navigator.clipboard.writeText(summary)
      toast(t('res.copied'))
    } catch {
      toast(t('common.error'))
    }
  }

  return (
    <div className="page">
      <TopBar
        title={draft.input.title || t(`svc.${draft.input.service}`)}
        onBack={() => go('/home')}
        action={draft.demo ? <Badge tone="muted">{t('common.demo')}</Badge> : null}
      />

      {draft.demo ? (
        <div className="mb-3">
          <Callout tone="info">{t('common.demo_note')}</Callout>
        </div>
      ) : null}

      <div className="space-y-2.5">
        {tiers.map((tier) => {
          const isPro = tier.key === 'professional'
          return (
            <div
              key={tier.key}
              className={`rounded-[22px] border p-5 transition ${
                isPro ? 'border-accent bg-ink text-white shadow-lift' : 'border-line bg-surface'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[12px] font-semibold uppercase tracking-[0.16em] ${isPro ? 'text-white/60' : 'text-muted'}`}>
                  {t(`res.${tier.key}`)}
                </span>
                {isPro ? <Badge tone="accent">{t('res.recommended')}</Badge> : null}
              </div>
              <div className={`numeral mt-2 text-[40px] font-semibold leading-none ${isPro ? 'text-white' : 'text-ink'}`}>
                {display(tier.price)}
              </div>
              <div className={`mt-2 text-[12px] leading-relaxed ${isPro ? 'text-white/60' : 'text-muted'}`}>{t(`res.${tier.key}_note`)}</div>
              <div className={`mt-3 flex items-center gap-4 border-t pt-3 text-[11.5px] ${isPro ? 'border-white/10 text-white/60' : 'border-line text-muted'}`}>
                <span>
                  {t('res.profit')}: <span className={`tabnum ${isPro ? 'text-white' : 'text-ink'}`}>{display(tier.profit)}</span>
                </span>
                <span>
                  {t('res.margin')}: <span className={`tabnum ${isPro ? 'text-white' : 'text-ink'}`}>{pct(tier.margin, 1)}</span>
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-[20px] border border-line bg-surface p-4">
        <Stat label={t('res.cost')} value={display(result.baseCost)} />
        <Stat label={t('res.hours')} value={`${num(result.totalHours, 1)}`} hint={t('common.hours')} />
        <Stat label={t('res.profit')} value={display(result.tiers.professional.profit)} tone="success" />
        <Stat label={t('res.markup')} value={pct(result.tiers.professional.markup, 0)} hint={t('res.margin') + ' ' + pct(result.tiers.professional.margin, 0)} />
      </div>

      {result.warnings.length > 0 ? (
        <div className="mt-3 space-y-2">
          {result.warnings.map((warning) => (
            <Callout key={warning} tone="warn" title={t('res.warn')}>
              {t(warning)}
            </Callout>
          ))}
        </div>
      ) : null}

      {quoteCurrency !== base && !rate ? (
        <div className="mt-3">
          <Callout tone="warn">{t('ctx.fx_missing', { from: base, to: quoteCurrency })}</Callout>
        </div>
      ) : null}

      <div className="mt-6">
        <SectionLabel>{t('res.market_title')}</SectionLabel>
        {market && market.status === 'verified' ? (
          <Card>
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] text-muted">
                {t(`market.position_${market.position ?? 'within'}`)}
              </span>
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
                  style={{ left: `${Math.min(100, Math.max(0, market.percentile ?? 50))}%` }}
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
                  <span className="shrink-0">{t('market.sample')} {benchmark.sampleSize}</span>
                </a>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="border-dashed bg-surface/60">
            <div className="text-[13.5px] font-medium">{t('market.empty_title')}</div>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{t('market.no_match')}</p>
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
                  price: display(advice.facts.price),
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
                    price: display(advice.facts.price),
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
                className="mt-2.5 text-[12px] font-medium text-accent"
              >
                {t('adv_copy')}
              </button>
            </div>
          </Card>
        </div>
      ) : null}

      <div className="mt-6">
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          className="flex w-full items-center justify-between rounded-[16px] border border-line bg-surface px-4 py-3.5"
        >
          <span className="text-[13.5px] font-medium">{t('res.breakdown')}</span>
          <Icon name="chevron" size={16} className={`text-muted transition ${showBreakdown ? 'rotate-90' : 'rtl:rotate-180'}`} />
        </button>
        {showBreakdown ? (
          <Card className="mt-2 rise">
            {result.breakdown.map((line) => {
              const hint = formula(line)
              const strong = line.kind === 'subtotal' || line.kind === 'price'
              return (
                <div key={line.key}>
                  <Row label={t(`bd.${line.key}`)} value={lineValue(line)} hint={hint ?? undefined} strong={strong} />
                  {line.key === 'base_cost' ? <div className="h-px w-full bg-line" /> : null}
                </div>
              )
            })}
            <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">{t('res.margin_explain')}</p>
          </Card>
        ) : null}
      </div>

      <div className="mt-6 space-y-2">
        <Button full onClick={save}>
          {draft.editingId ? t('common.save') : t('res.save')}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setDraft({ input: draft.input, editingId: draft.editingId, demo: draft.demo })
              go('/new')
            }}
            icon="edit"
          >
            {t('res.edit')}
          </Button>
          <Button variant="secondary" onClick={() => go(`/quote/${draft.editingId ?? 'draft'}`)} icon="print">
            {t('res.quote')}
          </Button>
          <Button variant="secondary" onClick={share} icon="share">
            {t('res.share')}
          </Button>
          <Button variant="secondary" onClick={copySummary} icon="copy">
            {t('res.copy_summary')}
          </Button>
        </div>
        <p className="pt-1 text-center text-[11px] text-muted">
          {t('quote.number')}: {draft.editingId ? state.projects.find((p) => p.id === draft.editingId)?.quoteNumber ?? '—' : quoteNumber(state.projects.length)}
        </p>
      </div>
    </div>
  )
}
