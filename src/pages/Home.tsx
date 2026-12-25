import { useMemo } from 'react'
import { useApp } from '../app/context'
import { analyseWorth, computeHourlyCost } from '../engine/pricing'
import { sumInBase } from '../engine/fx'
import type { ProjectRecord, QuoteProjectRecord } from '../engine/types'
import { QuoteCard } from './Projects'
import { Badge, Button, Card, EmptyState, Progress, SectionLabel } from '../ui'
import { Icon } from '../ui/icons'

export function statusTone(status: ProjectRecord['status']): 'muted' | 'accent' | 'success' | 'danger' | 'warn' {
  if (status === 'accepted' || status === 'completed') return 'success'
  if (status === 'quoted') return 'accent'
  if (status === 'declined') return 'danger'
  return 'muted'
}

export function ProjectCard({ project, onClick }: { project: ProjectRecord; onClick: () => void }) {
  const { t, money, date } = useApp()
  const price = project.quotedPrice ?? project.acceptedPrice ?? project.result.tiers.professional.price
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 rounded-[16px] border border-line bg-surface px-4 py-3.5 text-start transition active:scale-[0.99]"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate text-[14.5px] font-medium">{project.input.title || t(`svc.${project.input.service}`)}</span>
          {project.demo ? <Badge tone="muted">{t('common.demo')}</Badge> : null}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted">
          <span>{t(`svc.${project.input.service}`)}</span>
          <span>·</span>
          <span>{date(project.createdAt)}</span>
          <Badge tone={statusTone(project.status)}>{t(`projects.status.${project.status}`)}</Badge>
        </div>
      </div>
      <div className="shrink-0 text-end">
        <div className="tabnum text-[15px] font-semibold">{money(price, project.result.currency)}</div>
        <div className="text-[10.5px] text-muted">{t('res.professional')}</div>
      </div>
    </button>
  )
}

