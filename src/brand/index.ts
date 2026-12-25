/**
 * BRAND LAYER — the only place brand identity lives.
 *
 * The official name, logo, typography and palette are not final. Everything the
 * interface shows about the brand reads from this object, so replacing it later
 * is a one-file change. Do not hardcode a product name anywhere else.
 */
export interface BrandConfig {
  name: string
  tagline: { en: string; ar: string }
  product: { en: string; ar: string }
  mark: { letter: string; accent: string }
  palette: {
    ground: string
    surface: string
    ink: string
    muted: string
    border: string
    accent: string
    accentSoft: string
    success: string
    successSoft: string
    warning: string
    warningSoft: string
    error: string
    errorSoft: string
  }
  type: { sans: string; arabic: string; numericTracking: string }
  radius: { card: string; control: string; pill: string }
  motion: { fast: string; base: string; ease: string }
}

export const BRAND: BrandConfig = {
  name: 'PRICELY',
  tagline: {
    en: 'Know your worth. Price it right.',
    ar: 'اعرف قيمتك. وسعّر شغلك صح.',
  },
  product: {
    en: 'Professional service pricing',
    ar: 'تسعير الخدمات المهنية',
  },
  mark: { letter: 'P', accent: '#6255E7' },
  palette: {
    ground: '#F6F6F3',
    surface: '#FFFFFF',
    ink: '#191919',
    muted: '#92918E',
    border: '#EAEAE6',
    accent: '#6255E7',
    accentSoft: '#EDEBFC',
    success: '#25865B',
    successSoft: '#E7F2EC',
    warning: '#D99A35',
    warningSoft: '#FAF0DF',
    error: '#D94C4C',
    errorSoft: '#FBEAEA',
  },
  type: {
    sans: "'Inter', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    arabic: "'IBM Plex Sans Arabic', 'Inter', system-ui, sans-serif",
    numericTracking: '-0.035em',
  },
  radius: { card: '20px', control: '14px', pill: '999px' },
  motion: { fast: '160ms', base: '280ms', ease: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
}

const hexToRgb = (hex: string): string => {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const value = parseInt(full, 16)
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`
}

/** Publishes the brand tokens as CSS variables so Tailwind and plain CSS both follow them. */
export function applyBrand(root: HTMLElement = document.documentElement): void {
  const map: Record<string, string> = {
    ground: BRAND.palette.ground,
    surface: BRAND.palette.surface,
    ink: BRAND.palette.ink,
    muted: BRAND.palette.muted,
    border: BRAND.palette.border,
    accent: BRAND.palette.accent,
    'accent-soft': BRAND.palette.accentSoft,
    success: BRAND.palette.success,
    'success-soft': BRAND.palette.successSoft,
    warning: BRAND.palette.warning,
    'warning-soft': BRAND.palette.warningSoft,
    error: BRAND.palette.error,
    'error-soft': BRAND.palette.errorSoft,
  }
  for (const [key, hex] of Object.entries(map)) root.style.setProperty(`--c-${key}`, hexToRgb(hex))
  root.style.setProperty('--font-sans', BRAND.type.sans)
  root.style.setProperty('--font-arabic', BRAND.type.arabic)
  root.style.setProperty('--radius-card', BRAND.radius.card)
  root.style.setProperty('--radius-control', BRAND.radius.control)
  root.style.setProperty('--motion-base', BRAND.motion.base)
  root.style.setProperty('--motion-ease', BRAND.motion.ease)
}

export const brandTagline = (lang: 'ar' | 'en'): string => BRAND.tagline[lang]
export const brandProduct = (lang: 'ar' | 'en'): string => BRAND.product[lang]
