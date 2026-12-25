import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DEMO_PROFILE } from '../data/demo'
import { SEED_CATEGORIES, SEED_SERVICES, type CategoryNode, type ServiceNode } from '../catalog/taxonomy'
import { emptyState, eraseState, loadState, saveState, storageAvailable, uid } from '../data/store'
import { formatDate, formatMoney, formatNumber, formatPercent, setExtraLanguages, translate, translateCount } from '../i18n'
import type { QuoteInput } from '../engine/quote'
import type {
  AppSettings,
  AuditEntry,
  Benchmark,
  Client,
  Currency,
  Expense,
  FeedbackEntry,
  Lang,
  LocalState,
  PricingSettings,
  Profile,
  ProjectInput,
  ProjectRecord,
  QuoteProjectRecord,
} from '../engine/types'

export interface QuoteDraft {
  input: QuoteInput
  editingId?: string
  demo: boolean
}

export interface Draft {
  input: ProjectInput
  editingId?: string
  demo: boolean
}

interface AppContextValue {
  state: LocalState
  ready: boolean
  lang: Lang
  profile: Profile | null
  effectiveProfile: Profile
  isDemoProfile: boolean
  t: (key: string, vars?: Record<string, string | number>) => string
  tc: (key: string, n: number) => string
  money: (amount: number, currency?: Currency, digits?: number) => string
  num: (value: number, digits?: number) => string
  pct: (value: number, digits?: number) => string
  date: (iso: string) => string
  route: string[]
  go: (path: string) => void
  toast: (message: string) => void
  toastMessage: string | null
  storageWarning: boolean
  patch: (updater: (state: LocalState) => LocalState) => void
  setLang: (lang: Lang) => void
  saveProfile: (profile: Profile) => void
  updateSettings: (settings: Partial<AppSettings>) => void
  addProject: (record: ProjectRecord) => void
  updateProject: (id: string, patch: Partial<ProjectRecord>) => void
  removeProject: (id: string) => void
  addBenchmark: (benchmark: Benchmark) => void
  addBenchmarks: (benchmarks: Benchmark[]) => void
  updateBenchmark: (benchmark: Benchmark) => void
  removeBenchmark: (id: string) => void
  addFeedback: (entry: FeedbackEntry) => void
  logAudit: (action: string, target: string, detail: string) => void
  reset: () => Promise<void>
  draft: Draft | null
  setDraft: (draft: Draft | null) => void
  draftQuote: QuoteDraft | null
  setDraftQuote: (draft: QuoteDraft | null) => void
  addQuote: (record: QuoteProjectRecord) => void
  updateQuote: (id: string, patch: Partial<QuoteProjectRecord>) => void
  removeQuote: (id: string) => void
  clients: Client[]
  expenses: Expense[]
  saveExpense: (expense: Expense) => void
  deleteExpense: (id: string) => void
  saveClient: (client: Client) => void
  deleteClient: (id: string) => void
  catalog: { categories: CategoryNode[]; services: ServiceNode[] }
  saveService: (service: ServiceNode) => void
  deleteService: (id: string) => void
  resetCatalog: () => void
  settings: AppSettings
}

const AppContext = createContext<AppContextValue | null>(null)

