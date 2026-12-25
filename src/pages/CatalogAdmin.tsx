import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import type { PricingModel, ServiceNode } from '../catalog/taxonomy'
import { Badge, Button, Callout, Card, Field, NumberInput, Sheet, TextInput } from '../ui'
import { Icon } from '../ui/icons'

const MODELS: PricingModel[] = ['fixed', 'hourly', 'daily', 'unit', 'quantity', 'area', 'session', 'retainer', 'cost_plus', 'custom']

const SET_BY_CATEGORY: Record<string, ServiceNode['questionSet']> = {
  creative: 'creative',
  tech: 'tech',
  production: 'production',
  engineering: 'engineering',
  consulting: 'consulting',
}

const blank = (categoryId: string): ServiceNode => ({
  id: '',
  categoryId,
  name: { ar: '', en: '' },
  synonyms: [],
  models: ['fixed'],
  defaultModel: 'fixed',
  questionSet: SET_BY_CATEGORY[categoryId] ?? 'creative',
  baseHours: 8,
  hoursPerUnit: 0,
  enabled: true,
  custom: true,
})

export default function CatalogTab() {
  const { t, lang, catalog, saveService, deleteService, resetCatalog, toast } = useApp()
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<ServiceNode | null>(null)
  const [synonyms, setSynonyms] = useState('')

  const services = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = catalog.services.filter((s) => !q || s.name.ar.includes(q) || s.name.en.toLowerCase().includes(q) || s.synonyms.some((x) => x.includes(q)))
    return rows
  }, [catalog.services, query])

  const open = (service: ServiceNode) => {
    setForm(service)
    setSynonyms(service.synonyms.join('، '))
  }

  const commit = () => {
    if (!form) return
    const nameAr = form.name.ar.trim()
    const nameEn = form.name.en.trim()
    if (!nameAr && !nameEn) {
      toast(t('svc.need_name'))
      return
    }
    const id = form.id || `svc-${Date.now().toString(36)}`
    saveService({
      ...form,
      id,
      name: { ar: nameAr || nameEn, en: nameEn || nameAr },
      synonyms: synonyms.split(/[،,]/).map((x) => x.trim()).filter(Boolean),
      models: form.models.includes(form.defaultModel) ? form.models : [...form.models, form.defaultModel],
    })
    setForm(null)
    toast(t('svc.saved'))
  }

  const remove = () => {
    if (!form?.id) {
      setForm(null)
      return
    }
    deleteService(form.id)
    setForm(null)
    toast(t('svc.removed'))
  }

  const byCategory = catalog.categories.map((category) => ({
    category,
    items: services.filter((s) => s.categoryId === category.id),
  }))

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" icon="plus" onClick={() => open(blank(catalog.categories[0]?.id ?? 'creative'))}>
          {t('svc.new')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            resetCatalog()
            toast(t('svc.reset_done'))
          }}
        >
          {t('svc.reset')}
        </Button>
      </div>

      <TextInput value={query} onChange={setQuery} placeholder={t('svc.search')} />

      <Callout tone="info">{t('svc.help')}</Callout>

      {byCategory.map(({ category, items }) =>
        items.length === 0 ? null : (
          <Card key={category.id} padded={false}>
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="text-[13px] font-semibold">{category.name[lang]}</span>
              <span className="tabnum text-[12px] text-muted">{items.length}</span>
            </div>
            <div className="divide-y divide-line">
              {items.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => open(service)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium">{service.name[lang]}</span>
                    <span className="block truncate text-[12px] text-muted">
                      {t(`model.${service.defaultModel}`)} · {service.baseHours} {t('common.hours')}
                    </span>
                  </span>
                  {service.enabled ? null : <Badge tone="warn">{t('svc.hidden')}</Badge>}
                  <Icon name="chevron" size={14} />
                </button>
              ))}
            </div>
          </Card>
        ),
      )}

      {services.length === 0 ? <Callout tone="warn">{t('svc.empty')}</Callout> : null}

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? t('svc.edit') : t('svc.new')}>
        {form ? (
          <div className="space-y-3">
            <Field label={t('svc.name_ar')}>
              <TextInput value={form.name.ar} onChange={(v) => setForm({ ...form, name: { ...form.name, ar: v } })} />
            </Field>
            <Field label={t('svc.name_en')}>
              <TextInput value={form.name.en} onChange={(v) => setForm({ ...form, name: { ...form.name, en: v } })} />
            </Field>
            <Field label={t('svc.category')}>
              <select
                className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
                value={form.categoryId}
                onChange={(event) =>
                  setForm({ ...form, categoryId: event.target.value, questionSet: SET_BY_CATEGORY[event.target.value] ?? form.questionSet })
                }
              >
                {catalog.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name[lang]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('svc.model')} hint={t('svc.model_hint')}>
              <select
                className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
                value={form.defaultModel}
                onChange={(event) => setForm({ ...form, defaultModel: event.target.value as PricingModel })}
              >
                {MODELS.map((model) => (
                  <option key={model} value={model}>
                    {t(`model.${model}`)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('svc.base_hours')}>
                <NumberInput value={form.baseHours} onChange={(v) => setForm({ ...form, baseHours: v })} suffix={t('common.hours')} />
              </Field>
              <Field label={t('svc.hours_per_unit')}>
                <NumberInput value={form.hoursPerUnit} onChange={(v) => setForm({ ...form, hoursPerUnit: v })} step={0.5} suffix={t('common.hours')} />
              </Field>
            </div>
            <Field label={t('svc.unit_ar')} hint={t('svc.unit_hint')}>
              <TextInput
                value={form.unit?.ar ?? ''}
                onChange={(v) => setForm({ ...form, unit: v ? { ar: v, en: form.unit?.en ?? v } : undefined })}
              />
            </Field>
            <Field label={t('svc.synonyms')} hint={t('svc.synonyms_hint')}>
              <TextInput value={synonyms} onChange={setSynonyms} />
            </Field>
            <button
              type="button"
              onClick={() => setForm({ ...form, enabled: !form.enabled })}
              className={`flex w-full items-center justify-between rounded-[14px] border border-line px-4 py-3 text-[14px] ${form.enabled ? 'bg-surface' : 'bg-[#F6F6F3] text-muted'}`}
            >
              <span>{t('svc.enabled')}</span>
              <span className={`h-5 w-9 rounded-full p-0.5 ${form.enabled ? 'bg-accent' : 'bg-line'}`}>
                <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${form.enabled ? 'translate-x-4' : ''}`} />
              </span>
            </button>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button onClick={commit}>{t('common.save')}</Button>
              <Button variant="ghost" onClick={remove}>
                {form.id ? t('common.delete') : t('common.cancel')}
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  )
}