export default function Home() {
  const { t, go, profile, state, money, effectiveProfile, isDemoProfile, settings } = useApp()

  const hourly = useMemo(() => {
    try {
      return computeHourlyCost(effectiveProfile)
    } catch {
      return 0
    }
  }, [effectiveProfile])

  const worth = analyseWorth(effectiveProfile)
  const monthKey = new Date().toISOString().slice(0, 7)
  const live = ['quoted', 'accepted', 'completed']
  const monthProjects = state.projects.filter((p) => p.createdAt.slice(0, 7) === monthKey)
  const monthQuotes = state.quotes.filter((q) => q.createdAt.slice(0, 7) === monthKey)
  // Money in another currency only counts when he gave a rate for it.
  const monthSum = sumInBase(
    [
      ...monthProjects
        .filter((p) => live.includes(p.status))
        .map((p) => ({ amount: p.quotedPrice ?? p.acceptedPrice ?? p.result.tiers.professional.price, currency: p.result.currency })),
      ...monthQuotes
        .filter((q) => live.includes(q.status))
        .map((q) => ({ amount: q.quotedPrice ?? q.acceptedPrice ?? q.result.tiers.recommended.price, currency: q.result.currency })),
    ],
    effectiveProfile.currency,
    settings.fxRates ?? {},
  )
  const quotedThisMonth = monthSum.total
  const target = effectiveProfile.targetMonthlyIncome
  const progress = target > 0 ? quotedThisMonth / target : 0
  const savedCount = state.projects.length + state.quotes.length
  const recent = [
    ...state.projects.map((p) => ({ id: p.id, at: p.createdAt, project: p as ProjectRecord | null, quote: null as QuoteProjectRecord | null })),
    ...state.quotes.map((q) => ({ id: q.id, at: q.createdAt, project: null as ProjectRecord | null, quote: q as QuoteProjectRecord | null })),
  ]
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .slice(0, 3)

  return (
    <div className="page">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">PRICELY</div>
          <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">
            {t('home.hello', { name: profile?.name || t('common.demo') })}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => go('/profile')}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-[13px] font-semibold uppercase"
        >
          {(profile?.name || 'D').slice(0, 1)}
        </button>
      </div>

      {isDemoProfile ? (
        <button type="button" onClick={() => go('/onboarding')} className="mb-4 w-full text-start">
          <Card className="border-accent/30 bg-accent-soft/60">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent">
                <Icon name="spark" size={17} />
              </span>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium text-[#3F37B8]">{t('home.status_empty')}</div>
                <div className="text-[11.5px] text-[#3F37B8]/70">{t('onb.subtitle')}</div>
              </div>
              <Icon name="chevron" size={16} className="ms-auto text-[#3F37B8] rtl:rotate-180" />
            </div>
          </Card>
        </button>
      ) : null}

      <Card className="bg-ink text-white" padded>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-white/55">{t('home.target')}</div>
            <div className="numeral mt-1.5 text-[34px] font-semibold">{money(target)}</div>
          </div>
          <Badge tone="ink">
            <span className="text-white/80">{t('home.status_ready')}</span>
          </Badge>
        </div>
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-white/60">
            <span>{t('home.quoted')}</span>
            <span className="tabnum text-white">{money(quotedThisMonth)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-white transition-all" style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} />
          </div>
          <div className="mt-1.5 text-[11px] text-white/50">{t('home.progress_help')}</div>
          {monthSum.missing.length > 0 ? (
            <div className="mt-1.5 text-[11px] text-white/70">{t('money.left_out', { list: monthSum.missing.join('، ') })}</div>
          ) : null}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
          <div>
            <div className="text-[11px] text-white/55">{t('home.hourly')}</div>
            <div className="numeral mt-1 text-[20px] font-semibold">{money(hourly)}</div>
          </div>
          <div>
            <div className="text-[11px] text-white/55">{t('home.saved')}</div>
            <div className="numeral mt-1 text-[20px] font-semibold">{savedCount}</div>
          </div>
        </div>
      </Card>

      <div className="mt-3">
        <Button full onClick={() => go('/new')} icon="plus">
          {t('home.new_price')}
        </Button>
      </div>

      {state.quotes.length === 0 ? (
        <Card className="mt-3">
          <div className="text-[13px] font-semibold">{t('home.first_title')}</div>
          <ol className="mt-2 space-y-1.5 text-[12px] text-muted">
            <li>{t('home.first_1')}</li>
            <li>{t('home.first_2')}</li>
            <li>{t('home.first_3')}</li>
          </ol>
        </Card>
      ) : null}

      <button
        type="button"
        onClick={() => go('/clients')}
        className="mt-6 flex w-full items-center justify-between rounded-[18px] border border-line bg-surface px-4 py-3 text-start"
      >
        <span>
          <span className="block text-[13.5px] font-semibold">{t('cl.title')}</span>
          <span className="block text-[11.5px] text-muted">{t('cl.home_hint')}</span>
        </span>
        <Icon name="chevron" size={15} />
      </button>

      <button
        type="button"
        onClick={() => go('/dashboard')}
        className="mt-2 flex w-full items-center justify-between rounded-[18px] border border-line bg-surface px-4 py-3 text-start"
      >
        <span>
          <span className="block text-[13.5px] font-semibold">{t('dash.title')}</span>
          <span className="block text-[11.5px] text-muted">{t('dash.home_hint')}</span>
        </span>
        <Icon name="chevron" size={15} />
      </button>

      <button
        type="button"
        onClick={() => go('/expenses')}
        className="mt-2 flex w-full items-center justify-between rounded-[18px] border border-line bg-surface px-4 py-3 text-start"
      >
        <span>
          <span className="block text-[13.5px] font-semibold">{t('exp.title')}</span>
          <span className="block text-[11.5px] text-muted">{t('exp.home_hint')}</span>
        </span>
        <Icon name="chevron" size={15} />
      </button>

      <div className="mt-7">
        <SectionLabel
          action={
            savedCount > 0 ? (
              <button type="button" onClick={() => go('/projects')} className="text-[12px] font-medium text-accent">
                {t('home.view_all')}
              </button>
            ) : null
          }
        >
          {t('home.recent')}
        </SectionLabel>
        {recent.length === 0 ? (
          <EmptyState
            title={t('home.empty_title')}
            body={t('home.empty_body')}
            action={
              <Button size="sm" variant="secondary" onClick={() => go('/new')}>
                {t('home.new_price')}
              </Button>
            }
          />
        ) : (
          <div className="space-y-2">
            {recent.map((item) =>
              item.project ? (
                <ProjectCard key={item.id} project={item.project} onClick={() => go(`/projects/${item.id}`)} />
              ) : item.quote ? (
                <QuoteCard key={item.id} quote={item.quote} onClick={() => go(`/projects/${item.id}`)} />
              ) : null,
            )}
          </div>
        )}
      </div>

      <button type="button" onClick={() => go('/worth')} className="mt-7 w-full text-start">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[13.5px] font-medium">{t('worth.title')}</div>
              <div className="mt-0.5 text-[11.5px] text-muted">{t('worth.subtitle')}</div>
            </div>
            <Icon name="chevron" size={16} className="text-muted rtl:rotate-180" />
          </div>
          <div className="mt-3">
            <Progress value={worth.coverageRatio} tone={worth.coverageRatio >= 1 ? 'success' : 'accent'} />
            <div className="mt-1.5 text-[11px] text-muted">
              {money(worth.currentHourly)} {t('common.per_hour')} · {t('worth.sustainable')} {money(worth.sustainableHourly)}
            </div>
          </div>
        </Card>
      </button>
    </div>
  )
}
