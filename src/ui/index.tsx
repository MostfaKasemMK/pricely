import type { ReactNode } from 'react'
import { Icon, type IconName } from './icons'
import { needsLooseParse, parseLooseNumber } from '../engine/number'
import { BrandLogo, BrandWordmark } from '../brand/BrandMark'

export { BrandLogo as Logo, BrandWordmark as BrandMark } from '../brand/BrandMark'

type ButtonProps = {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark'
  size?: 'md' | 'sm'
  disabled?: boolean
  full?: boolean
  icon?: IconName
  type?: 'button' | 'submit'
}

export function Button({ children, onClick, variant = 'primary', size = 'md', disabled, full, icon, type = 'button' }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-medium transition active:scale-[0.985] disabled:opacity-40 disabled:active:scale-100'
  const sizes = size === 'md' ? 'h-12 px-5 text-[15px]' : 'h-10 px-4 text-[14px]'
  const variants: Record<string, string> = {
    primary: 'bg-accent text-white shadow-[0_10px_24px_-14px_rgba(81,72,229,0.9)]',
    dark: 'bg-ink text-white',
    secondary: 'bg-surface text-ink border border-line',
    ghost: 'text-muted',
    danger: 'bg-danger-soft text-danger',
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${sizes} ${variants[variant]} ${full ? 'w-full' : ''}`}>
      {icon ? <Icon name={icon} size={17} /> : null}
      {children}
    </button>
  )
}

export function Card({ children, className = '', padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
  // A card that carries its own background (bg-ink, bg-accent...) keeps it; the
  // surface colour is only the default.
  const ownBackground = /(^|\s)bg-/.test(className)
  return <div className={`card ${ownBackground ? '' : 'bg-surface'} ${padded ? 'p-5' : ''} ${className}`}>{children}</div>
}

export function SectionLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted">{children}</h2>
      {action}
    </div>
  )
}

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label?: string
  hint?: string
  error?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <label className="block" htmlFor={htmlFor}>
      {label ? <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span> : null}
      {children}
      {error ? <span className="mt-1 block text-[12px] text-danger">{error}</span> : null}
      {hint && !error ? <span className="mt-1 block text-[12px] leading-relaxed text-muted">{hint}</span> : null}
    </label>
  )
}

const inputBase =
  'w-full rounded-[14px] border border-line bg-surface px-4 text-[16px] text-ink outline-none transition placeholder:text-[#B4B4B4] focus:border-accent/60 focus:ring-4 focus:ring-accent/10'

export function TextInput(props: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  id?: string
  inputMode?: 'text' | 'email'
}) {
  return (
    <input
      id={props.id}
      className={`${inputBase} h-12`}
      value={props.value}
      placeholder={props.placeholder}
      inputMode={props.inputMode}
      onChange={(e) => props.onChange(e.target.value)}
    />
  )
}

export function NumberInput({
  value,
  onChange,
  suffix,
  placeholder,
  min = 0,
  max = 100000000,
  step = 1,
  id,
}: {
  value: number | ''
  onChange: (v: number) => void
  suffix?: string
  placeholder?: string
  min?: number
  max?: number
  step?: number
  id?: string
}) {
  return (
    <div className="relative">
      <input
        id={id}
        className={`${inputBase} h-12 tabnum ${suffix ? 'pe-16' : ''}`}
        type="number"
        inputMode="decimal"
        value={value === '' ? '' : String(value)}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const raw = e.target.value
          if (raw === '') return onChange(0)
          const n = Number(raw)
          onChange(Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0)
        }}
        onPaste={(e) => {
          // A number input silently drops "1,200" or "٥٠٠"; read those ourselves.
          const text = e.clipboardData?.getData('text') ?? ''
          if (!needsLooseParse(text)) return
          const parsed = parseLooseNumber(text)
          if (parsed === null) return
          e.preventDefault()
          onChange(Math.min(max, Math.max(min, parsed)))
        }}
      />
      {suffix ? (
        <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-[13px] text-muted">{suffix}</span>
      ) : null}
    </div>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  columns = 2,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  columns?: number
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`min-h-11 rounded-[12px] border px-3 py-2 text-[13px] leading-tight transition ${
              active ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink hover:border-[#D6D6D2]'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`min-h-10 rounded-full border px-4 text-[13px] transition ${
              active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-muted'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function Stat({ label, value, hint, tone = 'ink' }: { label: string; value: string; hint?: string; tone?: 'ink' | 'accent' | 'muted' | 'success' }) {
  const tones: Record<string, string> = { ink: 'text-ink', accent: 'text-accent', muted: 'text-muted', success: 'text-success' }
  return (
    <div>
      <div className="text-[12px] text-muted">{label}</div>
      <div className={`numeral mt-1 text-[18px] font-semibold sm:text-[22px] ${tones[tone]}`}>{value}</div>
      {hint ? <div className="mt-0.5 text-[11px] text-muted">{hint}</div> : null}
    </div>
  )
}

export function Row({ label, value, hint, strong }: { label: ReactNode; value: ReactNode; hint?: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div className={strong ? 'text-[14px] font-medium text-ink' : 'text-[13px] text-muted'}>
        {label}
        {hint ? <div className="mt-0.5 text-[11px] text-muted/80">{hint}</div> : null}
      </div>
      <div className={`tabnum shrink-0 ${strong ? 'text-[15px] font-semibold text-ink' : 'text-[14px] text-ink'}`}>{value}</div>
    </div>
  )
}

export function Progress({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'success' | 'warn' }) {
  const pct = Math.max(0, Math.min(1, value))
  const tones: Record<string, string> = { accent: 'bg-accent', success: 'bg-success', warn: 'bg-warn' }
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEFEC]">
      <div className={`h-full rounded-full ${tones[tone]} transition-all`} style={{ width: `${pct * 100}%` }} />
    </div>
  )
}

export function Badge({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'accent' | 'success' | 'warn' | 'danger' | 'ink' }) {
  const tones: Record<string, string> = {
    muted: 'bg-[#F1F1EE] text-muted',
    accent: 'bg-accent-soft text-accent',
    success: 'bg-success-soft text-success',
    warn: 'bg-warn-soft text-warn',
    danger: 'bg-danger-soft text-danger',
    ink: 'bg-ink text-white',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${tones[tone]}`}>{children}</span>
}

export function Callout({
  children,
  tone = 'info',
  title,
  icon,
}: {
  children: ReactNode
  tone?: 'info' | 'warn' | 'success' | 'danger'
  title?: string
  icon?: IconName
}) {
  const tones: Record<string, string> = {
    info: 'bg-accent-soft/70 text-[#3F37B8]',
    warn: 'bg-warn-soft text-warn',
    success: 'bg-success-soft text-success',
    danger: 'bg-danger-soft text-danger',
  }
  const icons: Record<string, IconName> = { info: 'info', warn: 'warning', success: 'check', danger: 'warning' }
  return (
    <div className={`rounded-[14px] px-4 py-3 text-[13px] leading-relaxed ${tones[tone]}`}>
      <div className="flex gap-2">
        <span className="mt-0.5 shrink-0">
          <Icon name={icon ?? icons[tone]} size={16} />
        </span>
        <div>
          {title ? <div className="mb-0.5 font-semibold">{title}</div> : null}
          {children}
        </div>
      </div>
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F1EE] text-muted">
        <Icon name="spark" size={20} />
      </div>
      <div className="text-[15px] font-medium">{title}</div>
      <p className="mt-1 max-w-[280px] text-[13px] leading-relaxed text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function TopBar({ title, onBack, action }: { title: string; onBack?: () => void; action?: ReactNode }) {
  return (
    <div className="sticky top-0 z-30 -mx-5 mb-4 flex items-center justify-between gap-3 bg-ground/90 px-5 py-3 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2">
        {onBack ? (
          <button type="button" onClick={onBack} className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface">
            <Icon name="arrow" size={17} className="rtl:rotate-180" />
          </button>
        ) : null}
        <h1 className="truncate text-[17px] font-semibold">{title}</h1>
      </div>
      {action}
    </div>
  )
}

export function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, index) => (
        <span
          key={index}
          className={`h-1.5 rounded-full transition-all ${index === current ? 'w-6 bg-ink' : index < current ? 'w-1.5 bg-ink/40' : 'w-1.5 bg-line'}`}
        />
      ))}
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="sheet-backdrop no-print" onClick={onClose} role="presentation">
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        {title ? (
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[16px] font-semibold">{title}</h3>
            <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EE]">
              <Icon name="close" size={15} />
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  )
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+10px)] left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink/95 px-3.5 py-1.5 text-[12.5px] text-white shadow-lift no-print lg:top-6">
      <Icon name="check" size={13} />
      {message}
    </div>
  )
}

export function Divider() {
  return <div className="my-2 h-px w-full bg-line" />
}
