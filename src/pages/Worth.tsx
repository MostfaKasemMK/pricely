import { analyseWorth } from '../engine/pricing'
import { useApp } from '../app/context'
import { Badge, Card, Row, SectionLabel, Stat, TopBar } from '../ui'
import { Icon } from '../ui/icons'

export default function Worth() {
  const { t, go, effectiveProfile, money, num, pct, profile } = useApp()
  const worth = analyseWorth(effectiveProfile)
  const coverage = Math.max(0, Math.min(1, worth.coverageRatio))

  return (
    <div className="page">
      <TopBar
        title={t('worth.title')}
        onBack={() => go('/home')}
        action={
          <div className="flex items-center gap-2">
            <Badge tone="accent">{pct(coverage, 0)}</Badge>
            <button
              type="button"
              onClick={() => go('/onboarding')}
              className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[12px] text-muted transition hover:text-ink"
            >
              <Icon name="edit" size={13} />
              {profile ? t('worth.edit') : t('welcome.start')}
            </button>
          </div>
        }
      />
      <p className="mb-4 text-[13px] text-muted">{t('worth.subtitle')}</p>

      <Card className="mb-3 bg-ink text-white">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/55">{t('worth.sustainable')}</div>
        <div className="numeral mt-1 text-[34px] font-semibold">{money(worth.sustainableHourly)}</div>
        <div className="mt-1 text-[11.5px] text-white/55">
          {t('worth.current')}: {money(worth.currentHourly)} · {t('worth.gap')}: {money(Math.max(0, worth.gapPerHour))}
        </div>
        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-white" style={{ width: `${coverage * 100}%` }} />
          </div>
          <div className="mt-1.5 text-[11px] text-white/50">{t('worth.coverage')}: {pct(coverage, 0)}</div>
        </div>
      </Card>

      <div className="mb-3 grid grid-cols-2 gap-3 rounded-[20px] border border-line bg-surface p-4">
        <Stat label={t('worth.breakeven')} value={money(worth.breakEvenHourly)} />
        <Stat label={t('worth.current')} value={money(worth.currentHourly)} />
        <Stat label={t('worth.required_hours')} value={num(worth.requiredBillableHours, 1)} hint={t('common.hours')} />
        <Stat label={t('worth.available_hours')} value={num(worth.availableBillableHours, 1)} hint={t('common.hours')} />
      </div>

      <SectionLabel>{t('worth.insights')}</SectionLabel>
      <Card className="mb-4">
        <ul className="space-y-2.5">
          {worth.insights.map((insight) => (
            <li key={insight} className="flex gap-2 text-[13px] leading-relaxed">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              {t(insight)}
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t border-line pt-3 text-[11.5px] leading-relaxed text-muted">
          {t('onb.expenses')}: {money(effectiveProfile.monthlyExpenses)} · {t('onb.income')}: {money(effectiveProfile.targetMonthlyIncome)} · {t('onb.billable_hours')}: {num(effectiveProfile.billableHours)}
        </div>
      </Card>

    </div>
  )
}
