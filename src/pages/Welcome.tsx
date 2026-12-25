import { useApp } from '../app/context'
import { BRAND } from '../brand'
import { Button, Logo } from '../ui'
import { Icon } from '../ui/icons'

export default function Welcome() {
  const { t, lang, setLang, go, profile } = useApp()
  const points = ['welcome.point1', 'welcome.point2', 'welcome.point3']
  return (
    <div className="flex min-h-[100dvh] flex-col px-6 pb-8 pt-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
      <div className="flex items-center justify-between lg:col-span-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">{t('welcome.kicker')}</span>
        <button
          type="button"
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-muted"
        >
          {t('welcome.lang')}
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-center py-8 lg:block lg:py-0">
        <div className="rise">
          <Logo size={54} />
          <h1 className="mt-6 text-[13px] font-semibold uppercase tracking-[0.34em] text-muted">{BRAND.name}</h1>
          <p className="mt-4 whitespace-pre-line text-[34px] font-semibold leading-[1.1] tracking-[-0.03em]">
            {t('welcome.title')}
          </p>
          <p className="mt-4 max-w-[330px] text-[14px] leading-relaxed text-muted">{t('welcome.subtitle')}</p>
        </div>

        <ul className="mt-8 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-[13.5px] leading-snug">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                <Icon name="check" size={12} />
              </span>
              {t(point)}
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2.5 lg:max-w-[360px]">
        <Button full onClick={() => go(profile ? '/home' : '/onboarding')}>
          {profile ? t('nav.home') : t('welcome.start')}
        </Button>
        <Button full variant="secondary" onClick={() => go('/new')}>
          {t('welcome.demo')}
        </Button>
        <p className="pt-1 text-center text-[11px] leading-relaxed text-muted">
          {t('common.demo_note')}
        </p>
      </div>
    </div>
  )
}
