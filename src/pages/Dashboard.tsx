import { useMemo } from 'react'
import { useApp } from '../app/context'
import type { QuoteProjectRecord } from '../engine/types'
import { missingRateCurrencies, sumInBase, toBase as convert } from '../engine/fx'
import { expensesCsv, quotesCsv } from '../data/report'
import { Badge, Button, Callout, Card, EmptyState, Row, SectionLabel, Stat, TopBar } from '../ui'

const download = (filename: string, text: string, type: string) => {
  const blob = new Blob([`\ufeff${text}`], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const monthKey = (iso: string) => iso.slice(0, 7)

const rawValueOf = (quote: QuoteProjectRecord): number =>
  quote.acceptedPrice ?? quote.quotedPrice ?? quote.result.tiers.recommended.price

const monthLabel = (key: string, lang: 'ar' | 'en'): string => {
  const [year, month] = key.split('-')
  const date = new Date(Number(year), Number(month) - 1, 1)
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'short', year: '2-digit' }).format(date)
}

export default function Dashboard() {
  const { t, lang, go, state, money, num, pct, effectiveProfile, settings } = useApp()
  const base = effectiveProfile.currency
  const rates = settings.fxRates ?? {}

  // Convert to the base currency with the rates he entered himself. A currency
  // with no rate is never silently folded into a total.
  const toBase = (amount: number, currency: QuoteProjectRecord['result']['currency']): number | null =>
    convert(amount, currency, base, rates)
  const valueOf = (quote: QuoteProjectRecord): number => toBase(rawValueOf(quote), quote.result.currency) ?? 0
  const missingRates = missingRateCurrencies(
    [...(state.quotes ?? []), ...(state.expenses ?? [])].map((row) => ('result' in row ? row.result.currency : row.currency)),
    base,
    rates,
  )
  const quotes = state.quotes ?? []
  const expenses = state.expenses ?? []
  const clients = state.clients ?? []

  const data = useMemo(() => {
    const accepted = quotes.filter((q) => q.status === 'accepted' || q.status === 'completed')
    const pipeline = quotes.filter((q) => q.status === 'quoted')
    const draft = quotes.filter((q) => q.status === 'draft')
    const declined = quotes.filter((q) => q.status === 'declined')

    // A total that had to leave a currency out is reported as partial, so the
    // screen shows a dash instead of a number that looks complete.
    const sumRows = (rows: { amount: number; currency: QuoteProjectRecord['result']['currency'] }[]) => sumInBase(rows, base, rates)
    const acceptedSum = sumRows(accepted.map((q) => ({ amount: rawValueOf(q), currency: q.result.currency })))
    const pipelineSum = sumRows(pipeline.map((q) => ({ amount: rawValueOf(q), currency: q.result.currency })))
    const collectedSum = sumRows(quotes.map((q) => ({ amount: q.paidAmount ?? 0, currency: q.result.currency })))
    const costSum = sumRows(expenses.filter((e) => e.recurring).map((e) => ({ amount: Number(e.amount) || 0, currency: e.currency })))
    const outstandingRows = accepted.map((q) => {
      const value = convert(rawValueOf(q), q.result.currency, base, rates)
      const paid = convert(q.paidAmount ?? 0, q.result.currency, base, rates)
      if (value === null || paid === null) return null
      return Math.max(0, value - paid)
    })
    const acceptedValue = acceptedSum.total
    const pipelineValue = pipelineSum.total
    const collected = collectedSum.total
    const outstanding = outstandingRows.reduce<number>((sum, row) => sum + (row ?? 0), 0)
    const outstandingPartial = outstandingRows.some((row) => row === null)
    const monthlyCosts = costSum.total
    const partial = {
      accepted: acceptedSum.missing.length > 0,
      pipeline: pipelineSum.missing.length > 0,
      collected: collectedSum.missing.length > 0,
      outstanding: outstandingPartial,
      costs: costSum.missing.length > 0,
    }

    const months: { key: string; revenue: number; costs: number }[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      months.push({
        key,
        revenue: accepted.filter((q) => monthKey(q.updatedAt || q.createdAt) === key).reduce((sum, q) => sum + valueOf(q), 0),
        costs: expenses.filter((e) => e.recurring && monthKey(e.date) === key).reduce((sum, e) => sum + (toBase(Number(e.amount) || 0, e.currency) ?? 0), 0),
      })
    }
    const peak = Math.max(1, ...months.map((m) => Math.max(m.revenue, m.costs)))

    const perClient = clients
      .map((client) => {
        const own = quotes.filter((q) => (q.input.clientId && q.input.clientId === client.id) || (!q.input.clientId && q.input.clientName === client.name))
        const won = own.filter((q) => q.status === 'accepted' || q.status === 'completed')
        return { client, count: own.length, value: won.reduce((sum, q) => sum + valueOf(q), 0) }
      })
      .sort((a, b) => b.value - a.value || b.count - a.count)

    const winRate = accepted.length + declined.length > 0 ? accepted.length / (accepted.length + declined.length) : null
    const avgTicket = accepted.length > 0 ? acceptedValue / accepted.length : null

    return { accepted, pipeline, draft, declined, acceptedValue, pipelineValue, collected, outstanding, monthlyCosts, months, peak, perClient, winRate, avgTicket, partial }
  }, [quotes, expenses, clients, base, rates])

  const hasData = quotes.length > 0 || expenses.length > 0

  return (
    <div className="page">
      <TopBar title={t('dash.title')} onBack={() => go('/home')} />

      {!hasData ? (
        <EmptyState
          title={t('dash.empty_title')}
          body={t('dash.empty_body')}
          action={
            <button type="button" onClick={() => go('/new')} className="text-[12.5px] font-medium text-accent">
              {t('dash.empty_action')}
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card>
              <Stat label={t('dash.accepted')} value={data.partial.accepted ? '—' : money(data.acceptedValue, base)} hint={data.partial.accepted ? t('money.no_rate', { list: missingRates.join('، ') }) : t('dash.n_quotes', { n: data.accepted.length })} tone="success" />
            </Card>
            <Card>
              <Stat label={t('dash.pipeline')} value={data.partial.pipeline ? '—' : money(data.pipelineValue, base)} hint={data.partial.pipeline ? t('money.no_rate', { list: missingRates.join('، ') }) : t('dash.n_quotes', { n: data.pipeline.length })} tone="accent" />
            </Card>
            <Card>
              <Stat label={t('dash.collected')} value={data.partial.collected ? '—' : money(data.collected, base)} hint={t('dash.outstanding', { value: data.partial.outstanding ? '—' : money(data.outstanding, base) })} />
            </Card>
            <Card>
              <Stat label={t('dash.monthly_cost')} value={data.partial.costs ? '—' : money(data.monthlyCosts, base)} hint={data.partial.costs ? t('money.no_rate', { list: missingRates.join('، ') }) : t('dash.monthly_cost_hint')} tone="muted" />
            </Card>
          </div>

          <div className="lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
          <div className="mt-5">
            <SectionLabel>{t('dash.quality')}</SectionLabel>
            <Card>
              <Row
              label={t('dash.win_rate')}
              value={data.winRate === null ? t('dash.not_enough') : pct(data.winRate, 0)}
              hint={data.winRate === null ? undefined : t('dash.win_rate_hint', { n: data.accepted.length + data.declined.length })}
            />
              <Row label={t('dash.avg_ticket')} value={data.avgTicket === null ? t('dash.not_enough') : money(data.avgTicket, base)} />
              <Row label={t('dash.open_drafts')} value={num(data.draft.length)} />
            </Card>
            {data.winRate === null ? <Callout tone="info">{t('dash.win_rate_help')}</Callout> : null}
          </div>

          <div className="mt-5">
            <SectionLabel>{t('dash.trend')}</SectionLabel>
            <Card>
              <div className="flex items-end justify-between gap-2">
                {data.months.map((month) => (
                  <div key={month.key} className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="flex h-24 w-full items-end justify-center gap-1">
                      <div
                        className="w-2.5 rounded-t bg-success"
                        style={{ height: `${Math.max(2, (month.revenue / data.peak) * 96)}px` }}
                        title={`${t('dash.revenue')}: ${money(month.revenue, base)}`}
                      />
                      <div
                        className="w-2.5 rounded-t bg-line"
                        style={{ height: `${Math.max(2, (month.costs / data.peak) * 96)}px` }}
                        title={`${t('dash.costs')}: ${money(month.costs, base)}`}
                      />
                    </div>
                    <span className="text-[10px] text-muted">{monthLabel(month.key, lang)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-center gap-4 border-t border-line pt-3 text-[11px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-success" /> {t('dash.revenue')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-line" /> {t('dash.costs')}
                </span>
              </div>
              <div className="mt-2 text-center text-[11px] text-muted">{t('dash.trend_hint')}</div>
            </Card>
          </div>

          </div>

          <div className="lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
          {data.perClient.length > 0 ? (
            <div className="mt-5">
              <SectionLabel
                action={
                  <button type="button" onClick={() => go('/clients')} className="text-[12px] font-medium text-accent">
                    {t('cl.title')}
                  </button>
                }
              >
                {t('dash.by_client')}
              </SectionLabel>
              <Card>
                {data.perClient.slice(0, 8).map((row) => (
                  <Row
                    key={row.client.id}
                    label={row.client.name}
                    value={row.value > 0 ? money(row.value, base) : t('dash.no_won')}
                    hint={t('dash.n_quotes', { n: row.count })}
                  />
                ))}
              </Card>
            </div>
          ) : (
            <div className="mt-5">
              <Callout tone="info">{t('dash.no_clients')}</Callout>
            </div>
          )}

          {quotes.length > 0 ? (
            <div className="mt-5">
              <SectionLabel
                action={
                  <button type="button" onClick={() => go('/projects')} className="text-[12px] font-medium text-accent">
                    {t('nav.projects')}
                  </button>
                }
              >
                {t('dash.recent')}
              </SectionLabel>
              <div className="space-y-2">
                {quotes.slice(0, 5).map((quote) => (
                  <button key={quote.id} type="button" onClick={() => go(`/projects/${quote.id}`)} className="block w-full text-start">
                    <Card>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-[14px] font-medium">{quote.input.title || quote.serviceName[lang]}</div>
                          <div className="mt-0.5 text-[11.5px] text-muted">{quote.input.clientName || t('dash.no_client')}</div>
                        </div>
                        <div className="shrink-0 text-end">
                          <div className="tabnum text-[14px] font-semibold">{money(valueOf(quote), quote.result.currency)}</div>
                          <Badge tone={quote.status === 'accepted' || quote.status === 'completed' ? 'success' : quote.status === 'declined' ? 'danger' : 'muted'}>
                            {t(`projects.status.${quote.status}`)}
                          </Badge>
                        </div>
                      </div>
                    </Card>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {missingRates.length > 0 ? (
            <div className="mt-5">
              <Callout tone="warn">{t('dash.missing_rates', { list: missingRates.join('، ') })}</Callout>
            </div>
          ) : null}

          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon="download"
              onClick={() => download(`pricely-quotes-${new Date().toISOString().slice(0, 10)}.csv`, quotesCsv(quotes), 'text/csv')}
            >
              {t('dash.export_quotes')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon="download"
              onClick={() => download(`pricely-expenses-${new Date().toISOString().slice(0, 10)}.csv`, expensesCsv(expenses), 'text/csv')}
            >
              {t('dash.export_expenses')}
            </Button>
          </div>

          <div className="mt-5">
            <Callout tone="info">{t('dash.honest', { base })}</Callout>
          </div>
        </>
      )}
    </div>
  )
}
