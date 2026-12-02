import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, Lock } from 'lucide-react'
import { BASE_COLORS } from '../lib/bio'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type Variant = 'primary' | 'secondary' | 'ghost'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900 shadow-sm',
  secondary: 'bg-white text-brand-800 border border-gray-300 hover:border-brand-600 hover:bg-brand-50 active:bg-brand-100',
  ghost: 'text-brand-800 hover:bg-brand-50 active:bg-brand-100',
}
const BTN = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

export function Button({ variant = 'primary', className, ...p }: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type="button" className={cx(BTN, VARIANTS[variant], className)} {...p} />
}

export function ButtonLink({ variant = 'primary', className, ...p }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(BTN, VARIANTS[variant], className)} {...p} />
}

export function Card({ className, ...p }: ComponentProps<'section'>) {
  return <section className={cx('rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6', className)} {...p} />
}

export function CardTitle({ icon, children, aside }: { icon?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
        {icon}
        {children}
      </h2>
      {aside}
    </div>
  )
}

export function ProBadge({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900', className)}>
      <Lock aria-hidden className="size-3" />
      Pro
    </span>
  )
}

export function PageHeader({ icon, title, children, actions }: { icon: ReactNode; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <h1 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700">{icon}</span>
          {title}
        </h1>
        {children && <p className="mt-2 max-w-3xl text-gray-600">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
      <div className="text-xl font-bold tabular-nums text-gray-900">{value}</div>
      <div className="text-xs text-gray-600">{label}</div>
    </div>
  )
}

/** A sequence shown as colored letters. Long sequences wrap; copying gives plain text. */
export function SeqLetters({ seq, className, highlight }: { seq: string; className?: string; highlight?: number }) {
  return (
    <span translate="no" className={cx('font-mono break-all', className)}>
      {seq.split('').map((b, i) => (
        <span key={i} style={{ color: BASE_COLORS[b] }} className={cx('font-semibold', highlight === i && 'rounded bg-yellow-200 ring-2 ring-yellow-500')}>
          {b}
        </span>
      ))}
    </span>
  )
}

export function CopyButton({ text, label = 'Copier' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  const t = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(t.current), [])
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setDone(true)
        window.clearTimeout(t.current)
        t.current = window.setTimeout(() => setDone(false), 1600)
      }}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-800"
    >
      {done ? <Check aria-hidden className="size-4 text-brand-600" /> : <Copy aria-hidden className="size-4" />}
      <span aria-live="polite">{done ? 'Copié' : label}</span>
    </button>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-9 rounded-lg px-3 text-sm font-semibold transition-colors',
            value === o.value ? 'bg-white text-brand-800 shadow-sm' : 'text-gray-600 hover:text-gray-900',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export { cx }
