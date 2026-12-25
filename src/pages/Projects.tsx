import { useState } from 'react'
import { useApp } from '../app/context'
import { computePricing } from '../engine/pricing'
import type { ProjectRecord, ProjectStatus } from '../engine/types'
import { uid } from '../data/store'
import { sumInBase } from '../engine/fx'
import { Badge, Button, Callout, Card, EmptyState, Field, NumberInput, Row, SectionLabel, Stat, TopBar } from '../ui'
import { ProjectCard, statusTone } from './Home'
import type { QuoteProjectRecord } from '../engine/types'

export function QuoteCard({ quote, onClick }: { quote: QuoteProjectRecord; onClick: () => void }) {
  const { t, lang, money, date } = useApp()
  const price = quote.quotedPrice ?? quote.acceptedPrice ?? quote.result.tiers.recommended.price
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 rounded-[16px] border border-line bg-surface px-4 py-3.5 text-start transition active:scale-[0.99]"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate text-[14.5px] font-medium">{quote.input.title || quote.serviceName[lang]}</span>
          {quote.demo ? <Badge tone="muted">{t('common.demo')}</Badge> : null}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted">
          <span>{quote.serviceName[lang]}</span>
          <span>·</span>
          <span>{date(quote.createdAt)}</span>
          <Badge tone={statusTone(quote.status)}>{t(`projects.status.${quote.status}`)}</Badge>
        </div>
      </div>
      <div className="shrink-0 text-end">
        <div className="tabnum text-[15px] font-semibold">{money(price, quote.result.currency)}</div>
        <div className="text-[10.5px] text-muted">{t('tier.recommended')}</div>
      </div>
    </button>
  )
}

const STATUSES: ProjectStatus[] = ['draft', 'quoted', 'accepted', 'declined', 'completed']

export default function Projects() {
  const { t, tc, go, state, money, effectiveProfile, settings } = useApp()
  const [filter, setFilter] = useState<'all' | ProjectStatus>('all')

  const projects = state.projects.filter((p) => filter === 'all' || p.status === filter)
  const quotes = state.quotes.filter((q) => filter === 'all' || q.status === filter)
  const valueOfQuote = (q: (typeof state.quotes)[number]) => q.acceptedPrice ?? q.quotedPrice ?? q.result.tiers.recommended.price
  // One currency for the totals: anything without a rate is named, never counted as the base.
  const base = effectiveProfile.currency
  const rates = settings.fxRates ?? {}
  const quotedRows = [
    ...state.projects.filter((p) => p.status === 'quoted').map((p) => ({ amount: p.quotedPrice ?? p.result.tiers.professional.price, currency: p.result.currency })),
    ...state.quotes.filter((q) => q.status === 'quoted').map((q) => ({ amount: valueOfQuote(q), currency: q.result.currency })),
  ]
  const acceptedRows = [
    ...state.projects
      .filter((p) => p.status === 'accepted' || p.status === 'completed')
      .map((p) => ({ amount: p.acceptedPrice ?? p.quotedPrice ?? p.result.tiers.professional.price, currency: p.result.currency })),
    ...state.quotes
      .filter((q) => q.status === 'accepted' || q.status === 'completed')
      .map((q) => ({ amount: valueOfQuote(q), currency: q.result.currency })),
  ]
  const paidRows = [
    ...state.projects.map((p) => ({ amount: p.paidAmount ?? 0, currency: p.result.currency })),
    ...state.quotes.map((q) => ({ amount: q.paidAmount ?? 0, currency: q.result.currency })),
  ]
  const quotedSum = sumInBase(quotedRows, base, rates)
  const acceptedSum = sumInBase(acceptedRows, base, rates)
  const paidSum = sumInBase(paidRows, base, rates)
  const missingCurrencies = Array.from(new Set([...quotedSum.missing, ...acceptedSum.missing, ...paidSum.missing]))
  const totalCount = state.projects.length + state.quotes.length

  return (
    <div className="page">
      <TopBar title={t('projects.title')} action={<span className="text-[12px] text-muted">{tc('projects.count', totalCount)}</span>} />

      {state.projects.length + state.quotes.length > 0 ? (
        <Card className="mb-4">
          <div className="grid grid-cols-3 gap-2">
            <Stat label={t('projects.status.quoted')} value={money(quotedSum.total)} />
            <Stat label={t('projects.status.accepted')} value={money(acceptedSum.total)} />
            <Stat label={t('projects.paid')} value={money(paidSum.total)} tone="success" />
          </div>
          {missingCurrencies.length > 0 ? (
            <p className="mt-2 text-[11px] text-muted">{t('money.left_out', { list: missingCurrencies.join('، ') })}</p>
          ) : null}
        </Card>
      ) : null}

      <div className="mb-3 flex flex-wrap gap-2 pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] ${filter === 'all' ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-muted'}`}
        >
          {t('projects.filter_all')}
        </button>
        {STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] ${filter === status ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-muted'}`}
          >
            {t(`projects.status.${status}`)}
          </button>
        ))}
      </div>

      {quotes.length > 0 ? (
        <div className="mb-2 space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {quotes.map((quote) => (
            <QuoteCard key={quote.id} quote={quote} onClick={() => go(`/projects/${quote.id}`)} />
          ))}
        </div>
      ) : null}

      {projects.length === 0 && quotes.length === 0 ? (
        <EmptyState
          title={state.projects.length === 0 ? t('projects.empty') : t('common.none_yet')}
          body={t('home.empty_body')}
          action={
            <Button size="sm" onClick={() => go('/new')}>
              {t('projects.empty_cta')}
            </Button>
          }
        />
      ) : (
        <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} onClick={() => go(`/projects/${project.id}`)} />
          ))}
        </div>
      )}
    </div>
  )
}

