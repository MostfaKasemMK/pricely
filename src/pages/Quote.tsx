import { useMemo } from 'react'
import { useApp } from '../app/context'
import { BRAND } from '../brand'
import { computePricing } from '../engine/pricing'
import type { PricingResult, ProjectInput, ProjectRecord } from '../engine/types'
import { Badge, Button, Card, EmptyState, Logo, Row, TopBar } from '../ui'

export default function Quote({ id }: { id?: string }) {
  const { t, go, state, draft, effectiveProfile, settings, money, num, pct, date, lang } = useApp()

  const data = useMemo<{ input: ProjectInput; result: PricingResult; quoteNumber: string; demo: boolean; createdAt: string; record: ProjectRecord | null } | null>(() => {
    const record = id && id !== 'draft' ? state.projects.find((p) => p.id === id) ?? null : null
    if (record) {
      return { input: record.input, result: record.result, quoteNumber: record.quoteNumber, demo: record.demo, createdAt: record.createdAt, record }
    }
    if (draft) {
      try {
        const result = computePricing({ profile: effectiveProfile, settings, project: draft.input })
        return { input: draft.input, result, quoteNumber: 'DRAFT', demo: draft.demo, createdAt: new Date().toISOString(), record: null }
      } catch {
        return null
      }
    }
    return null
  }, [id, state.projects, draft, effectiveProfile, settings])

  if (!data) {
    return (
      <div className="page">
        <TopBar title={t('quote.title')} onBack={() => go('/home')} />
        <EmptyState title={t('error.not_found')} body={t('projects.empty')} />
      </div>
    )
  }

  const { input, result } = data
  const revisionRate = result.hourlyCost * settings.revisionRoundHours
  const author = data.record?.profileSnapshot.name || effectiveProfile.name

  return (
    <div className="page print-area">
      <div className="no-print">
        <TopBar title={t('quote.title')} onBack={() => go(data.record ? `/projects/${data.record.id}` : '/home')} action={<Badge tone="muted">{data.quoteNumber}</Badge>} />
      </div>

      <Card className="print-card mb-4 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Logo size={26} />
              <span className="text-[15px] font-semibold tracking-[0.18em]">{BRAND.name}</span>
            </div>
            <div className="mt-1 text-[10.5px] uppercase tracking-[0.16em] text-muted">{BRAND.product[lang]}</div>
          </div>
          <div className="text-end">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted">{t('quote.title')}</div>
            <div className="mt-1 text-[13px] font-semibold tabnum">{data.quoteNumber}</div>
            <div className="text-[11px] text-muted">{date(data.createdAt)}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-b border-line py-5">
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{t('quote.from')}</div>
            <div className="mt-1 text-[13px] font-medium">{author || '—'}</div>
            <div className="text-[11.5px] text-muted">
              {t(`country.${effectiveProfile.country}`)} · {effectiveProfile.currency}
            </div>
          </div>
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{t('quote.to')}</div>
            <div className="mt-1 text-[13px] font-medium">{input.clientName || '—'}</div>
            <div className="text-[11.5px] text-muted">
              {t(`country.${input.clientCountry}`)} · {t(`det.client.${input.clientType}`)}
            </div>
          </div>
        </div>

        <div className="border-b border-line py-5">
          <div className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{t('quote.scope')}</div>
          <div className="mt-1 text-[15px] font-medium">{input.title || t(`svc.${input.service}`)}</div>
          <div className="mt-3 space-y-1.5">
            <Row label={t('quote.service')} value={t(`svc.${input.service}`)} />
            <Row label={t('det.deliverables')} value={num(input.deliverables)} />
            <Row label={t('quote.hours')} value={`${num(result.totalHours, 1)} ${t('common.hours')}`} />
            <Row label={t('det.revisions')} value={`${num(input.revisions)} · ${t('quote.revisions_included', { n: settings.includedRevisions })}`} />
            <Row label={t('det.license')} value={t(`det.license.${input.license}`)} />
            <Row label={t('det.deadline')} value={`${num(input.deadlineDays)} ${t('common.days')}`} />
          </div>
        </div>

        <div className="border-b border-line py-5">
          <div className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{t('quote.price')}</div>
          <div className="mt-2 space-y-2">
            {[result.tiers.minimum, result.tiers.professional, result.tiers.premium].map((tier) => (
              <div
                key={tier.key}
                className={`flex items-center justify-between rounded-[12px] px-3 py-2.5 ${
                  tier.key === 'professional' ? 'bg-ink text-white' : 'bg-[#FAFAF8]'
                }`}
              >
                <span className="text-[12.5px]">{t(`res.${tier.key}`)}</span>
                <span className="tabnum text-[15px] font-semibold">{money(tier.price, result.currency)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <span className="text-[12.5px] font-medium">{t('quote.total')}</span>
            <span className="tabnum text-[20px] font-semibold">{money(result.tiers.professional.price, result.currency)}</span>
          </div>
        </div>

        <div className="border-b border-line py-5">
          <div className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{t('quote.breakdown')}</div>
          <div className="mt-2 space-y-1">
            <Row label={t('bd.labor_cost')} value={money(result.laborCost, result.currency)} />
            <Row label={t('bd.direct_expenses')} value={money(result.directExpenses, result.currency)} />
            {result.overhead > 0 ? <Row label={t('bd.overhead')} value={money(result.overhead, result.currency)} /> : null}
            <Row label={t('bd.base_cost')} value={money(result.baseCost, result.currency)} />
            <Row label={t('bd.target_margin')} value={pct(settings.targetMargin, 0)} />
            {result.licenseMultiplier !== 1 ? <Row label={t('bd.license_factor')} value={`× ${num(result.licenseMultiplier, 2)}`} /> : null}
            {result.urgencyPct > 0 ? <Row label={t('bd.urgency_fee')} value={pct(result.urgencyPct, 1)} /> : null}
          </div>
        </div>

        <div className="py-5">
          <div className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{t('quote.terms')}</div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
            {t('quote.terms_body', {
              n: settings.includedRevisions,
              rate: money(revisionRate, result.currency),
              license: t(`det.license.${input.license}`),
            })}
          </p>
          <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{t('quote.validity')}</p>
        </div>

        <div className="flex items-center justify-between border-t border-line pt-4">
          <div className="flex items-center gap-2 text-[10.5px] text-muted">
            <Logo size={16} />
            {BRAND.name} · {BRAND.tagline[lang]}
          </div>
          {data.demo ? <Badge tone="muted">{t('common.demo')}</Badge> : null}
        </div>
      </Card>

      {data.demo ? (
        <div className="no-print mb-3">
          <p className="text-center text-[11.5px] text-muted">{t('quote.demo')}</p>
        </div>
      ) : null}

      <div className="no-print space-y-2">
        <Button full icon="print" onClick={() => window.print()}>
          {t('quote.print')}
        </Button>
        <p className="text-center text-[11px] text-muted">{t('quote.print_help')}</p>
      </div>
    </div>
  )
}
