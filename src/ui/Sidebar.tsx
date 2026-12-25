import { useApp } from '../app/context'
import { BRAND } from '../brand'
import { Icon, type IconName } from './icons'
import { Logo } from './index'

const items: { path: string; key: string; icon: IconName; match: string[] }[] = [
  { path: '/home', key: 'nav.home', icon: 'home', match: ['home'] },
  { path: '/new', key: 'nav.new', icon: 'plus', match: ['new', 'quote-result'] },
  { path: '/projects', key: 'nav.projects', icon: 'folder', match: ['projects', 'results', 'quote-doc'] },
  { path: '/dashboard', key: 'dash.title', icon: 'chart', match: ['dashboard'] },
  { path: '/clients', key: 'cl.title', icon: 'user', match: ['clients'] },
  { path: '/expenses', key: 'exp.title', icon: 'money', match: ['expenses'] },
  { path: '/market', key: 'nav.market', icon: 'chart', match: ['market'] },
  { path: '/admin', key: 'admin.title', icon: 'lock', match: ['admin'] },
]

/** Wide-screen navigation rail. Rendered only at 1024px and up; the phone keeps the bottom bar. */
export function Sidebar() {
  const { route, go, t, lang, profile, effectiveProfile } = useApp()
  const current = route[0] ?? 'home'

  return (
    <aside className="sticky top-0 hidden h-screen flex-col justify-between py-8 lg:flex">
      <div>
        <button type="button" onClick={() => go('/home')} className="flex items-center gap-2.5 text-start">
          <Logo size={26} />
          <span>
            <span className="block text-[13px] font-semibold tracking-[0.18em]">{BRAND.name}</span>
            <span className="block text-[10px] uppercase tracking-[0.14em] text-muted">{BRAND.product[lang]}</span>
          </span>
        </button>

        <nav className="mt-8 space-y-1">
          {items.map((item) => {
            const active = item.match.includes(current)
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                className={`flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] transition ${
                  active ? 'bg-ink font-medium text-white' : 'text-muted hover:bg-[#F1F1EE] hover:text-ink'
                }`}
              >
                <Icon name={item.icon} size={17} />
                {t(item.key)}
              </button>
            )
          })}
        </nav>
      </div>

      <div className="space-y-1">
        <button
          type="button"
          onClick={() => go('/profile')}
          className={`flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] transition ${
            current === 'profile' ? 'bg-ink font-medium text-white' : 'text-muted hover:bg-[#F1F1EE] hover:text-ink'
          }`}
        >
          <Icon name="user" size={17} />
          {t('nav.profile')}
        </button>
        <div className="px-3 pt-3 text-[11px] text-muted">
          <div className="truncate font-medium text-ink">{profile?.name || effectiveProfile.name}</div>
          <div className="truncate">{t(`svc.${effectiveProfile.specialization || 'custom'}`)}</div>
        </div>
      </div>
    </aside>
  )
}
