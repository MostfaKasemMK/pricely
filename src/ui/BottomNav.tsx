import { useApp } from '../app/context'
import { Icon, type IconName } from './icons'

const items: { path: string; key: string; icon: IconName; match: string }[] = [
  { path: '/home', key: 'nav.home', icon: 'home', match: 'home' },
  { path: '/new', key: 'nav.new', icon: 'plus', match: 'new' },
  { path: '/projects', key: 'nav.projects', icon: 'folder', match: 'projects' },
  { path: '/market', key: 'nav.market', icon: 'chart', match: 'market' },
  { path: '/profile', key: 'nav.profile', icon: 'user', match: 'profile' },
]

export function BottomNav() {
  const { route, go, t } = useApp()
  const current = route[0] ?? 'home'
  return (
    <nav className="no-print fixed bottom-0 left-1/2 z-40 w-full max-w-[520px] -translate-x-1/2 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="flex items-stretch justify-between px-3">
        {items.map((item) => {
          const active = current === item.match || (item.match === 'projects' && current === 'results')
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => go(item.path)}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition ${
                active ? 'text-ink' : 'text-[#9B9B96]'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <span className={`flex h-7 w-7 items-center justify-center rounded-full ${active ? 'bg-[#F1F1EE]' : ''}`}>
                <Icon name={item.icon} size={19} />
              </span>
              {t(item.key)}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
