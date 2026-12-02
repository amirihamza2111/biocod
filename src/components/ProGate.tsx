import type { ReactNode } from 'react'
import { CheckCircle2, Lock } from 'lucide-react'
import { useAppState } from '../state/AppState'
import { Button, ButtonLink } from './ui'

/**
 * Shows the tool for Pro users. Free users get a clear explanation of what the tool does
 * and two ways forward, instead of a blurred page behind a modal.
 */
export default function ProGate({ title, features, children }: { title: string; features: string[]; children: ReactNode }) {
  const { plan, setPlan } = useAppState()
  if (plan === 'pro') return <>{children}</>
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-amber-100 text-amber-800">
          <Lock aria-hidden className="size-6" />
        </span>
        <p className="mt-4 text-xs font-bold tracking-wide text-amber-800 uppercase">Fonctionnalité Pro Lab</p>
        <h1 className="mt-1 text-2xl font-extrabold text-gray-900">{title}</h1>
        <ul className="mx-auto mt-6 max-w-md space-y-2 text-left">
          {features.map((f) => (
            <li key={f} className="flex gap-2 text-sm text-gray-700">
              <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-600" />
              {f}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          <ButtonLink to="/tarifs">Voir les tarifs Pro</ButtonLink>
          <Button variant="secondary" onClick={() => setPlan('pro')}>
            Activer l’essai Pro (démo)
          </Button>
        </div>
        <p className="mt-4 text-xs text-gray-500">L’essai de démonstration est enregistré dans ce navigateur uniquement.</p>
      </div>
    </div>
  )
}
