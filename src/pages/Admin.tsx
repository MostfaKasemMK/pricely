import { useEffect, useState } from 'react'
import { useApp } from '../app/context'
import { CLIENT_TYPES, COUNTRIES, LEVELS, LICENSES, SERVICES } from '../engine/catalog'
import { hashPin } from '../data/store'
import { CSV_COLUMNS, parseCsv, toCsv } from '../data/csv'
import type { Benchmark, ClientType, Country, Currency, ExperienceLevel, ServiceId } from '../engine/types'
import { Badge, Button, Callout, Card, Field, NumberInput, Row, SectionLabel, Segmented, Sheet, Stat, TextInput, TopBar } from '../ui'
import { Icon } from '../ui/icons'
import { PricingFactorsForm } from './Profile'
import CatalogTab from './CatalogAdmin'

const today = () => new Date().toISOString().slice(0, 10)

const blankBenchmark = (): Benchmark => ({
  id: '',
  country: 'EG',
  city: '',
  model: 'any',
  sourceType: 'public',
  currency: 'EGP',
  service: 'logo',
  level: 'any',
  segment: 'any',
  minPrice: 0,
  medianPrice: 0,
  maxPrice: 0,
  sourceUrl: '',
  collectedAt: today(),
  verifiedAt: null,
  sampleSize: 0,
  confidence: 0,
  methodology: '',
  createdAt: '',
  updatedAt: '',
})