export function ProjectDetail({ id }: { id: string }) {
  const { t, go, state, money, num, pct, date, lang, updateProject, removeProject, setDraft, setDraftQuote, updateQuote, removeQuote, effectiveProfile, settings, toast } = useApp()
  const project = state.projects.find((p) => p.id === id)
  const quote = state.quotes.find((q) => q.id === id)
  const [tracking, setTracking] = useState(() => ({
    quotedPrice: project?.quotedPrice ?? project?.result.tiers.professional.price ?? 0,
    acceptedPrice: project?.acceptedPrice ?? 0,
    paidAmount: project?.paidAmount ?? 0,
    actualHours: project?.actualHours ?? 0,
  }))

  if (!project && quote) {
    const price = quote.result.tiers.recommended.price
    return (
      <div className="page">
        <TopBar
          title={quote.input.title || quote.serviceName[lang]}
          onBack={() => go('/projects')}
          action={<Badge tone={statusTone(quote.status)}>{t(`projects.status.${quote.status}`)}</Badge>}
        />
        <Card className="mb-3">
          <div className="flex items-center justify-between text-[11.5px] text-muted">
            <span>
              {t('quote.number')} {quote.quoteNumber}
            </span>
            <span>{date(quote.createdAt)}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label={t('tier.minimum')} value={money(quote.result.tiers.minimum.price, quote.result.currency)} />
            <Stat label={t('tier.recommended')} value={money(price, quote.result.currency)} tone="accent" />
            <Stat label={t('tier.premium')} value={money(quote.result.tiers.premium.price, quote.result.currency)} />
          </div>
          {quote.demo ? (
            <div className="mt-3">
              <Callout tone="info">{t('common.demo_note')}</Callout>
            </div>
          ) : null}
        </Card>

        <Card className="mb-3">
          <SectionLabel>{t('projects.status_label')}</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((status) => {
              const active = status === quote.status
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    if (active) return
                    updateQuote(quote.id, { status })
                    toast(t('projects.status_set', { status: t(`projects.status.${status}`) }))
                  }}
                  className={`rounded-full border px-3.5 py-1.5 text-[12px] ${active ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-muted'}`}
                >
                  {t(`projects.status.${status}`)}
                </button>
              )
            })}
          </div>
          {quote.status === 'accepted' || quote.status === 'completed' ? (
            <div className="mt-3">
              <Button
                size="sm"
                full
                variant="secondary"
                icon="check"
                onClick={() => {
                  updateQuote(quote.id, { paidAmount: price, status: 'completed' })
                  toast(t('projects.paid_full', { value: money(price, quote.result.currency) }))
                }}
              >
                {t('projects.record_payment', { value: money(price, quote.result.currency) })}
              </Button>
            </div>
          ) : null}
        </Card>

        <div className="lg:max-w-[260px]">
          <Button full variant="secondary" icon="print" onClick={() => go(`/quote-doc/${quote.id}`)}>
            {t('doc.open')}
          </Button>
        </div>

        {quote.items && quote.items.length > 0 ? (
          <Card className="mb-3">
            <SectionLabel>{t('li.title')}</SectionLabel>
            {quote.items.map((item) => (
              <Row
                key={item.id}
                label={item.description || t('li.description')}
                value={money((Number(item.qty) || 0) * (Number(item.unitPrice) || 0), quote.result.currency)}
                hint={`${num(item.qty)} × ${money(item.unitPrice, quote.result.currency)}`}
              />
            ))}
            <Row
              label={t('li.total')}
              value={money(quote.items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0), 0), quote.result.currency)}
              strong
            />
          </Card>
        ) : null}

        <Card className="mb-3">
          <SectionLabel>{t('projects.track')}</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('projects.quoted_price')}>
              <NumberInput
                value={tracking.quotedPrice}
                onChange={(v) => setTracking((c) => ({ ...c, quotedPrice: v }))}
                suffix={quote.result.currency}
                step={50}
              />
            </Field>
            <Field label={t('projects.accepted_price')}>
              <NumberInput
                value={tracking.acceptedPrice}
                onChange={(v) => setTracking((c) => ({ ...c, acceptedPrice: v }))}
                suffix={quote.result.currency}
                step={50}
              />
            </Field>
            <Field label={t('projects.paid')}>
              <NumberInput
                value={tracking.paidAmount}
                onChange={(v) => setTracking((c) => ({ ...c, paidAmount: v }))}
                suffix={quote.result.currency}
                step={50}
              />
            </Field>
            <Field label={t('projects.actual_hours')}>
              <NumberInput
                value={tracking.actualHours}
                onChange={(v) => setTracking((c) => ({ ...c, actualHours: v }))}
                suffix={t('common.hours')}
                step={0.5}
              />
            </Field>
          </div>
          <div className="mt-3">
            <Button
              size="sm"
              full
              variant="dark"
              onClick={() => {
                updateQuote(quote.id, {
                  quotedPrice: tracking.quotedPrice || null,
                  acceptedPrice: tracking.acceptedPrice || null,
                  paidAmount: tracking.paidAmount || null,
                  actualHours: tracking.actualHours || null,
                })
                toast(t('common.saved'))
              }}
            >
              {t('common.save')}
            </Button>
          </div>
        </Card>

        <Card className="mb-3">
          <SectionLabel>{t('projects.detail')}</SectionLabel>
          <Row label={t('calc.service')} value={quote.serviceName[lang]} />
          <Row label={t('model.title')} value={t(`model.${quote.result.model}`)} />
          <Row label={t('det.client')} value={quote.input.clientName || '—'} />
          <Row label={t('qr.labour_hours')} value={`${num(quote.result.labourHours, 1)} ${t('common.hours')}`} />
          <Row label={t('res.cost')} value={money(quote.result.baseCost, quote.result.currency)} />
          <Row label={t('qr.effective_rate')} value={money(quote.result.effectiveHourlyRate, quote.result.currency)} />
        </Card>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            icon="edit"
            onClick={() => {
              setDraftQuote({ input: quote.input, editingId: quote.id, demo: quote.demo })
              go('/new')
            }}
          >
            {t('res.edit')}
          </Button>
          <Button
            variant="secondary"
            icon="copy"
            onClick={() => {
              setDraftQuote({
                input: { ...quote.input, title: `${quote.input.title || quote.serviceName[lang]} · ${t('quote.copy_suffix')}` },
                demo: false,
              })
              toast(t('quote.copied'))
              go('/new')
            }}
          >
            {t('quote.duplicate')}
          </Button>
          <Button
            variant="danger"
            icon="trash"
            onClick={() => {
              if (window.confirm(t('common.confirm_delete'))) {
                removeQuote(quote.id)
                go('/projects')
              }
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="page">
        <TopBar title={t('error.not_found')} onBack={() => go('/projects')} />
        <EmptyState title={t('error.not_found')} body={t('projects.empty')} />
      </div>
    )
  }

  const hourly = project.result.hourlyCost
  const overheadPct = project.settingsSnapshot.overheadPct
  const actualHours = tracking.actualHours > 0 ? tracking.actualHours : project.result.totalHours
  const actualLabor = actualHours * hourly
  const actualCost = actualLabor + project.result.directExpenses + actualLabor * overheadPct
  const realProfit = tracking.paidAmount > 0 ? tracking.paidAmount - actualCost : 0
  const hoursDiff = tracking.actualHours > 0 ? tracking.actualHours - project.result.totalHours : 0

  const persist = () => {
    updateProject(project.id, {
      quotedPrice: tracking.quotedPrice || null,
      acceptedPrice: tracking.acceptedPrice || null,
      paidAmount: tracking.paidAmount || null,
      actualHours: tracking.actualHours || null,
    })
    toast(t('common.saved'))
  }

  const duplicate = () => {
    setDraft({ input: project.input, demo: project.demo })
    go('/new')
  }

  return (
    <div className="page">
      <TopBar
        title={project.input.title || t(`svc.${project.input.service}`)}
        onBack={() => go('/projects')}
        action={<Badge tone={statusTone(project.status)}>{t(`projects.status.${project.status}`)}</Badge>}
      />

      <Card className="mb-3">
        <div className="flex items-center justify-between text-[11.5px] text-muted">
          <span>
            {t('quote.number')} {project.quoteNumber}
          </span>
          <span>{date(project.createdAt)}</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label={t('res.minimum')} value={money(project.result.tiers.minimum.price, project.result.currency)} />
          <Stat label={t('res.professional')} value={money(project.result.tiers.professional.price, project.result.currency)} tone="accent" />
          <Stat label={t('res.premium')} value={money(project.result.tiers.premium.price, project.result.currency)} />
        </div>
        {project.demo ? (
          <div className="mt-3">
            <Callout tone="info">{t('common.demo_note')}</Callout>
          </div>
        ) : null}
      </Card>

      <Card className="mb-3">
        <SectionLabel>{t('projects.track')}</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('projects.quoted_price')}>
            <NumberInput value={tracking.quotedPrice} onChange={(v) => setTracking((c) => ({ ...c, quotedPrice: v }))} suffix={project.result.currency} step={50} />
          </Field>
          <Field label={t('projects.accepted_price')}>
            <NumberInput value={tracking.acceptedPrice} onChange={(v) => setTracking((c) => ({ ...c, acceptedPrice: v }))} suffix={project.result.currency} step={50} />
          </Field>
          <Field label={t('projects.paid')}>
            <NumberInput value={tracking.paidAmount} onChange={(v) => setTracking((c) => ({ ...c, paidAmount: v }))} suffix={project.result.currency} step={50} />
          </Field>
          <Field label={t('projects.actual_hours')}>
            <NumberInput value={tracking.actualHours} onChange={(v) => setTracking((c) => ({ ...c, actualHours: v }))} suffix={t('common.hours')} step={0.5} />
          </Field>
        </div>
        <div className="mt-3">
          <Button size="sm" full variant="dark" onClick={persist}>
            {t('common.save')}
          </Button>
        </div>
      </Card>

      <Card className="mb-3">
        <Row label={t('projects.estimated_hours')} value={`${num(project.result.totalHours, 1)} ${t('common.hours')}`} />
        <Row
          label={t('projects.hours_diff')}
          value={tracking.actualHours > 0 ? `${hoursDiff > 0 ? '+' : ''}${num(hoursDiff, 1)} ${t('common.hours')}` : '—'}
        />
        <Row label={t('res.cost')} value={money(actualCost)} />
        <Row label={t('projects.profit')} value={tracking.paidAmount > 0 ? money(realProfit) : '—'} strong />
        <Row label={t('res.margin')} value={tracking.paidAmount > 0 ? pct(realProfit / tracking.paidAmount, 1) : '—'} />
      </Card>

      <Card className="mb-3">
        <SectionLabel>{t('projects.detail')}</SectionLabel>
        <Row label={t('calc.service')} value={t(`svc.${project.input.service}`)} />
        <Row label={t('det.client')} value={project.input.clientName || '—'} />
        <Row label={t('det.revisions')} value={num(project.input.revisions)} />
        <Row label={t('det.license')} value={t(`det.license.${project.input.license}`)} />
        <Row label={t('det.expenses')} value={money(project.result.directExpenses)} />
        <Row label={t('det.hours')} value={`${num(project.result.totalHours, 1)} ${t('common.hours')}`} />
        <Row label={t('ctx.currency')} value={project.result.currency} />
        {project.input.notes ? <Row label={t('det.notes')} value={project.input.notes} /> : null}
      </Card>

      <div className="mb-3 flex flex-wrap gap-2">
        {STATUSES.filter((status) => status !== project.status).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => updateProject(project.id, { status })}
            className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] text-muted"
          >
            {t(`projects.mark_${status}`)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" icon="print" onClick={() => go(`/quote/${project.id}`)}>
          {t('res.quote')}
        </Button>
        <Button
          variant="secondary"
          icon="edit"
          onClick={() => {
            setDraft({ input: project.input, editingId: project.id, demo: project.demo })
            go('/new')
          }}
        >
          {t('res.edit')}
        </Button>
        <Button variant="secondary" icon="copy" onClick={duplicate}>
          {t('common.duplicate')}
        </Button>
        <Button
          variant="danger"
          icon="trash"
          onClick={() => {
            if (window.confirm(t('common.confirm_delete'))) {
              removeProject(project.id)
              go('/projects')
            }
          }}
        >
          {t('common.delete')}
        </Button>
      </div>
    </div>
  )
}
