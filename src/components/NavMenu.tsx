import { useEffect, useId, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import type { Tool } from '../lib/tools'
import { useAppState } from '../state/AppState'
import { cx, ProBadge } from './ui'

const triggerClass = (active: boolean, open: boolean) =>
  cx(
    'inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-sm font-semibold transition-colors',
    active ? 'bg-brand-700 text-white hover:bg-brand-800' : open ? 'bg-brand-50 text-brand-800' : 'text-gray-700 hover:bg-brand-50 hover:text-brand-800',
  )

/**
 * Desktop navigation entry. One tool → plain link. Several tools → disclosure menu
 * (button + list of links). Closes on Escape, outside click, focus leaving, or navigation.
 */
export default function NavMenu({ label, tools }: { label: string; tools: Tool[] }) {
  const { plan } = useAppState()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const active = tools.some((t) => pathname.startsWith(t.path))

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (tools.length === 1) {
    const t = tools[0]
    return (
      <NavLink to={t.path} className={({ isActive }) => triggerClass(isActive, false)}>
        {t.label}
      </NavLink>
    )
  }

  const showLock = plan === 'free' && tools.some((t) => t.pro)

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setOpen(true)
            requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('ul a')?.focus())
          }
        }}
        className={triggerClass(active, open)}
      >
        {label}
        {showLock && <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />}
        <ChevronDown aria-hidden className={cx('size-4 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={menuId}
          className="absolute top-full left-0 z-50 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
            e.preventDefault()
            const links = [...(root.current?.querySelectorAll<HTMLElement>('ul a') ?? [])]
            const i = links.indexOf(document.activeElement as HTMLElement)
            links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length]?.focus()
          }}
        >
          {tools.map((t) => (
            <li key={t.path}>
              <NavLink
                to={t.path}
                className={({ isActive }) =>
                  cx('flex items-start gap-3 rounded-lg p-2.5 transition-colors', isActive ? 'bg-brand-50' : 'hover:bg-gray-50 focus-visible:bg-gray-50')
                }
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700">
                  <t.icon aria-hidden className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    {t.label}
                    {t.pro && plan === 'free' && <ProBadge />}
                  </span>
                  <span className="block text-xs text-gray-600">{t.short}</span>
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
