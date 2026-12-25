import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { COUNTRIES, LEVELS, SERVICES } from '../engine/catalog'
import { computeHourlyCost } from '../engine/pricing'
import type { Country, Currency, ExperienceLevel, ServiceId } from '../engine/types'
import { Button, Card, Field, NumberInput, Segmented, StepDots, TextInput } from '../ui'
import { newProfile } from '../data/store'

export default function Onboarding() {
  const { t, go, saveProfile, profile, money, toast } = useApp()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(() => profile ?? newProfile({ name: '' }))
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setError(null)
    setForm((current) => ({ ...current, [key]: value }))
  }

  const hourly = useMemo(() => {
    try {
      return computeHourlyCost(form)
    } catch {
      return 0
    }
  }, [form])

  const next = () => {
    if (step === 0) {
      if (!form.name.trim()) return setError(t('onb.error_name'))
    }
    if (step === 3) {
      if (form.monthlyHours <= 0) return setError(t('onb.error_hours'))
      if (form.billableHours > form.monthlyHours) return setError(t('onb.error_billable'))
      saveProfile(form)
      toast(t('profile.saved'))
      go('/home')
      return
    }
    setStep((s) => Math.min(3, s + 1))
  }

  return (
    <div className="flex min-h-[100dvh] flex-col page lg:min-h-0">
      <div className="mb-6 flex items-center justify-between">
        <button type="button" onClick={() => (step === 0 ? go('/welcome') : setStep(step - 1))} className="text-[13px] text-muted">
          {t('common.back')}
        </button>
        <StepDots total={4} current={step} />
        <span className="text-[11px] text-muted tabnum">
          {step + 1}/4
        </span>
      </div>

      <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{t('onb.title')}</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t('onb.subtitle')}</p>

      <div className="mt-6 flex-1 space-y-4 lg:max-w-[640px] lg:flex-none">
        {step === 0 ? (
          <div className="space-y-4 rise">
            <Field label={t('onb.name')}>
              <TextInput value={form.name} onChange={(v) => set('name', v)} placeholder={t('onb.name_ph')} />
            </Field>
            <Field label={t('onb.country')}>
              <Segmented<Country>
                options={COUNTRIES.map((c) => ({ value: c.id, label: t(`country.${c.id}`) }))}
                value={form.country}
                onChange={(country) => {
                  const currency = COUNTRIES.find((c) => c.id === country)?.currency ?? 'EGP'
                  setForm((current) => ({ ...current, country, currency }))
                }}
              />
            </Field>
            <Field label={t('onb.currency')}>
              <Segmented<Currency>
                options={[
                  { value: 'EGP', label: 'EGP — جنيه' },
                  { value: 'SAR', label: 'SAR — ريال' },
                ]}
                value={form.currency}
                onChange={(v) => set('currency', v)}
              />
            </Field>
            <Field label={t('onb.specialization')}>
              <select
                className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
                value={form.specialization}
                onChange={(e) => set('specialization', e.target.value as ServiceId)}
              >
                {SERVICES.map((service) => (
                  <option key={service.id} value={service.id}>
                    {t(`svc.${service.id}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4 rise">
            <Field label={t('onb.years')}>
              <NumberInput value={form.yearsExperience} onChange={(v) => set('yearsExperience', v)} suffix={t('common.years')} max={60} />
            </Field>
            <Field label={t('onb.level')}>
              <Segmented<ExperienceLevel>
                options={LEVELS.map((level) => ({ value: level, label: t(`level.${level}`) }))}
                value={form.level}
                onChange={(v) => set('level', v)}
              />
            </Field>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4 rise">
            <Field label={t('onb.expenses')} hint={t('onb.expenses_help', { currency: form.currency })}>
              <NumberInput value={form.monthlyExpenses} onChange={(v) => set('monthlyExpenses', v)} suffix={form.currency} step={100} />
            </Field>
            <Field label={t('onb.income')} hint={t('onb.income_help')}>
              <NumberInput value={form.targetMonthlyIncome} onChange={(v) => set('targetMonthlyIncome', v)} suffix={form.currency} step={100} />
            </Field>
            <Field label={t('onb.current_rate')} hint={t('onb.current_rate_help')}>
              <NumberInput value={form.currentHourlyRate} onChange={(v) => set('currentHourlyRate', v)} suffix={`${form.currency} / h`} step={10} />
            </Field>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4 rise">
            <Field label={t('onb.monthly_hours')} hint={t('onb.monthly_hours_help')}>
              <NumberInput value={form.monthlyHours} onChange={(v) => set('monthlyHours', v)} suffix={t('common.hours')} max={400} />
            </Field>
            <Field label={t('onb.billable_hours')} hint={t('onb.billable_hours_help')}>
              <NumberInput value={form.billableHours} onChange={(v) => set('billableHours', v)} suffix={t('common.hours')} max={400} />
            </Field>
            <Card className="bg-ink text-white" padded>
              <div className="text-[11px] uppercase tracking-[0.16em] text-white/60">{t('home.hourly')}</div>
              <div className="numeral mt-1 text-[30px] font-semibold">{money(hourly, form.currency)}</div>
              <div className="mt-1 text-[11.5px] text-white/60">{t('home.hourly_help')}</div>
            </Card>
          </div>
        ) : null}

        {error ? <p className="text-[12.5px] font-medium text-danger">{error}</p> : null}
      </div>

      <div className="mt-6 space-y-2 lg:max-w-[320px]">
        <Button full onClick={next}>
          {step === 3 ? t('onb.finish') : t('common.continue')}
        </Button>
      </div>
    </div>
  )
}
