import { CURRENCIES, en, listLanguages, missingKeys } from '../i18n'
import { useState } from 'react'
import { useApp } from '../app/context'
import { BRAND } from '../brand'
import { analyseWorth } from '../engine/pricing'
import { applyBackup, backupFileName, exportBackup, parseBackup } from '../data/backup'
import type { AppSettings, Lang } from '../engine/types'
import { Badge, Button, Callout, Card, Field, NumberInput, Row, SectionLabel, Segmented, Stat, TextInput, TopBar } from '../ui'
import { Icon } from '../ui/icons'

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

export function PricingFactorsForm({ onSaved }: { onSaved?: () => void }) {
  const { t, settings, updateSettings, logAudit, toast, effectiveProfile } = useApp()
  const baseCurrency = effectiveProfile.currency
  const [form, setForm] = useState<AppSettings>(settings)

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => setForm((current) => ({ ...current, [key]: value }))

  const save = () => {
    updateSettings({
      targetMargin: form.targetMargin,
      minimumMargin: form.minimumMargin,
      premiumMultiplier: form.premiumMultiplier,
      overheadPct: form.overheadPct,
      includedRevisions: form.includedRevisions,
      revisionRoundHours: form.revisionRoundHours,
      urgency: form.urgency,
      minSampleSize: form.minSampleSize,
      minConfidence: form.minConfidence,
      fx: form.fx,
      fxRates: form.fxRates,
      quoteValidityDays: form.quoteValidityDays,
      paymentTerms: form.paymentTerms,
    })
    logAudit('settings_update', 'pricing_factors', `margin ${form.targetMargin}, min ${form.minimumMargin}, premium ${form.premiumMultiplier}`)
    toast(t('profile.saved'))
    onSaved?.()
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('profile.margin')}>
          <NumberInput
            value={Math.round(form.targetMargin * 1000) / 10}
            onChange={(v) => set('targetMargin', Math.min(0.95, Math.max(0, v / 100)))}
            suffix="%"
            max={95}
            step={1}
          />
        </Field>
        <Field label={t('profile.min_margin')}>
          <NumberInput
            value={Math.round(form.minimumMargin * 1000) / 10}
            onChange={(v) => set('minimumMargin', Math.min(0.95, Math.max(0, v / 100)))}
            suffix="%"
            max={95}
            step={1}
          />
        </Field>
        <Field label={t('profile.premium')}>
          <NumberInput value={form.premiumMultiplier} onChange={(v) => set('premiumMultiplier', Math.max(1, v))} suffix="×" step={0.05} min={1} max={5} />
        </Field>
        <Field label={t('profile.included_revisions')}>
          <NumberInput value={form.includedRevisions} onChange={(v) => set('includedRevisions', v)} max={20} />
        </Field>
        <Field label={t('profile.revision_hours')}>
          <NumberInput value={form.revisionRoundHours} onChange={(v) => set('revisionRoundHours', v)} step={0.5} max={40} />
        </Field>
        <Field label={t('profile.overhead')} hint={t('profile.overhead_help')}>
          <NumberInput
            value={Math.round(form.overheadPct * 1000) / 10}
            onChange={(v) => set('overheadPct', Math.min(0.5, Math.max(0, v / 100)))}
            suffix="%"
            max={50}
            step={1}
          />
        </Field>
      </div>

      <div className="rounded-[16px] border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium">{t('profile.urgency')}</span>
          <button
            type="button"
            onClick={() => set('urgency', { ...form.urgency, enabled: !form.urgency.enabled })}
            className={`flex h-6 w-10 items-center rounded-full p-0.5 transition ${form.urgency.enabled ? 'bg-accent' : 'bg-[#E4E4E0]'}`}
          >
            <span className={`h-5 w-5 rounded-full bg-white transition ${form.urgency.enabled ? 'translate-x-4 rtl:-translate-x-4' : ''}`} />
          </button>
        </div>
        {form.urgency.enabled ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label={t('profile.urgency_days')}>
              <NumberInput value={form.urgency.thresholdDays} onChange={(v) => set('urgency', { ...form.urgency, thresholdDays: v })} max={90} />
            </Field>
            <Field label={t('profile.urgency_pct')}>
              <NumberInput
                value={Math.round(form.urgency.maxPct * 1000) / 10}
                onChange={(v) => set('urgency', { ...form.urgency, maxPct: Math.min(1, Math.max(0, v / 100)) })}
                suffix="%"
                max={100}
              />
            </Field>
          </div>
        ) : null}
      </div>

      <div className="rounded-[16px] border border-line bg-surface p-4">
        <div className="mb-1 text-[13px] font-medium">{t('profile.fx')}</div>
        <p className="mb-3 text-[11.5px] text-muted">{t('profile.fx_help')}</p>
        <div className="space-y-2">
          {CURRENCIES.filter((currency) => currency !== baseCurrency).map((currency) => (
            <div key={currency} className="flex items-center gap-2">
              <span className="w-24 shrink-0 text-[12px] text-muted">1 {baseCurrency} = ?</span>
              <NumberInput
                value={form.fxRates?.[currency] ?? 0}
                onChange={(v) => set('fxRates', { ...(form.fxRates ?? {}), [currency]: v > 0 ? v : null })}
                suffix={currency}
                step={0.001}
                max={10000}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[16px] border border-line bg-surface p-4">
        <div className="mb-1 text-[13px] font-medium">{t('doc.settings')}</div>
        <p className="mb-3 text-[11.5px] text-muted">{t('doc.settings_help')}</p>
        <div className="space-y-2">
          <Field label={t('doc.validity')}>
            <NumberInput
              value={form.quoteValidityDays ?? 0}
              onChange={(v) => set('quoteValidityDays', v)}
              suffix={t('common.days')}
              max={365}
            />
          </Field>
          <Field label={t('doc.payment_terms')}>
            <TextInput value={form.paymentTerms ?? ''} onChange={(v) => set('paymentTerms', v)} placeholder={t('doc.payment_ph')} />
          </Field>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label={t('market.sample')} hint="min">
          <NumberInput value={form.minSampleSize} onChange={(v) => set('minSampleSize', v)} max={1000} />
        </Field>
        <Field label={t('market.confidence')} hint="min 0–1">
          <NumberInput value={form.minConfidence} onChange={(v) => set('minConfidence', Math.min(1, Math.max(0, v)))} step={0.05} max={1} />
        </Field>
      </div>

      <Button full variant="dark" onClick={save}>
        {t('common.save')}
      </Button>
    </div>
  )
}

export default function Profile() {
  const { t, tc, go, profile, effectiveProfile, state, money, num, pct, lang, setLang, reset, addFeedback, toast, date, patch, settings, updateSettings } = useApp()
  const languages = listLanguages()

  const importLanguage = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as { code?: string; name?: string; dir?: 'rtl' | 'ltr'; strings?: Record<string, string> }
        const strings = parsed.strings ?? {}
        if (!parsed.code || !parsed.name || !parsed.dir || typeof strings !== 'object') {
          toast(t('lang.invalid'))
          return
        }
        const missing = missingKeys(strings)
        if (missing.length > 0) {
          toast(t('lang.incomplete', { n: missing.length }))
          return
        }
        updateSettings({
          customLanguages: { ...(settings.customLanguages ?? {}), [parsed.code]: { name: parsed.name, dir: parsed.dir, dict: strings } },
          dictLocale: parsed.code,
        })
        toast(t('lang.added', { name: parsed.name }))
      } catch {
        toast(t('lang.invalid'))
      }
    }
    reader.readAsText(file)
  }
  const [feedback, setFeedback] = useState('')
  const [restoreNote, setRestoreNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [showFactors, setShowFactors] = useState(false)
  const worth = analyseWorth(effectiveProfile)

  const exportData = () => {
    download(backupFileName(), exportBackup(state), 'application/json')
    toast(t('backup.exported'))
  }

  const importData = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseBackup(String(reader.result ?? ''))
      if (!parsed.ok) {
        setRestoreNote({ ok: false, text: t('backup.invalid') })
        return
      }
      patch((current) => applyBackup(current, parsed.state))
      setRestoreNote({ ok: true, text: t('backup.imported') })
    }
    reader.onerror = () => setRestoreNote({ ok: false, text: t('backup.invalid') })
    reader.readAsText(file)
  }

  return (
    <div className="page">
      <TopBar title={t('profile.title')} action={<Badge tone="muted">{BRAND.name}</Badge>} />

      <div className="lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
      <Card className="mb-3 lg:col-span-2">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-[17px] font-semibold text-white">
            {(profile?.name || 'D').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[16px] font-semibold">{profile?.name || t('common.demo')}</div>
            <div className="text-[12px] text-muted">
              {profile ? `${t(`svc.${profile.specialization || 'custom'}`)} · ${t(`level.${profile.level}`)} · ${num(profile.yearsExperience)} ${t('common.years')}` : t('welcome.demo')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => go('/onboarding')}
            className="ms-auto flex h-9 w-9 items-center justify-center rounded-full border border-line"
            aria-label={t('common.edit')}
          >
            <Icon name="edit" size={15} />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
          <Stat label={t('home.hourly')} value={money(worth.sustainableHourly)} />
          <Stat label={t('worth.current')} value={money(worth.currentHourly)} />
        </div>
      </Card>

      <Card className="mb-3">
        <SectionLabel>{t('profile.account')}</SectionLabel>
        <Row label={t('onb.country')} value={t(`country.${effectiveProfile.country}`)} />
        <Row label={t('onb.currency')} value={effectiveProfile.currency} />
        <Row label={t('onb.expenses')} value={money(effectiveProfile.monthlyExpenses)} />
        <Row label={t('onb.income')} value={money(effectiveProfile.targetMonthlyIncome)} />
        <Row label={t('onb.monthly_hours')} value={num(effectiveProfile.monthlyHours)} />
        <Row label={t('onb.billable_hours')} value={num(effectiveProfile.billableHours)} />
        <button type="button" onClick={() => go('/onboarding')} className="mt-2 text-[12.5px] font-medium text-accent">
          {t('worth.edit')}
        </button>
      </Card>

      <Card className="mb-3">
        <SectionLabel>{t('profile.language')}</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {languages.map((language) => {
            const active = language.builtIn ? lang === language.code && !settings.dictLocale : settings.dictLocale === language.code
            return (
              <button
                key={language.code}
                type="button"
                onClick={() => {
                  if (language.builtIn) {
                    setLang(language.code as Lang)
                    updateSettings({ dictLocale: undefined })
                  } else {
                    updateSettings({ dictLocale: language.code })
                  }
                }}
                className={`rounded-full border px-3.5 py-1.5 text-[12.5px] ${active ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-muted'}`}
              >
                {language.name}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-[11px] text-muted">{t('lang.help')}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon="download"
            onClick={() =>
              download('pricely-language-template.json', JSON.stringify({ code: 'fr', name: 'Français', dir: 'ltr', strings: en }, null, 2), 'application/json')
            }
          >
            {t('lang.template')}
          </Button>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-[13px] font-medium">
            <Icon name="upload" size={15} />
            {t('lang.import')}
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) importLanguage(file)
                event.target.value = ''
              }}
            />
          </label>
        </div>
      </Card>

      <Card className="mb-3">
        <button type="button" onClick={() => setShowFactors((v) => !v)} className="flex w-full items-center justify-between">
          <span className="text-[13.5px] font-medium">{t('profile.settings')}</span>
          <Icon name="chevron" size={16} className={`text-muted transition ${showFactors ? 'rotate-90' : 'rtl:rotate-180'}`} />
        </button>
        {showFactors ? (
          <div className="mt-4 rise">
            <PricingFactorsForm />
          </div>
        ) : null}
      </Card>

      <Card className="mb-3">
        <button type="button" onClick={() => go('/worth')} className="flex w-full items-center justify-between">
          <span>
            <span className="block text-[13.5px] font-medium">{t('worth.title')}</span>
            <span className="mt-0.5 block text-[11.5px] text-muted">{t('worth.subtitle')}</span>
          </span>
          <Icon name="chevron" size={16} className="text-muted rtl:rotate-180" />
        </button>
      </Card>

      <Card className="mb-3">
        <SectionLabel>{t('profile.feedback')}</SectionLabel>
        <textarea
          className="min-h-[72px] w-full rounded-[14px] border border-line bg-surface p-3 text-[14px] outline-none focus:border-accent/60"
          value={feedback}
          placeholder={t('profile.feedback_ph')}
          onChange={(event) => setFeedback(event.target.value)}
        />
        <div className="mt-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              if (!feedback.trim()) return
              addFeedback({ id: `fb_${Date.now()}`, at: new Date().toISOString(), message: feedback.trim(), contact: profile?.name ?? '' })
              setFeedback('')
              toast(t('profile.feedback_sent'))
            }}
          >
            {t('profile.feedback')}
          </Button>
        </div>
      </Card>

      <Card className="mb-3">
        <SectionLabel>{t('profile.data')}</SectionLabel>
        <Row
          label={tc('projects.count', state.projects.length + state.quotes.length)}
          value={tc('market.rows', state.benchmarks.length)}
        />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button size="sm" variant="secondary" icon="download" onClick={exportData}>
            {t('common.export')}
          </Button>
          <Button size="sm" variant="secondary" icon="shield" onClick={() => go('/admin')}>
            {t('profile.admin')}
          </Button>
        </div>
        <div className="mt-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-medium">
            <Icon name="upload" size={15} />
            {t('backup.import')}
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) importData(file)
                event.target.value = ''
              }}
            />
          </label>
        </div>
        {restoreNote ? (
          <p
            role="status"
            className={`mt-2 flex items-start gap-1.5 text-[11.5px] font-medium ${restoreNote.ok ? 'text-success' : 'text-danger'}`}
          >
            <span className="mt-px">
              <Icon name={restoreNote.ok ? 'check' : 'warning'} size={13} />
            </span>
            <span>{restoreNote.text}</span>
          </p>
        ) : null}
        <p className="mt-2 text-[11px] text-muted">{t('backup.help')}</p>
        <div className="mt-3">
          <Button
            size="sm"
            full
            variant="danger"
            onClick={() => {
              if (window.confirm(t('profile.reset_confirm'))) void reset()
            }}
          >
            {t('profile.reset')}
          </Button>
        </div>
      </Card>

      </div>

      <Callout tone="info">
        {BRAND.name} · {BRAND.product[lang]}. {t('common.demo_note')}
      </Callout>
      <p className="mt-3 text-center text-[10.5px] text-muted">v1.0 · {date(new Date().toISOString())}</p>
    </div>
  )
}
