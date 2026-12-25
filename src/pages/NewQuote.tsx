import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { searchServices } from '../catalog/taxonomy'
import type { ServiceNode } from '../catalog/taxonomy'
import { FIELD_META, fieldsFor, type FieldId } from '../catalog/questions'
import { DEFAULT_QUOTE_INPUT, computeQuote } from '../engine/quote'
import type { QuoteInput } from '../engine/quote'
import type { ClientType, Complexity, License } from '../engine/types'
import { Button, Callout, Card, Field, NumberInput, Row, SectionLabel, Segmented, StepDots, TextInput, TopBar } from '../ui'
import { Icon } from '../ui/icons'

const STEPS = ['entry.title', 'model.title', 'q.essential', 'q.review']

export default function NewQuote() {
  const { t, lang, go, effectiveProfile, settings, draftQuote, setDraftQuote, isDemoProfile, catalog, clients } = useApp()
  const [step, setStep] = useState(0)
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [service, setService] = useState<ServiceNode | null>(
    draftQuote ? catalog.services.find((s) => s.id === draftQuote.input.serviceId) ?? null : null,
  )
  const [input, setInput] = useState<QuoteInput>(() => ({
    ...DEFAULT_QUOTE_INPUT,
    ...(draftQuote?.input ?? {}),
    currency: draftQuote?.input.currency ?? effectiveProfile.currency,
  }))
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const results = useMemo(() => (query.trim().length >= 2 ? searchServices(query, 8, catalog.services) : []), [query, catalog.services])
  const visibleServices = useMemo(
    () => (categoryId ? catalog.services.filter((s) => s.categoryId === categoryId && s.enabled) : []),
    [categoryId],
  )

  const patch = (changes: Partial<QuoteInput>) => {
    setError(null)
    setInput((current) => ({ ...current, ...changes }))
  }

  const pick = (next: ServiceNode) => {
    setService(next)
    setInput((current) => ({ ...current, serviceId: next.id, model: next.defaultModel }))
    setStep(1)
  }

  const fields = service ? fieldsFor(input.model, service.questionSet) : { level1: [], level2: [], level3: [] }

  const calculate = () => {
    if (!service) return
    try {
      computeQuote({ profile: effectiveProfile, settings, service, input })
    } catch {
      setError(t('error.engine'))
      return
    }
    setDraftQuote({ input, demo: isDemoProfile })
    go('/quote-result')
  }

  const unitLabel = (unit?: string, id?: FieldId): string => {
    if (id === 'revisions') return t('unit.times')
    if (!unit) return ''
    if (unit === 'money') return input.currency
    if (unit === 'percent') return '%'
    if (unit === 'hours') return t('common.hours')
    if (unit === 'days') return t('common.days')
    if (unit === 'months') return t('unit.months')
    if (unit === 'area') return t('unit.area')
    if (unit === 'sessions') return t('unit.sessions')
    return service?.unit ? service.unit[lang] : t('unit.units')
  }

  const renderField = (id: FieldId) => {
    const meta = FIELD_META[id]
    const value = input[id as keyof QuoteInput]
    if (meta.kind === 'select') {
      if (id === 'complexity') {
        return (
          <Field key={id} label={t('field.complexity')}>
            <Segmented<Complexity>
              options={(['simple', 'medium', 'complex'] as Complexity[]).map((v) => ({ value: v, label: t(`det.complexity.${v}`) }))}
              value={input.complexity}
              onChange={(v) => patch({ complexity: v })}
              columns={3}
            />
          </Field>
        )
      }
      return (
        <Field key={id} label={t('field.license')}>
          <select
            className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
            value={input.license}
            onChange={(event) => patch({ license: event.target.value as License })}
          >
            {(['personal', 'local', 'regional', 'global', 'exclusive'] as License[]).map((license) => (
              <option key={license} value={license}>
                {t(`det.license.${license}`)}
              </option>
            ))}
          </select>
        </Field>
      )
    }
    if (meta.kind === 'text') {
      return (
        <Field key={id} label={t('field.notes')}>
          <textarea
            className="min-h-[72px] w-full rounded-[14px] border border-line bg-surface p-3 text-[15px]"
            value={input.notes}
            onChange={(event) => patch({ notes: event.target.value })}
          />
        </Field>
      )
    }
    return (
      <Field key={id} label={t(`field.${id}`)}>
        <NumberInput
          value={Number(value) || 0}
          onChange={(v) => patch({ [id]: v } as Partial<QuoteInput>)}
          suffix={unitLabel(meta.unit, id)}
          step={meta.step ?? 1}
          max={meta.max ?? 1000000}
        />
      </Field>
    )
  }

  return (
    <div className="page">
      <TopBar
        title={t(STEPS[step])}
        onBack={() => (step === 0 ? go('/home') : setStep(step - 1))}
        action={<StepDots total={4} current={step} />}
      />

      {step === 0 ? (
        <div className="rise">
          <h1 className="text-[24px] font-semibold tracking-[-0.02em]">{t('entry.headline')}</h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t('entry.sub')}</p>

          <div className="relative mt-4">
            <div className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-muted">
              <Icon name="chart" size={16} />
            </div>
            <input
              className="h-12 w-full rounded-[14px] border border-line bg-surface ps-11 pe-4 text-[15px] outline-none focus:border-accent/60"
              value={query}
              placeholder={t('entry.search_ph')}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          {query.trim().length >= 2 ? (
            <div className="mt-3 space-y-2 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">
              {results.length === 0 ? (
                <Callout tone="info">{t('entry.no_results')}</Callout>
              ) : (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => pick(item)}
                    className="flex w-full items-center justify-between rounded-[14px] border border-line bg-surface px-4 py-3 text-start"
                  >
                    <span>
                      <span className="block text-[14px] font-medium">{item.name[lang]}</span>
                      <span className="mt-0.5 block text-[11.5px] text-muted">
                        {catalog.categories.find((c) => c.id === item.categoryId)?.name[lang]} · {t(`model.${item.defaultModel}`)}
                      </span>
                    </span>
                    <Icon name="chevron" size={15} className="text-muted rtl:rotate-180" />
                  </button>
                ))
              )}
            </div>
          ) : null}

          <div className="mt-6">
            <SectionLabel>{t('entry.categories')}</SectionLabel>
            <div className="grid gap-2.5 lg:grid-cols-2">
              {catalog.categories.filter((c) => c.enabled).map((category) => {
                const active = category.id === categoryId
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setCategoryId(active ? null : category.id)}
                    className={`flex items-center gap-3 rounded-[18px] border p-4 text-start transition ${
                      active ? 'border-ink bg-ink text-white' : 'border-line bg-surface'
                    }`}
                  >
                    <span className={`flex h-10 w-10 items-center justify-center rounded-full ${active ? 'bg-white/15' : 'bg-[#F1F1EE] text-muted'}`}>
                      <Icon name={category.icon} size={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium">{category.name[lang]}</span>
                      <span className={`mt-0.5 block text-[11.5px] ${active ? 'text-white/60' : 'text-muted'}`}>{category.description[lang]}</span>
                    </span>
                    <span className="ms-auto text-[11px] tabnum opacity-60">
                      {catalog.services.filter((s) => s.categoryId === category.id && s.enabled).length}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {categoryId ? (
            <div className="mt-4 space-y-2 rise lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">
              {visibleServices.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => pick(item)}
                  className="flex w-full items-center justify-between rounded-[14px] border border-line bg-surface px-4 py-3 text-start"
                >
                  <span className="text-[13.5px]">{item.name[lang]}</span>
                  <Icon name="chevron" size={14} className="text-muted rtl:rotate-180" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {step === 1 && service ? (
        <div className="space-y-4 rise lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0">
          <Card className="bg-ink text-white lg:col-span-2">
            <div className="text-[11px] uppercase tracking-[0.16em] text-white/55">{t('model.selected_service')}</div>
            <div className="mt-1 text-[17px] font-semibold">{service.name[lang]}</div>
          </Card>

          <div>
          <Field label={t('model.title')} hint={t('model.help')}>
            <div className="grid gap-2">
              {service.models.map((model) => {
                const active = input.model === model
                return (
                  <button
                    key={model}
                    type="button"
                    onClick={() => patch({ model })}
                    className={`flex items-center justify-between rounded-[14px] border px-4 py-3 text-start ${
                      active ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
                    }`}
                  >
                    <span className={active ? 'text-[13.5px] font-medium text-accent' : 'text-[13.5px]'}>{t(`model.${model}`)}</span>
                    {active ? <Icon name="check" size={16} className="text-accent" /> : null}
                  </button>
                )
              })}
            </div>
          </Field>
          </div>

          <div className="space-y-4">
          <Field label={t('det.name')}>
            <TextInput value={input.title} onChange={(v) => patch({ title: v })} placeholder={t('det.name_ph')} />
          </Field>
          <Field label={t('det.client')} hint={clients.length > 0 ? t('cl.pick_hint') : undefined}>
            {clients.length > 0 ? (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {clients.slice(0, 6).map((client) => {
                  const active = input.clientId === client.id
                  return (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => patch({ clientId: active ? undefined : client.id, clientName: active ? '' : client.name, clientType: client.type })}
                      className={`rounded-full border px-3 py-1.5 text-[12px] ${active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-muted'}`}
                    >
                      {client.name}
                    </button>
                  )
                })}
              </div>
            ) : null}
            <TextInput
              value={input.clientName}
              onChange={(v) => patch({ clientName: v, clientId: undefined })}
              placeholder={t('det.client_ph')}
            />
          </Field>
          <Field label={t('det.client_type')}>
            <Segmented<ClientType>
              options={(['startup', 'small', 'medium', 'enterprise'] as ClientType[]).map((type) => ({ value: type, label: t(`det.client.${type}`) }))}
              value={input.clientType}
              onChange={(v) => patch({ clientType: v })}
            />
          </Field>
          </div>
        </div>
      ) : null}

      {step === 2 && service ? (
        <div className="space-y-4 rise lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
          <Card>
            <SectionLabel>{t('q.essential')}</SectionLabel>
            <div className="grid grid-cols-2 gap-3">{fields.level1.map(renderField)}</div>
          </Card>

          {fields.level2.length > 0 ? (
            <Card>
              <SectionLabel>{t('q.relevant')}</SectionLabel>
              <div className="grid grid-cols-2 gap-3">{fields.level2.map(renderField)}</div>
            </Card>
          ) : null}

          <Card className="lg:col-span-2">
            <button type="button" onClick={() => setShowAdvanced((v) => !v)} className="flex w-full items-center justify-between">
              <span className="text-[13.5px] font-medium">{t('q.advanced')}</span>
              <Icon name="chevron" size={16} className={`text-muted transition ${showAdvanced ? 'rotate-90' : 'rtl:rotate-180'}`} />
            </button>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{t('q.advanced_help')}</p>
            {showAdvanced ? <div className="mt-3 grid grid-cols-2 gap-3">{fields.level3.map(renderField)}</div> : null}
          </Card>
        </div>
      ) : null}

      {step === 3 && service ? (
        <div className="space-y-3 rise">
          <Card>
            <div className="lg:grid lg:grid-cols-2 lg:gap-x-10">
            <Row label={t('calc.service')} value={service.name[lang]} />
            <Row label={t('model.title')} value={t(`model.${input.model}`)} />
            <Row label={t('det.name')} value={input.title || '—'} />
            <Row label={t('det.client')} value={input.clientName || '—'} />
            {fields.level1.map((id) => (
              <Row key={id} label={t(`field.${id}`)} value={String(input[id as keyof QuoteInput] ?? 0)} />
            ))}
            <Row label={t('det.complexity')} value={t(`det.complexity.${input.complexity}`)} />
            </div>
          </Card>
          <Callout tone="info">{t('q.assumptions_note')}</Callout>
        </div>
      ) : null}

      {error ? <p className="mt-4 text-[12.5px] font-medium text-danger">{error}</p> : null}

      <div className="mt-6 space-y-2 lg:max-w-[360px]">
        {step < 3 ? (
          <Button full onClick={() => setStep((s) => Math.min(3, s + 1))} disabled={step === 0 ? !service : false}>
            {t('common.continue')}
          </Button>
        ) : (
          <Button full onClick={calculate}>
            {t('calc.run')}
          </Button>
        )}
        {step === 2 ? <p className="text-center text-[11.5px] text-muted">{t('q.confidence_hint')}</p> : null}
      </div>
    </div>
  )
}
