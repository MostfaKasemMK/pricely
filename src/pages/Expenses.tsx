import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { CURRENCIES } from '../i18n'
import { uid } from '../data/store'
import { sumInBase } from '../engine/fx'
import type { Currency, Expense, ExpenseCategory } from '../engine/types'
import { Badge, Button, Callout, Card, Field, NumberInput, Row, SectionLabel, Sheet, TextInput, TopBar } from '../ui'

const CATEGORIES: ExpenseCategory[] = ['software', 'rent', 'equipment', 'marketing', 'salary', 'other']

const blank = (currency: Currency): Expense => ({
  id: '',
  label: '',
  amount: 0,
  currency,
  category: 'software',
  date: new Date().toISOString().slice(0, 10),
  recurring: true,
  notes: '',
  createdAt: '',
})

export default function Expenses() {
  const { t, go, expenses, saveExpense, deleteExpense, effectiveProfile, saveProfile, profile, money, num, toast, lang, settings } = useApp()
  const [form, setForm] = useState<Expense | null>(null)

  const totals = useMemo(() => {
    const base = effectiveProfile.currency
    const rates = settings.fxRates ?? {}
    const monthly = sumInBase(
      expenses.filter((e) => e.recurring).map((e) => ({ amount: Number(e.amount) || 0, currency: e.currency })),
      base,
      rates,
    )
    const oneOff = sumInBase(
      expenses.filter((e) => !e.recurring).map((e) => ({ amount: Number(e.amount) || 0, currency: e.currency })),
      base,
      rates,
    )
    return { monthly: monthly.total, oneOff: oneOff.total, missing: monthly.missing.concat(oneOff.missing.filter((c) => !monthly.missing.includes(c))) }
  }, [expenses, effectiveProfile.currency, settings.fxRates])

  const byCategory = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        category,
        total: sumInBase(
          expenses.filter((e) => e.category === category && e.recurring).map((e) => ({ amount: Number(e.amount) || 0, currency: e.currency })),
          effectiveProfile.currency,
          settings.fxRates ?? {},
        ).total,
      })).filter((row) => row.total > 0),
    [expenses, effectiveProfile.currency, settings.fxRates],
  )

  const commit = () => {
    if (!form) return
    if (!form.label.trim() || Number(form.amount) <= 0) {
      toast(t('exp.need_values'))
      return
    }
    saveExpense({ ...form, id: form.id || uid('exp'), label: form.label.trim(), createdAt: form.createdAt || new Date().toISOString() })
    setForm(null)
    toast(t('exp.saved'))
  }

  const remove = () => {
    if (form?.id) {
      deleteExpense(form.id)
      toast(t('exp.removed'))
    }
    setForm(null)
  }

  const applyToProfile = () => {
    const base = profile ?? effectiveProfile
    saveProfile({ ...base, monthlyExpenses: Math.round(totals.monthly) })
    toast(t('exp.applied'))
  }

  return (
    <div className="page">
      <TopBar title={t('exp.title')} onBack={() => go('/home')} />

      <div className="mb-3 lg:max-w-[240px]">
        <Button size="sm" icon="plus" onClick={() => setForm(blank(effectiveProfile.currency))} full>
          {t('exp.new')}
        </Button>
      </div>

      <Card>
        <Row label={t('exp.monthly')} value={money(totals.monthly)} strong />
        <Row label={t('exp.oneoff')} value={money(totals.oneOff)} />
        {totals.missing.length > 0 ? <p className="mt-1 text-[11px] text-muted">{t('money.left_out', { list: totals.missing.join('، ') })}</p> : null}
        <Row label={t('exp.profile_value')} value={money(effectiveProfile.monthlyExpenses)} hint={t('exp.profile_hint')} />
      </Card>

      {totals.monthly > 0 && Math.round(totals.monthly) !== effectiveProfile.monthlyExpenses ? (
        <button type="button" onClick={applyToProfile} className="mt-2 w-full">
          <Callout tone="info">{t('exp.apply', { value: money(totals.monthly) })}</Callout>
        </button>
      ) : null}

      {byCategory.length > 0 ? (
        <div className="mt-5">
          <SectionLabel>{t('exp.breakdown')}</SectionLabel>
          <Card>
            {byCategory.map((row) => (
              <Row key={row.category} label={t(`exp.cat.${row.category}`)} value={money(row.total)} />
            ))}
          </Card>
        </div>
      ) : null}

      <div className="mt-5">
        <SectionLabel>{t('exp.list')}</SectionLabel>
        {expenses.length === 0 ? (
          <Callout tone="info">{t('exp.empty')}</Callout>
        ) : (
          <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
            {expenses.map((expense) => (
              <button key={expense.id} type="button" onClick={() => setForm(expense)} className="block w-full text-start">
                <Card>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[14.5px] font-medium">{expense.label}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone="muted">{t(`exp.cat.${expense.category}`)}</Badge>
                        {expense.recurring ? <Badge tone="accent">{t('exp.recurring')}</Badge> : null}
                        <span className="text-[11px] text-muted">{lang === 'ar' ? expense.date : expense.date}</span>
                      </div>
                    </div>
                    <div className="tabnum shrink-0 text-[14px] font-semibold">{money(expense.amount, expense.currency)}</div>
                  </div>
                </Card>
              </button>
            ))}
          </div>
        )}
      </div>

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? t('exp.edit') : t('exp.new')}>
        {form ? (
          <div className="space-y-3">
            <Field label={t('exp.label')}>
              <TextInput value={form.label} onChange={(v) => setForm({ ...form, label: v })} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('exp.amount')}>
                <NumberInput value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} suffix={form.currency} />
              </Field>
              <Field label={t('exp.date')}>
                <input
                  type="date"
                  className="h-12 w-full rounded-[14px] border border-line bg-surface px-4 text-[15px]"
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </Field>
            </div>
            <Field label={t('exp.category')}>
              <select
                className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value as ExpenseCategory })}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {t(`exp.cat.${category}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('exp.currency')}>
              <select
                className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
                value={form.currency}
                onChange={(event) => setForm({ ...form, currency: event.target.value as Currency })}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            </Field>
            <button
              type="button"
              onClick={() => setForm({ ...form, recurring: !form.recurring })}
              className={`flex w-full items-center justify-between rounded-[14px] border border-line px-4 py-3 text-[14px] ${form.recurring ? 'bg-surface' : 'bg-[#F6F6F3] text-muted'}`}
            >
              <span>{t('exp.recurring')}</span>
              <span className={`h-5 w-9 rounded-full p-0.5 ${form.recurring ? 'bg-accent' : 'bg-line'}`}>
                <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${form.recurring ? 'translate-x-4' : ''}`} />
              </span>
            </button>
            <Field label={t('exp.notes')}>
              <textarea
                className="min-h-[64px] w-full rounded-[14px] border border-line bg-surface p-3 text-[15px]"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </Field>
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