const readHash = (): string[] => {
  const raw = window.location.hash.replace(/^#\/?/, '')
  return raw.split('/').filter(Boolean)
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LocalState | null>(null)
  const [route, setRoute] = useState<string[]>(readHash)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [draftQuote, setDraftQuote] = useState<QuoteDraft | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [storageWarning, setStorageWarning] = useState(false)
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    let alive = true
    // A browser that blocks storage must not leave the app on a blank screen.
    if (!storageAvailable()) setStorageWarning(true)
    loadState()
      .then((loaded) => {
        if (alive) setState(loaded)
      })
      .catch(() => {
        if (alive) {
          setStorageWarning(true)
          setState(emptyState())
        }
      })
    const onHash = () => setRoute(readHash())
    window.addEventListener('hashchange', onHash)
    return () => {
      alive = false
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  const persist = useCallback((next: LocalState) => {
    setState(next)
    void saveState(next).then((ok) => {
      if (!ok) setStorageWarning(true)
    })
  }, [])

  const patch = useCallback((updater: (current: LocalState) => LocalState) => {
    setState((current) => {
      if (!current) return current
      const next = updater(current)
      void saveState(next).then((ok) => {
        if (!ok) setStorageWarning(true)
      })
      return next
    })
  }, [])

  const go = useCallback((path: string) => {
    window.location.hash = path.startsWith('#') ? path : `#${path.startsWith('/') ? path : `/${path}`}`
    setRoute(readHash())
    window.scrollTo({ top: 0 })
  }, [])

  const toast = useCallback((message: string) => {
    setToastMessage(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2200)
  }, [])

  const value = useMemo<AppContextValue | null>(() => {
    if (!state) return null
    const lang = state.settings.lang
    const profile = state.profile
    const effectiveProfile = profile ?? DEMO_PROFILE
    setExtraLanguages(state.settings.customLanguages)
    const t = (key: string, vars?: Record<string, string | number>) =>
      translate(lang, key, vars, state.settings.dictLocale)
    const tc = (key: string, n: number) => translateCount(lang, key, n, state.settings.dictLocale)
    const logAudit = (action: string, target: string, detail: string) => {
      const entry: AuditEntry = { id: uid('au'), at: new Date().toISOString(), actor: profile?.name || 'local', action, target, detail }
      patch((current) => ({ ...current, audit: [entry, ...current.audit].slice(0, 300) }))
    }
    return {
      state,
      ready: true,
      lang,
      profile,
      effectiveProfile,
      isDemoProfile: !profile,
      t,
      tc,
      money: (amount: number, currency?: Currency, digits = 0) => formatMoney(amount, currency ?? effectiveProfile.currency, lang, digits),
      num: (n: number, digits = 0) => formatNumber(n, digits),
      pct: (n: number, digits = 0) => formatPercent(n, digits),
      date: (iso: string) => formatDate(iso, lang),
      route,
      go,
      toast,
      toastMessage,
      storageWarning,
      patch,
      setLang: (next: Lang) => patch((current) => ({ ...current, settings: { ...current.settings, lang: next } })),
      saveProfile: (next: Profile) =>
        patch((current) => ({
          ...current,
          profile: { ...next, updatedAt: new Date().toISOString() },
          settings: { ...current.settings, onboardingDone: true },
        })),
      updateSettings: (next: Partial<AppSettings>) => patch((current) => ({ ...current, settings: { ...current.settings, ...next } })),
      addProject: (record: ProjectRecord) => patch((current) => ({ ...current, projects: [record, ...current.projects] })),
      updateProject: (id: string, changes: Partial<ProjectRecord>) =>
        patch((current) => ({
          ...current,
          projects: current.projects.map((p) => (p.id === id ? { ...p, ...changes, updatedAt: new Date().toISOString() } : p)),
        })),
      removeProject: (id: string) => patch((current) => ({ ...current, projects: current.projects.filter((p) => p.id !== id) })),
      addBenchmark: (benchmark: Benchmark) => patch((current) => ({ ...current, benchmarks: [benchmark, ...current.benchmarks] })),
      addBenchmarks: (rows: Benchmark[]) => patch((current) => ({ ...current, benchmarks: [...rows, ...current.benchmarks] })),
      updateBenchmark: (benchmark: Benchmark) =>
        patch((current) => ({
          ...current,
          benchmarks: current.benchmarks.map((b) => (b.id === benchmark.id ? { ...benchmark, updatedAt: new Date().toISOString() } : b)),
        })),
      removeBenchmark: (id: string) => patch((current) => ({ ...current, benchmarks: current.benchmarks.filter((b) => b.id !== id) })),
      addFeedback: (entry: FeedbackEntry) => patch((current) => ({ ...current, feedback: [entry, ...current.feedback] })),
      logAudit,
      reset: async () => {
        await eraseState()
        persist({ profile: null, settings: state.settings, projects: [], quotes: [], clients: [], expenses: [], taxonomy: null, benchmarks: [], audit: [], feedback: [] })
        go('/welcome')
      },
      draft,
      setDraft,
      draftQuote,
      setDraftQuote,
      addQuote: (record: QuoteProjectRecord) => patch((current) => ({ ...current, quotes: [record, ...current.quotes] })),
      updateQuote: (id: string, changes: Partial<QuoteProjectRecord>) =>
        patch((current) => ({
          ...current,
          quotes: current.quotes.map((q) => (q.id === id ? { ...q, ...changes, updatedAt: new Date().toISOString() } : q)),
        })),
      removeQuote: (id: string) => patch((current) => ({ ...current, quotes: current.quotes.filter((q) => q.id !== id) })),
      clients: state.clients ?? [],
      saveClient: (client: Client) =>
        patch((current) => {
          const list = current.clients ?? []
          const exists = list.some((c) => c.id === client.id)
          return {
            ...current,
            clients: exists ? list.map((c) => (c.id === client.id ? { ...client, updatedAt: new Date().toISOString() } : c)) : [client, ...list],
          }
        }),
      deleteClient: (id: string) => patch((current) => ({ ...current, clients: (current.clients ?? []).filter((c) => c.id !== id) })),
      expenses: state.expenses ?? [],
      saveExpense: (expense: Expense) =>
        patch((current) => {
          const list = current.expenses ?? []
          const exists = list.some((e) => e.id === expense.id)
          return { ...current, expenses: exists ? list.map((e) => (e.id === expense.id ? expense : e)) : [expense, ...list] }
        }),
      deleteExpense: (id: string) => patch((current) => ({ ...current, expenses: (current.expenses ?? []).filter((e) => e.id !== id) })),
      catalog: state.taxonomy ?? { categories: SEED_CATEGORIES, services: SEED_SERVICES },
      saveService: (service: ServiceNode) =>
        patch((current) => {
          const base = current.taxonomy ?? { categories: SEED_CATEGORIES, services: SEED_SERVICES }
          const exists = base.services.some((s) => s.id === service.id)
          const services = exists
            ? base.services.map((s) => (s.id === service.id ? service : s))
            : [...base.services, service]
          return { ...current, taxonomy: { categories: base.categories, services } }
        }),
      deleteService: (id: string) =>
        patch((current) => {
          const base = current.taxonomy ?? { categories: SEED_CATEGORIES, services: SEED_SERVICES }
          return { ...current, taxonomy: { categories: base.categories, services: base.services.filter((s) => s.id !== id) } }
        }),
      resetCatalog: () => patch((current) => ({ ...current, taxonomy: null })),
      settings: state.settings,
    }
  }, [state, route, draft, draftQuote, go, toast, patch, persist])

  if (!value) {
    return (
      <div className="shell flex min-h-screen items-center justify-center">
        <div className="text-[13px] text-muted">…</div>
      </div>
    )
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppProvider missing')
  return ctx
}
