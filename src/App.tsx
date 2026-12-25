import { useEffect } from 'react'
import { AppProvider, useApp } from './app/context'
import { BRAND } from './brand'
import { dir } from './i18n'
import { Toast } from './ui'
import { BottomNav } from './ui/BottomNav'
import { Sidebar } from './ui/Sidebar'
import Welcome from './pages/Welcome'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import NewQuote from './pages/NewQuote'
import QuoteResults from './pages/QuoteResults'
import Results from './pages/Results'
import Projects, { ProjectDetail } from './pages/Projects'
import Clients from './pages/Clients'
import Expenses from './pages/Expenses'
import Dashboard from './pages/Dashboard'
import QuoteDocument from './pages/QuoteDocument'
import Market from './pages/Market'
import Profile from './pages/Profile'
import Worth from './pages/Worth'
import Admin from './pages/Admin'
import Quote from './pages/Quote'

const HIDE_NAV = new Set(['welcome', 'onboarding', 'quote', 'quote-doc'])

/** Sits in the page flow, never over the numbers, so a blocked browser is visible at a glance. */
function StorageWarning() {
  const { t } = useApp()
  return (
    <div className="no-print mx-5 mt-3 rounded-[14px] border border-warn/40 bg-warn-soft px-3.5 py-2.5 text-[12px] leading-relaxed text-ink lg:mx-0">
      <span className="font-semibold">{t('storage.blocked_title')}</span> {t('storage.blocked_body')}
    </div>
  )
}

function Router() {
  const { route, profile, lang, settings, storageWarning } = useApp()
  const [first, second] = route

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir(lang, settings.dictLocale)
    document.title = BRAND.name
  }, [lang, settings.dictLocale])

  const showNav = !HIDE_NAV.has(first ?? '') && Boolean(profile)

  let page = <Home />
  if (!first) page = profile ? <Home /> : <Welcome />
  else if (first === 'welcome') page = <Welcome />
  else if (first === 'onboarding') page = <Onboarding />
  else if (first === 'new') page = <NewQuote />
  else if (first === 'quote-result') page = <QuoteResults />
  else if (first === 'results') page = <Results />
  else if (first === 'projects') page = second ? <ProjectDetail id={second} /> : <Projects />
  else if (first === 'clients') page = <Clients />
  else if (first === 'expenses') page = <Expenses />
  else if (first === 'dashboard') page = <Dashboard />
  else if (first === 'market') page = <Market />
  else if (first === 'profile') page = <Profile />
  else if (first === 'worth') page = <Worth />
  else if (first === 'admin') page = <Admin />
  else if (first === 'quote') page = <Quote id={second} />
  else if (first === 'quote-doc') page = <QuoteDocument id={second} />

  const wide = showNav

  return (
    <div className={`shell ${wide ? 'shell-rail' : ''} ${first === 'admin' ? 'shell-wide' : ''}`}>
      {wide ? <Sidebar /> : null}
      <div className="min-w-0">
        {storageWarning ? <StorageWarning /> : null}
        {page}
        <Toast message={useApp().toastMessage} />
      </div>
      {showNav ? <BottomNav /> : null}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  )
}
