import { useApp } from '../app/context'
import { BRAND } from '../brand'
import { Badge, Button, Card, EmptyState, Logo, Row, TopBar } from '../ui'

export default function QuoteDocument({ id }: { id?: string }) {
  const { t, go, state, money, num, date, lang, catalog } = useApp()
  const quote = (state.quotes ?? []).find((row) => row.id === id)

  if (!quote) {
    return (
      <div className="page">
        <TopBar title={t('doc.title')} onBack={() => go('/projects')} />
        <EmptyState title={t('error.not_found')} body={t('projects.empty')} />
      </div>
    )
  }

  const service = catalog.services.find((s) => s.id === quote.input.serviceId)
  const serviceName = service ? service.name[lang] : quote.serviceName[lang]
  const currency = quote.result.currency
  const price = quote.quotedPrice ?? quote.acceptedPrice ?? quote.result.tiers.recommended.price
  const items = quote.items ?? []
  const itemsTotal = items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0), 0)
  const total = items.length > 0 ? itemsTotal : price
  const client = (state.clients ?? []).find((row) => row.id === quote.input.clientId)
  const validityDays = quote.settingsSnapshot.quoteValidityDays ?? 0
  const paymentTerms = (quote.settingsSnapshot.paymentTerms ?? '').trim()
  const validUntil = validityDays > 0 ? new Date(new Date(quote.createdAt).getTime() + validityDays * 86400000).toISOString() : null

  return (
    <div className="page page-doc print-area">
      <div className="no-print">
        <TopBar
          title={t('doc.title')}
          onBack={() => go(`/projects/${quote.id}`)}
          action={<Badge tone="muted">{quote.quoteNumber}</Badge>}
        />
        <Button full onClick={() => window.print()} icon="print">
          {t('doc.print')}
        </Button>
      </div>

      <Card className="print-card mt-4 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Logo size={26} />
              <span className="text-[15px] font-semibold tracking-[0.18em]">{BRAND.name}</span>
            </div>
            <div className="mt-1 text-[10.5px] uppercase tracking-[0.16em] text-muted">{BRAND.product[lang]}</div>
          </div>
          <div className="text-end">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted">{t('doc.title')}</div>
            <div className="tabnum mt-1 text-[13px] font-semibold">{quote.quoteNumber}</div>
            <div className="text-[11px] text-muted">{date(quote.createdAt)}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-b border-line py-4 text-[12px]">
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted">{t('doc.to')}</div>
            <div className="mt-1 text-[13px] font-medium">{quote.input.clientName || client?.name || '—'}</div>
            {client?.company ? <div className="text-muted">{client.company}</div> : null}
            {client?.email ? <div className="text-muted">{client.email}</div> : null}
          </div>
          <div className="text-end">
            <div className="text-[10.5px] uppercase tracking-[0.16em] text-muted">{t('doc.project')}</div>
            <div className="mt-1 text-[13px] font-medium">{quote.input.title || serviceName}</div>
            {quote.input.title && quote.input.title !== serviceName ? <div className="text-muted">{serviceName}</div> : null}
          </div>
        </div>

        {items.length > 0 ? (
          <div className="border-b border-line py-4">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="text-[10.5px] uppercase tracking-[0.14em] text-muted">
                  <th className="pb-2 text-start font-medium">{t('doc.item')}</th>
                  <th className="pb-2 text-center font-medium">{t('doc.qty')}</th>
                  <th className="pb-2 text-end font-medium">{t('doc.unit')}</th>
                  <th className="pb-2 text-end font-medium">{t('doc.line_total')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-line/60">
                    <td className="py-2">{item.description || t('li.description')}</td>
                    <td className="tabnum py-2 text-center">{num(item.qty)}</td>
                    <td className="tabnum py-2 text-end">{money(item.unitPrice, currency)}</td>
                    <td className="tabnum py-2 text-end">{money((Number(item.qty) || 0) * (Number(item.unitPrice) || 0), currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="border-b border-line py-4">
            <Row label={serviceName} value={money(total, currency)} />
          </div>
        )}

        <div className="py-4">
          <div className="ms-auto w-full max-w-[280px]">
            {items.length > 0 ? <Row label={t('li.total')} value={money(itemsTotal, currency)} /> : null}
            {quote.result.discountAmount > 0 ? <Row label={t('doc.discount')} value={`− ${money(quote.result.discountAmount, currency)}`} /> : null}
            {quote.result.taxAmount > 0 ? <Row label={t('doc.tax')} value={money(quote.result.taxAmount, currency)} /> : null}
            <Row label={t('doc.total')} value={money(total, currency)} strong />
          </div>
        </div>

        <div className="border-t border-line pt-4 text-[11.5px] text-muted">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
            <span>{t('doc.model')}</span>
            <span className="text-end text-ink">{t(`model.${quote.result.model}`)}</span>
            <span>{t('doc.license')}</span>
            <span className="text-end text-ink">{t(`det.license.${quote.input.license}`)}</span>
            <span>{t('doc.revisions')}</span>
            <span className="tabnum text-end text-ink">{num(quote.input.revisions)}</span>
            {validUntil ? (
              <>
                <span>{t('doc.valid_until')}</span>
                <span className="text-end text-ink">{date(validUntil)}</span>
              </>
            ) : null}
            {quote.input.deadlineDays > 0 ? (
              <>
                <span>{t('doc.delivery')}</span>
                <span className="tabnum text-end text-ink">
                  {num(quote.input.deadlineDays)} {t('common.days')}
                </span>
              </>
            ) : null}
          </div>
          {paymentTerms ? <p className="mt-3 text-[10.5px] leading-relaxed">{paymentTerms}</p> : null}
          <p className="mt-3 text-[10.5px] leading-relaxed">{t('doc.terms')}</p>
        </div>
      </Card>

      <p className="no-print mt-3 text-center text-[10.5px] text-muted">{t('doc.print_hint')}</p>
    </div>
  )
}
