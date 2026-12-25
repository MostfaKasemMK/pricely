import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { CLIENT_TYPES, COMPLEXITIES, LICENSES, RESEARCH_LEVELS, SERVICES, serviceById } from '../engine/catalog'
import { computePricing, suggestHours } from '../engine/pricing'
import type { ClientType, Complexity, Country, Currency, License, Research, ServiceId } from '../engine/types'
import { emptyProject, demoProject } from '../data/demo'
import { Badge, Button, Callout, Card, Field, NumberInput, Row, Segmented, StepDots, TextInput, TopBar } from '../ui'
import { Icon } from '../ui/icons'

const STEP_KEYS = ['svc.title', 'det.title', 'ctx.title', 'calc.title']

const SERVICE_CODE: Record<string, string> = {
  logo: 'LG',
  brand: 'BR',
  social: 'SM',
  packaging: 'PK',
  editorial: 'ED',
  uiux: 'UX',
  motion: 'MO',
  illustration: 'IL',
  campaign: 'AD',
  presentation: 'PR',
  custom: 'CU',
}

export default function NewPricing() {
  const { t, go, effectiveProfile, settings, draft, setDraft, isDemoProfile, money, num } = useApp()
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [estimateNote, setEstimateNote] = useState<number | null>(null)
  const [input, setInput] = useState(() => draft?.input ?? (isDemoProfile ? demoProject(effectiveProfile.currency) : emptyProject(effectiveProfile.currency, effectiveProfile.specialization)))

  const service = serviceById(input.service)
  const fxNeeded = input.currency !== effectiveProfile.currency
  const fxRate = settings.fx.rate

  const patch = (changes: Partial<typeof input>) => {
    setError(null)
    setInput((current) => ({ ...current, ...changes }))
  }

  const setService = (id: ServiceId) => {
    const def = serviceById(id)
    setInput((current) => ({
      ...current,
      service: id,
      deliverables: def.defaultDeliverables,
      extras: Object.fromEntries(def.extras.map((extra) => [extra.id, extra.default])),
    }))
    setStep(1)
  }

  const goNext = () => {
    if (step === 1 && input.hours <= 0) {
      setError(t('common.value_required'))
      return
    }
    setStep((current) => Math.min(3, current + 1))
  }

  const calculate = () => {
    const result = computePricing({ profile: effectiveProfile, settings, project: input })
    if (!result) return
    setDraft({ input, editingId: draft?.editingId, demo: isDemoProfile })
    go('/results')
  }

  const preview = useMemo(() => {
    if (input.hours <= 0) return null
    try {
      return computePricing({ profile: effectiveProfile, settings, project: input })
    } catch {
      return null
    }
  }, [input, effectiveProfile, settings])

  return (
    <div className="page">
      <TopBar
        title={t(STEP_KEYS[step])}
        onBack={() => (step === 0 ? go('/home') : setStep(step - 1))}
        action={<StepDots total={4} current={step} />}
      />

      {step === 0 ? (
        <div className="rise">
          <p className="mb-4 text-[13px] text-muted">{t('svc.subtitle')}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {SERVICES.map((item) => {
              const active = item.id === input.service
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setService(item.id)}
                  className={`flex flex-col rounded-[18px] border p-3.5 text-start transition active:scale-[0.985] ${
                    active ? 'border-ink bg-ink text-white' : 'border-line bg-surface'
                  }`}
                >
                  <span className={`mb-2 flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold ${active ? 'bg-white/15 text-white' : 'bg-[#F1F1EE] text-muted'}`}>
                    {SERVICE_CODE[item.id] ?? 'PR'}
                  </span>
                  <span className="text-[13.5px] font-medium leading-tight">{t(`svc.${item.id}`)}</span>
                  <span className={`mt-1 text-[11px] leading-snug ${active ? 'text-white/60' : 'text-muted'}`}>{t(`svc.${item.id}.d`)}</span>
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-4 rise">
          <Field label={t('det.name')}>
            <TextInput value={input.title} onChange={(v) => patch({ title: v })} placeholder={t('det.name_ph')} />
          </Field>
          <Field label={t('det.client')}>
            <TextInput value={input.clientName} onChange={(v) => patch({ clientName: v })} placeholder={t('det.client_ph')} />
          </Field>
          <Field label={t('det.client_type')}>
            <Segmented<ClientType>
              options={CLIENT_TYPES.map((type) => ({ value: type, label: t(`det.client.${type}`) }))}
              value={input.clientType}
              onChange={(v) => patch({ clientType: v, segment: v })}
            />
          </Field>

          {service.extras.length > 0 ? (
            <div className="rounded-[18px] border border-line bg-surface p-4">
              <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted">{t('det.extras')}</div>
              <div className="grid grid-cols-2 gap-3">
                {service.extras.map((extra) => (
                  <Field key={extra.id} label={t(`det.extra.${extra.id}`)}>
                    <NumberInput
                      value={input.extras[extra.id] ?? extra.default}
                      onChange={(v) => patch({ extras: { ...input.extras, [extra.id]: v } })}
                      max={extra.max}
                    />
                  </Field>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <Field label={t('det.deliverables')} hint={t('det.deliverables_help')}>
              <NumberInput value={input.deliverables} onChange={(v) => patch({ deliverables: v })} max={500} />
            </Field>
            <Field label={t('det.revisions')} hint={t('det.revisions_help', { n: settings.includedRevisions })}>
              <NumberInput value={input.revisions} onChange={(v) => patch({ revisions: v })} max={20} />
            </Field>
          </div>

          <Field label={t('det.complexity')}>
            <Segmented<Complexity>
              options={COMPLEXITIES.map((value) => ({ value, label: t(`det.complexity.${value}`) }))}
              value={input.complexity}
              onChange={(v) => patch({ complexity: v })}
              columns={3}
            />
          </Field>

          <Field label={t('det.research')}>
            <Segmented<Research>
              options={RESEARCH_LEVELS.map((value) => ({ value, label: t(`det.research.${value}`) }))}
              value={input.research}
              onChange={(v) => patch({ research: v })}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t('det.deadline')} hint={t('det.deadline_help', { n: settings.urgency.thresholdDays })}>
              <NumberInput value={input.deadlineDays} onChange={(v) => patch({ deadlineDays: v })} suffix={t('common.days')} max={365} />
            </Field>
            <Field label={t('det.expenses')}>
              <NumberInput value={input.expenses} onChange={(v) => patch({ expenses: v })} suffix={effectiveProfile.currency} step={50} />
            </Field>
          </div>

          <Field label={t('det.license')}>
            <select
              className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
              value={input.license}
              onChange={(e) => patch({ license: e.target.value as License })}
            >
              {LICENSES.map((license) => (
                <option key={license} value={license}>
                  {t(`det.license.${license}`)}
                </option>
              ))}
            </select>
          </Field>

          <div className="rounded-[18px] border border-line bg-surface p-4">
            <Field label={t('det.hours')} hint={t('det.hours_help')}>
              <NumberInput
                value={input.hours}
                onChange={(v) => {
                  setEstimateNote(null)
                  patch({ hours: v, hoursSource: 'user' })
                }}
                suffix={t('common.hours')}
                step={0.5}
                max={2000}
              />
            </Field>
            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const hours = suggestHours(input, effectiveProfile, settings)
                  setEstimateNote(hours)
                  patch({ hours, hoursSource: 'estimate' })
                }}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent"
              >
                <Icon name="spark" size={14} />
                {t('det.hours_estimate')}
              </button>
              {input.hoursSource === 'user' && input.hours > 0 ? <Badge tone="success">{t('det.hours_confirmed')}</Badge> : null}
            </div>
            {estimateNote !== null ? (
              <div className="mt-3">
                <Callout tone="info">{t('det.hours_estimated', { hours: num(estimateNote, 1) })}</Callout>
                <button
                  type="button"
                  onClick={() => {
                    setEstimateNote(null)
                    patch({ hoursSource: 'user' })
                  }}
                  className="mt-2 text-[12.5px] font-medium text-ink underline decoration-line underline-offset-4"
                >
                  {t('det.hours_confirmed')}
                </button>
              </div>
            ) : null}
          </div>

          <Field label={t('det.notes')}>
            <textarea
              className="min-h-[80px] w-full rounded-[14px] border border-line bg-surface p-4 text-[15px] outline-none focus:border-accent/60"
              value={input.notes}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </Field>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4 rise">
          <Field label={t('ctx.client_country')}>
            <Segmented<Country>
              options={[
                { value: 'EG', label: t('country.EG') },
                { value: 'SA', label: t('country.SA') },
              ]}
              value={input.clientCountry}
              onChange={(v) => patch({ clientCountry: v })}
            />
          </Field>
          <Field label={t('ctx.market')}>
            <Segmented<Country>
              options={[
                { value: 'EG', label: t('country.EG') },
                { value: 'SA', label: t('country.SA') },
              ]}
              value={input.targetMarket}
              onChange={(v) => patch({ targetMarket: v })}
            />
          </Field>
          <Field label={t('ctx.segment')}>
            <Segmented<ClientType>
              options={CLIENT_TYPES.map((type) => ({ value: type, label: t(`det.client.${type}`) }))}
              value={input.segment}
              onChange={(v) => patch({ segment: v })}
            />
          </Field>
          <Field label={t('ctx.currency')}>
            <Segmented<Currency>
              options={[
                { value: 'EGP', label: 'EGP' },
                { value: 'SAR', label: 'SAR' },
              ]}
              value={input.currency}
              onChange={(v) => patch({ currency: v })}
            />
          </Field>
          {fxNeeded && !fxRate ? (
            <Callout tone="warn">{t('ctx.fx_missing', { from: effectiveProfile.currency, to: input.currency })}</Callout>
          ) : null}
          {fxNeeded && fxRate ? (
            <Callout tone="info">{t('ctx.fx_rate', { from: 'EGP', to: 'SAR', rate: num(fxRate, 4) })}</Callout>
          ) : null}
          <button
            type="button"
            onClick={() => patch({ international: !input.international })}
            className="flex w-full items-center justify-between rounded-[16px] border border-line bg-surface px-4 py-3.5 text-start"
          >
            <span>
              <span className="block text-[13.5px] font-medium">{t('ctx.international')}</span>
              <span className="mt-0.5 block text-[11.5px] text-muted">{t('ctx.international_help')}</span>
            </span>
            <span className={`flex h-6 w-10 items-center rounded-full p-0.5 transition ${input.international ? 'bg-accent' : 'bg-[#E4E4E0]'}`}>
              <span className={`h-5 w-5 rounded-full bg-white transition ${input.international ? 'translate-x-4 rtl:-translate-x-4' : ''}`} />
            </span>
          </button>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-3 rise">
          <Card>
            <Row label={t('calc.service')} value={t(`svc.${input.service}`)} />
            <Row label={t('det.name')} value={input.title || t(`svc.${input.service}`)} />
            <Row label={t('det.client')} value={input.clientName || '—'} />
            <Row label={t('det.hours')} value={`${num(input.hours, 1)} ${t('common.hours')}`} />
            <Row label={t('det.revisions')} value={num(input.revisions)} />
            <Row label={t('det.complexity')} value={t(`det.complexity.${input.complexity}`)} />
            <Row label={t('det.license')} value={t(`det.license.${input.license}`)} />
            <Row label={t('det.expenses')} value={money(input.expenses)} />
            <Row label={t('ctx.market')} value={t(`country.${input.targetMarket}`)} />
            <Row label={t('ctx.currency')} value={input.currency} />
          </Card>
          {preview ? (
            <Card className="bg-ink text-white">
              <div className="text-[11px] uppercase tracking-[0.16em] text-white/55">{t('res.professional')}</div>
              <div className="numeral mt-1 text-[30px] font-semibold">
                {money(fxNeeded && fxRate ? preview.tiers.professional.price * fxRate : preview.tiers.professional.price, fxNeeded && fxRate ? input.currency : effectiveProfile.currency)}
              </div>
              <div className="mt-1 text-[11.5px] text-white/55">
                {t('res.cost')} {money(preview.baseCost)} · {num(preview.totalHours, 1)} {t('common.hours')}
              </div>
            </Card>
          ) : null}
          <p className="px-1 text-[11.5px] leading-relaxed text-muted">{t('res.margin_explain')}</p>
        </div>
      ) : null}

      {error ? <p className="mt-4 text-[12.5px] font-medium text-danger">{error}</p> : null}

      <div className="mt-6">
        {step < 3 ? (
          <Button full onClick={goNext}>
            {t('common.continue')}
          </Button>
        ) : (
          <Button full onClick={calculate}>
            {t('calc.run')}
          </Button>
        )}
      </div>
    </div>
  )
}
