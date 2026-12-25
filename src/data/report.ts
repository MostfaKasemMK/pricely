import type { Expense, QuoteProjectRecord } from '../engine/types'

/** Quote a cell so a comma, a quote or a newline can never break the file. */
const cell = (value: string | number | null | undefined): string => {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const toCsv = (headers: string[], rows: (string | number | null | undefined)[][]): string =>
  [headers.map(cell).join(','), ...rows.map((row) => row.map(cell).join(','))].join('\n')

const valueOf = (quote: QuoteProjectRecord): number =>
  quote.acceptedPrice ?? quote.quotedPrice ?? quote.result.tiers.recommended.price

export const quotesCsv = (quotes: QuoteProjectRecord[]): string =>
  toCsv(
    ['quote_number', 'created_at', 'status', 'service', 'project', 'client', 'currency', 'price', 'minimum', 'premium', 'paid', 'demo'],
    quotes.map((quote) => [
      quote.quoteNumber,
      quote.createdAt.slice(0, 10),
      quote.status,
      quote.serviceName.en,
      quote.input.title,
      quote.input.clientName,
      quote.result.currency,
      valueOf(quote),
      quote.result.tiers.minimum.price,
      quote.result.tiers.premium.price,
      quote.paidAmount ?? 0,
      quote.demo ? 'yes' : 'no',
    ]),
  )

export const expensesCsv = (expenses: Expense[]): string =>
  toCsv(
    ['date', 'label', 'category', 'currency', 'amount', 'recurring', 'notes'],
    expenses.map((expense) => [expense.date, expense.label, expense.category, expense.currency, expense.amount, expense.recurring ? 'monthly' : 'one-off', expense.notes]),
  )
