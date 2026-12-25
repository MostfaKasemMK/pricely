import { BRAND } from './index'

export function BrandLogo({ size = 32, tone = 'ink' }: { size?: number; tone?: 'ink' | 'light' }) {
  const color = tone === 'ink' ? BRAND.palette.ink : '#FFFFFF'
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label={BRAND.name}>
      <path d="M13 40V10h13.5a9.5 9.5 0 0 1 0 19H20" stroke={color} strokeWidth="5.2" strokeLinecap="square" strokeLinejoin="miter" />
      <circle cx="34.5" cy="34.5" r="4.2" fill={BRAND.mark.accent} />
    </svg>
  )
}

export function BrandWordmark({ size = 24 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <BrandLogo size={size} />
      <span className="text-[15px] font-semibold tracking-[0.18em]">{BRAND.name}</span>
    </span>
  )
}
