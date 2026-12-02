import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { Dna, Menu, X } from 'lucide-react'
import { NAV_GROUPS, TOOLS, toolsIn } from '../lib/tools'
import NavMenu from './NavMenu'
import { sampleById } from '../lib/samples'
import { useAppState } from '../state/AppState'
import { cx, ProBadge } from './ui'
import { fmt } from '../lib/format'

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5 rounded-lg">
      <img src="/biocodon_icon_64.png" alt="" width={36} height={36} className="size-9 rounded-lg border border-brand-100 bg-white object-contain p-0.5" />
      <span className="leading-tight">
        <span className="block text-lg font-extrabold text-brand-900">Biocodon</span>
        <span className="hidden text-[11px] text-gray-600 sm:block">De l’ADN à la protéine</span>
      </span>
    </Link>
  )
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors',
    isActive ? 'bg-brand-700 text-white' : 'text-gray-700 hover:bg-brand-50 hover:text-brand-800',
  )

function ActiveGene() {
  const { active } = useAppState()
  return (
    <Link
      to="/sequence"
      className="hidden min-h-10 max-w-64 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-xs text-gray-700 transition-colors hover:border-brand-600 md:inline-flex"
      title="Changer de séquence"
    >
      <Dna aria-hidden className="size-4 shrink-0 text-brand-600" />
      <span className="truncate">
        <span className="font-semibold text-gray-900">{active.name}</span>
        <span className="tabular-nums"> · {fmt(active.sequence.length)}&nbsp;pb</span>
      </span>
    </Link>
  )
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('a,button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu de navigation">
      <div className="absolute inset-0 bg-gray-900/40" onClick={onClose} aria-hidden />
      <div ref={panel} className="absolute inset-y-0 right-0 flex w-80 max-w-[85vw] flex-col overflow-y-auto overscroll-contain bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-bold text-gray-900">Outils</span>
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="grid size-11 place-items-center rounded-lg hover:bg-gray-100">
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <nav aria-label="Navigation principale (mobile)" className="flex flex-col">
          <NavLink to="/" end className={navLinkClass}>
            Accueil
          </NavLink>
          {NAV_GROUPS.map((g) => (
            <div key={g.id} className="mt-3 flex flex-col gap-0.5">
              <p className="px-3 pb-1 text-[11px] font-bold tracking-wide text-gray-500 uppercase">{g.label}</p>
              {toolsIn(g.id).map((t) => (
                <NavLink key={t.path} to={t.path} className={navLinkClass}>
                  <t.icon aria-hidden className="size-4" />
                  {t.label}
                  {t.pro && <ProBadge className="ml-auto" />}
                </NavLink>
              ))}
            </div>
          ))}
          <NavLink to="/tarifs" className={(s) => cx(navLinkClass(s), 'mt-3')}>
            Tarifs
          </NavLink>
        </nav>
      </div>
    </div>
  )
}

/** Loads ?gene=<id> into the shared state, so sample links are shareable. */
function useGeneParam() {
  const [params] = useSearchParams()
  const { active, loadSample } = useAppState()
  const gene = params.get('gene')
  useEffect(() => {
    const s = sampleById(gene)
    if (s && active.sampleId !== s.id) loadSample(s)
  }, [gene, active.sampleId, loadSample])
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { plan } = useAppState()
  useGeneParam()

  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow">
        Aller au contenu
      </a>
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo />
          <nav aria-label="Navigation principale" className="mx-auto hidden items-center gap-1 lg:flex">
            {NAV_GROUPS.map((g) => (
              <NavMenu key={g.id} label={g.label} tools={toolsIn(g.id)} />
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <ActiveGene />
            <Link
              to="/tarifs"
              className={cx(
                'hidden min-h-10 items-center rounded-lg px-3 text-xs font-bold transition-colors sm:inline-flex',
                plan === 'pro' ? 'bg-amber-100 text-amber-900 hover:bg-amber-200' : 'bg-brand-50 text-brand-800 hover:bg-brand-100',
              )}
            >
              {plan === 'pro' ? 'Pro Lab' : 'Tarifs'}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
              aria-expanded={menuOpen}
              className="grid size-11 place-items-center rounded-lg border border-gray-200 hover:bg-gray-50 lg:hidden"
            >
              <Menu aria-hidden className="size-5" />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
          <div>
            <p className="text-lg font-extrabold text-brand-900">Biocodon</p>
            <p className="mt-2 text-sm text-gray-600">
              Plateforme d’expérimentation et de modélisation moléculaire du dogme central, pour les laboratoires académiques, les chercheurs et les étudiants.
            </p>
            <p className="mt-3 text-xs text-gray-500">Traduction conforme au code génétique standard NCBI (Table 1). Calculs exécutés localement dans votre navigateur.</p>
          </div>
          <nav aria-label="Outils" className="md:col-span-2">
            <h2 className="text-xs font-bold tracking-wide text-gray-500 uppercase">Outils</h2>
            <ul className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              {TOOLS.map((t) => (
                <li key={t.path}>
                  <Link to={t.path} className="inline-flex min-h-10 items-center gap-2 text-sm text-gray-700 hover:text-brand-800 hover:underline">
                    {t.title}
                    {t.pro && <ProBadge />}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/tarifs" className="inline-flex min-h-10 items-center text-sm text-gray-700 hover:text-brand-800 hover:underline">
                  Licences & tarifs
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <p className="border-t border-gray-100 py-4 text-center text-xs text-gray-500">© {new Date().getFullYear()} Biocodon</p>
      </footer>
    </div>
  )
}
