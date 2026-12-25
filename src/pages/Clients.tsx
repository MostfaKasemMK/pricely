import { useMemo, useState } from 'react'
import { useApp } from '../app/context'
import { CURRENCIES } from '../i18n'
import { CLIENT_TYPES } from '../engine/catalog'
import { uid } from '../data/store'
import type { Client, ClientType, Currency } from '../engine/types'
import { Badge, Button, Callout, Card, Field, Row, Sheet, TextInput, TopBar } from '../ui'

const blank = (currency: Currency): Client => ({
  id: '',
  name: '',
  company: '',
  email: '',
  phone: '',
  type: 'small',
  currency,
  notes: '',
  createdAt: '',
  updatedAt: '',
})

export default function Clients() {
  const { t, go, lang, clients, saveClient, deleteClient, state, effectiveProfile, num, toast } = useApp()
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<Client | null>(null)

  const quotesFor = (client: Client) =>
    (state.quotes ?? []).filter((q) => (q.input.clientId && q.input.clientId === client.id) || (!q.input.clientId && q.input.clientName === client.name))

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) =>
      [c.name, c.company, c.email, c.phone].some((v) => v.toLowerCase().includes(q)),
    )
  }, [clients, query])

  const commit = () => {
    if (!form) return
    if (!form.name.trim()) {
      toast(t('cl.need_name'))
      return
    }
    saveClient({
      ...form,
      id: form.id || uid('cl'),
      name: form.name.trim(),
      createdAt: form.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    setForm(null)
    toast(t('cl.saved'))
  }

  const remove = () => {
    if (form?.id) {
      deleteClient(form.id)
      toast(t('cl.removed'))
    }
    setForm(null)
  }

  return (
    <div className="page">
      <TopBar title={t('cl.title')} onBack={() => go('/home')} />

      <div className="mb-3 grid grid-cols-2 gap-2">
        <Button size="sm" icon="plus" onClick={() => setForm(blank(effectiveProfile.currency))}>
          {t('cl.new')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => go('/new')}>
          {t('cl.quote')}
        </Button>
      </div>

      {clients.length > 3 ? <TextInput value={query} onChange={setQuery} placeholder={t('cl.search')} /> : null}

      {clients.length === 0 ? (
        <Callout tone="info">{t('cl.empty')}</Callout>
      ) : (
        <div className="mt-3 space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {rows.map((client) => {
            const count = quotesFor(client).length
            return (
              <button key={client.id} type="button" onClick={() => setForm(client)} className="block w-full text-start">
                <Card>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold">{client.name}</div>
                      {client.company ? <div className="truncate text-[12px] text-muted">{client.company}</div> : null}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone="muted">{t(`det.client.${client.type}`)}</Badge>
                        <Badge tone="muted">{client.currency}</Badge>
                        {count > 0 ? <Badge tone="accent">{t('cl.quotes', { count })}</Badge> : null}
                      </div>
                    </div>
                    <div className="text-end text-[11px] text-muted" dir="ltr">{lang === 'ar' ? client.phone : client.email}</div>
                  </div>
                </Card>
              </button>
            )
          })}
          {rows.length === 0 ? <Callout tone="warn">{t('cl.no_match')}</Callout> : null}
        </div>
      )}

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? t('cl.edit') : t('cl.new')}>
        {form ? (
          <div className="space-y-3">
            <Field label={t('cl.name')}>
              <TextInput value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
            </Field>
            <Field label={t('cl.company')}>
              <TextInput value={form.company} onChange={(v) => setForm({ ...form, company: v })} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('cl.email')}>
                <TextInput value={form.email} onChange={(v) => setForm({ ...form, email: v })} inputMode="email" />
              </Field>
              <Field label={t('cl.phone')}>
                <TextInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
              </Field>
            </div>
            <Field label={t('det.client_type')}>
              <select
                className="h-12 w-full appearance-none rounded-[14px] border border-line bg-surface px-4 text-[15px]"
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value as ClientType })}
              >
                {CLIENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`det.client.${type}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('cl.currency')}>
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
            <Field label={t('cl.notes')}>
              <textarea
                className="min-h-[72px] w-full rounded-[14px] border border-line bg-surface p-3 text-[15px]"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </Field>
            {form.id ? (
              <Card>
                <Row label={t('cl.quote_count')} value={num(quotesFor(form).length)} />
                {quotesFor(form).slice(0, 3).map((quote) => (
                  <Row key={quote.id} label={quote.input.title || t('cl.untitled')} value={quote.input.model} />
                ))}
              </Card>
            ) : null}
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
