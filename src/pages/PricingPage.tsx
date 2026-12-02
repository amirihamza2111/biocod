import { useSearchParams } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { fmtEuro } from '../lib/format'
import { Button, Segmented, cx } from '../components/ui'
import { useAppState } from '../state/AppState'

// Prices: monthly 24 €, annual = 20 % off. Confirm these figures before going live.
const PRO_MONTHLY = 24
const PRO_ANNUAL_PER_MONTH = PRO_MONTHLY * 0.8

type Billing = 'mensuel' | 'annuel'

export default function PricingPage() {
  const { plan, setPlan } = useAppState()
  const [params, setParams] = useSearchParams()
  const billing: Billing = params.get('facturation') === 'annuel' ? 'annuel' : 'mensuel'
  const price = billing === 'annuel' ? PRO_ANNUAL_PER_MONTH : PRO_MONTHLY

  const plans = [
    {
      key: 'free',
      name: 'Découverte',
      who: 'Étudiants',
      price: fmtEuro(0),
      unit: '',
      sub: 'Gratuit, sans carte bancaire',
      features: [
        [true, 'Modèle 3D jusqu’à 100 paires de bases'],
        [true, 'Import FASTA et vérification'],
        [true, 'Transcription et traduction'],
        [true, 'Table interactive des 64 codons'],
        [true, 'Rétro-traduction dégénérée'],
        [true, 'Export CSV'],
        [false, 'Analyse des mutations'],
        [false, 'Recherche d’ORF sur 6 cadres'],
        [false, 'Export FASTA et rapport PDF'],
      ] as [boolean, string][],
    },
    {
      key: 'pro',
      name: 'Pro Lab',
      who: 'Chercheurs et enseignants',
      price: fmtEuro(price),
      unit: '/ chercheur / mois',
      sub: billing === 'annuel' ? `Facturé ${fmtEuro(price * 12)} par an` : 'Sans engagement',
      features: [
        [true, 'Tout le plan Découverte'],
        [true, 'Analyse des mutations et indels'],
        [true, 'Recherche d’ORF sur 6 cadres'],
        [true, 'Export FASTA et rapport PDF'],
        [true, 'Séquences longues sans limite'],
      ] as [boolean, string][],
    },
    {
      key: 'campus',
      name: 'Campus',
      who: 'Universités, lycées, hôpitaux',
      price: 'Sur devis',
      unit: '',
      sub: 'Licence pour tout l’établissement',
      features: [
        [true, 'Accès illimité étudiants et enseignants'],
        [true, 'SSO (RENATER, EduConnect, Shibboleth)'],
        [true, 'Console d’administration des classes'],
        [true, 'Formation des enseignants'],
        [true, 'Contrat RGPD et hébergement en France'],
      ] as [boolean, string][],
    },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Tarifs pour la recherche et l’enseignement</h1>
        <p className="mx-auto mt-3 max-w-2xl text-gray-600">Commencez gratuitement. Passez à Pro Lab pour les mutations, les ORF et les exports certifiés.</p>
        <div className="mt-6 flex justify-center">
          <Segmented
            label="Période de facturation"
            value={billing}
            onChange={(v) =>
              setParams(
                (p) => {
                  if (v === 'mensuel') p.delete('facturation')
                  else p.set('facturation', v)
                  return p
                },
                { replace: true },
              )
            }
            options={[
              { value: 'mensuel', label: 'Mensuel' },
              { value: 'annuel', label: <>Annuel <span className="text-brand-700">−20&nbsp;%</span></> },
            ]}
          />
        </div>
      </div>

      <ul className="mt-10 grid gap-6 lg:grid-cols-3">
        {plans.map((p) => {
          const current = (p.key === 'free' && plan === 'free') || (p.key === 'pro' && plan === 'pro')
          const featured = p.key === 'pro'
          return (
            <li key={p.key} className={cx('flex flex-col rounded-2xl border bg-white p-6 shadow-sm', featured ? 'border-brand-600 ring-1 ring-brand-600' : 'border-gray-200')}>
              {featured && <p className="mb-2 w-fit rounded-full bg-brand-700 px-2.5 py-0.5 text-[11px] font-bold text-white">Recommandé</p>}
              <h2 className="text-lg font-bold text-gray-900">{p.name}</h2>
              <p className="text-sm text-gray-600">{p.who}</p>
              <p className="mt-4">
                <span className="text-4xl font-extrabold text-gray-900 tabular-nums">{p.price}</span>
                <span className="ml-1 text-sm text-gray-600">{p.unit}</span>
              </p>
              <p className="mt-1 text-sm text-gray-600">{p.sub}</p>
              <ul className="mt-6 mb-6 space-y-2">
                {p.features.map(([ok, f]) => (
                  <li key={f} className={cx('flex gap-2 text-sm', ok ? 'text-gray-800' : 'text-gray-400')}>
                    {ok ? <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-600" /> : <X aria-hidden className="mt-0.5 size-4 shrink-0" />}
                    <span>
                      {!ok && <span className="sr-only">Non inclus : </span>}
                      {f}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto">
                {current ? (
                  <p className="flex min-h-11 items-center justify-center rounded-lg bg-gray-100 text-sm font-semibold text-gray-700">Votre plan actuel</p>
                ) : p.key === 'pro' ? (
                  <Button className="w-full" onClick={() => setPlan('pro')}>
                    Activer l’essai Pro (démo)
                  </Button>
                ) : p.key === 'free' ? (
                  <Button variant="secondary" className="w-full" onClick={() => setPlan('free')}>
                    Revenir au plan Découverte
                  </Button>
                ) : (
                  <a href="mailto:contact@biocodon.example" className="flex min-h-11 items-center justify-center rounded-lg border border-gray-300 text-sm font-semibold text-brand-800 hover:border-brand-600 hover:bg-brand-50">
                    Demander un devis
                  </a>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-6 text-center text-xs text-gray-500">L’essai Pro de démonstration est enregistré dans ce navigateur uniquement ; aucun paiement n’est demandé.</p>
    </div>
  )
}