const download = (filename: string, text: string, type: string) => {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Admin() {
  const { t, settings, updateSettings, state, money, num, date, logAudit, addBenchmark, updateBenchmark, removeBenchmark, addBenchmarks, toast } = useApp()
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [wrongTries, setWrongTries] = useState(0)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [tab, setTab] = useState<'services' | 'benchmarks' | 'factors' | 'audit' | 'feedback'>('services')
  const [form, setForm] = useState<Benchmark | null>(null)
  const [csvOpen, setCsvOpen] = useState(false)
  const [csvText, setCsvText] = useState(CSV_COLUMNS.join(','))
  const [csvResult, setCsvResult] = useState<string | null>(null)

  // A wrong passcode buys a short wait, so guessing on a borrowed phone is slow.
  useEffect(() => {
    if (!cooldownUntil) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [cooldownUntil])

  const cooling = cooldownUntil > now
  const cooldownLeft = Math.max(0, Math.ceil((cooldownUntil - now) / 1000))

  const unlock = async () => {
    if (cooling) return
    if (!settings.adminPinHash) {
      if (pin.length < 4) return setError(t('admin.pin'))
      if (pin !== confirmPin) return setError(t('admin.pin_wrong'))
      const hashed = await hashPin(pin)
      updateSettings({ adminPinHash: hashed })
      logAudit('admin_pin_set', 'admin', 'local passcode created')
      setUnlocked(true)
      setError(null)
      return
    }
    const hashed = await hashPin(pin)
    if (hashed !== settings.adminPinHash) {
      const tries = wrongTries + 1
      setWrongTries(tries)
      if (tries >= 5) {
        setCooldownUntil(Date.now() + 30000)
        setNow(Date.now())
        setWrongTries(0)
        logAudit('admin_pin_wrong', 'admin', 'five wrong tries')
      }
      setError(t('admin.pin_wrong'))
      return
    }
    setUnlocked(true)
    setError(null)
    setWrongTries(0)
  }

  if (!unlocked) {
    return (
      <div className="page">
        <TopBar title={t('admin.title')} onBack={() => window.history.back()} />
        <Card>
          <div className="mb-3 flex items-center gap-2 text-[13px] font-medium">
            <Badge tone="warn">{t('admin.locked')}</Badge>
          </div>
          <p className="mb-4 text-[12.5px] leading-relaxed text-muted">
            {settings.adminPinHash ? t('admin.locked_body') : t('admin.set_pin_body')}
          </p>
          <div className="space-y-3">
            <Field label={t('admin.pin')}>
              <TextInput value={pin} onChange={setPin} placeholder="••••" />
            </Field>
            {!settings.adminPinHash ? (
              <Field label={t('admin.set_pin')}>
                <TextInput value={confirmPin} onChange={setConfirmPin} placeholder="••••" />
              </Field>
            ) : null}
            {error ? <p className="text-[12px] font-medium text-danger">{error}</p> : null}
            {cooling ? <p className="text-[12px] font-medium text-warn">{t('admin.pin_cooldown', { seconds: String(cooldownLeft) })}</p> : null}
            <Button full onClick={unlock} disabled={cooling}>
              {settings.adminPinHash ? t('admin.unlock') : t('admin.set_pin')}
            </Button>
            {!settings.adminPinHash ? <p className="text-[11px] leading-relaxed text-muted">{t('admin.pin_no_recovery')}</p> : null}
          </div>
        </Card>
        <p className="mt-3 px-1 text-[11px] leading-relaxed text-muted">{t('admin.pin_note')}</p>
      </div>
    )
  }

  const saveBenchmark = () => {
    if (!form) return
    const problems: string[] = []
    if (!(form.minPrice > 0 && form.medianPrice >= form.minPrice && form.maxPrice >= form.medianPrice)) problems.push(t('admin.bad_prices'))
    if (!/^https?:\/\//.test(form.sourceUrl)) problems.push(t('market.source'))
    if (!(form.sampleSize > 0)) problems.push(t('market.sample'))
    if (!(form.confidence >= 0 && form.confidence <= 1)) problems.push(t('market.confidence'))
    if (problems.length > 0) {
      setError(`${t('admin.invalid')}: ${problems.join(', ')}`)
      return
    }
    const now = new Date().toISOString()
    if (form.id) {
      updateBenchmark({ ...form, updatedAt: now })
      logAudit('benchmark_update', form.id, `${form.service} ${form.country} ${form.minPrice}-${form.maxPrice}`)
    } else {
      const created: Benchmark = { ...form, id: `bm_${Date.now().toString(36)}`, createdAt: now, updatedAt: now }
      addBenchmark(created)
      logAudit('benchmark_create', created.id, `${form.service} ${form.country} ${form.minPrice}-${form.maxPrice}`)
    }
    setForm(null)
    setError(null)
    toast(t('admin.saved'))
  }

  const importCsv = () => {
    const { rows, errors } = parseCsv(csvText)
    if (rows.length > 0) {
      addBenchmarks(rows)
      logAudit('benchmark_import', 'csv', `${rows.length} rows`)
    }
    setCsvResult(t('admin.csv_result', { ok: rows.length, bad: errors.length }))
  }

  const tabs: { key: typeof tab; label: string }[] = [
    { key: 'services', label: t('admin.services') },
    { key: 'benchmarks', label: t('admin.benchmarks') },
    { key: 'factors', label: t('admin.factors') },
    { key: 'audit', label: t('admin.audit') },
    { key: 'feedback', label: t('admin.feedback') },
  ]

  return (
    <div className="page">
      <TopBar
        title={t('admin.title')}
        onBack={() => window.history.back()}
        action={
          <button type="button" onClick={() => setUnlocked(false)} className="text-[12px] text-muted">
            {t('admin.lock')}
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2 pb-1">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] ${tab === item.key ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-muted'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'services' ? <CatalogTab /> : null}

      {tab === 'benchmarks' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" icon="plus" onClick={() => setForm(blankBenchmark())}>
              {t('admin.new_benchmark')}
            </Button>
            <Button size="sm" variant="secondary" icon="upload" onClick={() => setCsvOpen(true)}>
              {t('admin.csv_import')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon="download"
              onClick={() => download('pricely-benchmarks.csv', toCsv(state.benchmarks), 'text/csv')}
            >
              {t('admin.csv_export')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon="copy"
              onClick={async () => {
                await navigator.clipboard.writeText(toCsv(state.benchmarks))
                toast(t('res.copied'))
              }}
            >
              {t('admin.csv_copy')}
            </Button>
          </div>

          {state.benchmarks.length === 0 ? (
            <Callout tone="info" title={t('market.empty_title')}>
              {t('admin.no_rows')}
            </Callout>
          ) : (
            <div className="space-y-2">
              {state.benchmarks.map((benchmark) => (
                <Card key={benchmark.id} className="py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">
                        {t(`svc.${benchmark.service}`)} · {t(`country.${benchmark.country}`)} · {benchmark.currency}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-muted">
                        {benchmark.level === 'any' ? t('market.any') : t(`level.${benchmark.level}`)} · {benchmark.segment === 'any' ? t('market.any') : t(`det.client.${benchmark.segment}`)} · n={num(benchmark.sampleSize)} · c={num(benchmark.confidence, 2)}
                      </div>
                      <div className="mt-1 text-[11.5px] text-muted tabnum">
                        {money(benchmark.minPrice, benchmark.currency)} / {money(benchmark.medianPrice, benchmark.currency)} /{' '}
                        {money(benchmark.maxPrice, benchmark.currency)}
                      </div>
                    </div>
                    <Badge tone={benchmark.verifiedAt ? 'success' : 'warn'}>{benchmark.verifiedAt ? t('market.verified') : t('market.unverified')}</Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Button size="sm" variant="secondary" icon="edit" onClick={() => setForm(benchmark)}>
                      {t('common.edit')}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon="check"
                      onClick={() => {
                        const verifiedAt = benchmark.verifiedAt ? null : new Date().toISOString().slice(0, 10)
                        updateBenchmark({ ...benchmark, verifiedAt })
                        logAudit(verifiedAt ? 'benchmark_verify' : 'benchmark_unverify', benchmark.id, benchmark.sourceUrl)
                      }}
                    >
                      {benchmark.verifiedAt ? t('admin.unverify') : t('admin.verify')}
                    </Button>
                    <button
                      type="button"
                      aria-label={t('common.delete')}
                      title={t('common.delete')}
                      onClick={() => {
                        if (window.confirm(t('admin.delete_confirm'))) {
                          removeBenchmark(benchmark.id)
                          logAudit('benchmark_delete', benchmark.id, benchmark.sourceUrl)
                        }
                      }}
                      className="ms-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-danger/25 text-danger transition hover:bg-danger/5"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                  {benchmark.sourceUrl ? (
                    <a href={benchmark.sourceUrl} target="_blank" rel="noreferrer" className="mt-2 block truncate text-[11px] text-accent underline decoration-accent/30">
                      {benchmark.sourceUrl}
                    </a>
                  ) : null}
                </Card>
              ))}
            </div>
          )}

          <Card>
            <SectionLabel>{t('admin.fields')}</SectionLabel>
            <Row label={t('admin.countries')} value={COUNTRIES.map((c) => c.id).join(' · ')} />
            <Row label={t('admin.currencies')} value="EGP · SAR" />
            <Row label={t('admin.services')} value={`${SERVICES.length}`} />
          </Card>
        </div>
      ) : null}

      {tab === 'factors' ? (
        <Card>
          <SectionLabel>{t('admin.factors')}</SectionLabel>
          <PricingFactorsForm />
        </Card>
      ) : null}

      {tab === 'audit' ? (
        <div className="space-y-2">
          {state.audit.length === 0 ? (
            <Callout tone="info">{t('common.none_yet')}</Callout>
          ) : (
            state.audit.map((entry) => (
              <Card key={entry.id} className="py-3">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium">{entry.action}</span>
                  <span className="text-muted">{date(entry.at)}</span>
                </div>
                <div className="mt-0.5 text-[11.5px] text-muted">
                  {entry.actor} · {entry.target} · {entry.detail}
                </div>
              </Card>
            ))
          )}
        </div>
      ) : null}

      {tab === 'feedback' ? (
        <div className="space-y-2">
          {state.feedback.length === 0 ? (
            <Callout tone="info">{t('common.none_yet')}</Callout>
          ) : (
            state.feedback.map((entry) => (
              <Card key={entry.id} className="py-3">
                <div className="text-[12.5px] leading-relaxed">{entry.message}</div>
                <div className="mt-1 text-[11px] text-muted">
                  {entry.contact || '—'} · {date(entry.at)}
                </div>
              </Card>
            ))
          )}
        </div>
      ) : null}

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? t('admin.edit_benchmark') : t('admin.new_benchmark')}>
        {form ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('market.country')}>
                <Segmented<Country>
                  options={COUNTRIES.map((c) => ({ value: c.id, label: c.id }))}
                  value={form.country}
                  onChange={(v) => setForm({ ...form, country: v, currency: v === 'EG' ? 'EGP' : 'SAR' })}
                />
              </Field>
              <Field label={t('market.service')}>
                <select
                  className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-3 text-[14px]"
                  value={form.service}
                  onChange={(event) => setForm({ ...form, service: event.target.value as ServiceId })}
                >
                  {SERVICES.map((service) => (
                    <option key={service.id} value={service.id}>
                      {t(`svc.${service.id}`)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t('market.level')}>
                <select
                  className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-3 text-[14px]"
                  value={form.level}
                  onChange={(event) => setForm({ ...form, level: event.target.value as ExperienceLevel | 'any' })}
                >
                  <option value="any">{t('market.any')}</option>
                  {LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t('market.segment')}>
                <select
                  className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-3 text-[14px]"
                  value={form.segment}
                  onChange={(event) => setForm({ ...form, segment: event.target.value as ClientType | 'any' })}
                >
                  <option value="any">{t('market.any')}</option>
                  {CLIENT_TYPES.map((segment) => (
                    <option key={segment} value={segment}>
                      {t(`det.client.${segment}`)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Field label={t('market.min')}>
                <NumberInput value={form.minPrice} onChange={(v) => setForm({ ...form, minPrice: v })} />
              </Field>
              <Field label={t('market.median')}>
                <NumberInput value={form.medianPrice} onChange={(v) => setForm({ ...form, medianPrice: v })} />
              </Field>
              <Field label={t('market.max')}>
                <NumberInput value={form.maxPrice} onChange={(v) => setForm({ ...form, maxPrice: v })} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Field label={t('market.city')} hint={t('market.city_hint')}>
                <TextInput value={form.city} onChange={(v) => setForm({ ...form, city: v })} placeholder={form.country === 'EG' ? 'القاهرة' : 'الرياض'} />
              </Field>
              <Field label={t('market.model')}>
                <select
                  className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-3 text-[14px]"
                  value={form.model}
                  onChange={(event) => setForm({ ...form, model: event.target.value as Benchmark['model'] })}
                >
                  <option value="any">{t('market.any')}</option>
                  {(['fixed', 'hourly', 'daily', 'unit', 'quantity', 'area', 'session', 'retainer', 'cost_plus', 'custom'] as const).map((model) => (
                    <option key={model} value={model}>
                      {t(`model.${model}`)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label={t('market.source_type')}>
              <select
                className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-3 text-[14px]"
                value={form.sourceType}
                onChange={(event) => setForm({ ...form, sourceType: event.target.value as Benchmark['sourceType'] })}
              >
                {(['public', 'survey', 'own', 'client', 'other'] as const).map((kind) => (
                  <option key={kind} value={kind}>
                    {t(`market.src.${kind}`)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t('market.source')}>
              <TextInput value={form.sourceUrl} onChange={(v) => setForm({ ...form, sourceUrl: v })} placeholder="https://" />
            </Field>

            <div className="grid grid-cols-2 gap-2">
              <Field label={t('market.collected')}>
                <TextInput value={form.collectedAt} onChange={(v) => setForm({ ...form, collectedAt: v })} placeholder="YYYY-MM-DD" />
              </Field>
              <Field label={t('market.verified')}>
                <TextInput value={form.verifiedAt ?? ''} onChange={(v) => setForm({ ...form, verifiedAt: v || null })} placeholder="YYYY-MM-DD" />
              </Field>
              <Field label={t('market.sample')}>
                <NumberInput value={form.sampleSize} onChange={(v) => setForm({ ...form, sampleSize: v })} max={100000} />
              </Field>
              <Field label={t('market.confidence')} hint="0–1">
                <NumberInput value={form.confidence} onChange={(v) => setForm({ ...form, confidence: v })} step={0.05} max={1} />
              </Field>
            </div>

            <Field label={t('market.methodology')}>
              <textarea
                className="min-h-[64px] w-full rounded-[14px] border border-line bg-surface p-3 text-[14px]"
                value={form.methodology}
                onChange={(event) => setForm({ ...form, methodology: event.target.value })}
              />
            </Field>

            <Field label={t('ctx.currency')}>
              <Segmented<Currency>
                options={[
                  { value: 'EGP', label: 'EGP' },
                  { value: 'SAR', label: 'SAR' },
                ]}
                value={form.currency}
                onChange={(v) => setForm({ ...form, currency: v })}
              />
            </Field>

            {error ? <p className="text-[12px] font-medium text-danger">{error}</p> : null}

            <Button full onClick={saveBenchmark}>
              {t('common.save')}
            </Button>
          </div>
        ) : null}
      </Sheet>

      <Sheet open={csvOpen} onClose={() => setCsvOpen(false)} title={t('admin.csv_import')}>
        <p className="mb-2 text-[11.5px] leading-relaxed text-muted">{t('admin.csv_help')}</p>
        <textarea
          className="min-h-[180px] w-full rounded-[14px] border border-line bg-surface p-3 font-mono text-[11.5px]"
          value={csvText}
          onChange={(event) => setCsvText(event.target.value)}
        />
        {csvResult ? <p className="mt-2 text-[12px] font-medium text-success">{csvResult}</p> : null}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button size="sm" variant="secondary" onClick={() => setCsvText(CSV_COLUMNS.join(','))}>
            {t('admin.fields')}
          </Button>
          <Button size="sm" onClick={importCsv}>
            {t('common.import')}
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
