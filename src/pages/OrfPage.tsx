import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ScanSearch } from 'lucide-react'
import { findOrfs } from '../lib/bio'
import { fmt } from '../lib/format'
import { Card, CardTitle, CopyButton, PageHeader, Segmented, cx } from '../components/ui'
import ProGate from '../components/ProGate'
import { useAppState } from '../state/AppState'

const FRAMES = ['+1', '+2', '+3', '-1', '-2', '-3']
const THRESHOLDS = ['5', '10', '20', '30'] as const

function Finder() {
  const { active } = useAppState()
  const [params, setParams] = useSearchParams()
  const min = (params.get('min') ?? '10') as (typeof THRESHOLDS)[number]
  const selectedId = params.get('orf')
  const dna = active.sequence
  const orfs = useMemo(() => findOrfs(dna, Number(min)), [dna, min])
  const selected = orfs.find((o) => o.id === selectedId) ?? orfs[0]

  const set = (k: string, v: string | null) =>
    setParams(
      (p) => {
        if (v === null) p.delete(k)
        else p.set(k, v)
        return p
      },
      { replace: true },
    )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader icon={<ScanSearch aria-hidden className="size-5" />} title="Cadres ouverts de lecture (ORF)">
        Recherche des peptides qui commencent par AUG et finissent par un codon stop, sur les 3 cadres du brin sens et les 3 du brin complémentaire.
      </PageHeader>

      <Card>
        <CardTitle
          aside={
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-gray-700">Longueur min. :</span>
              <Segmented
                label="Longueur minimale"
                value={min}
                onChange={(v) => {
                  set('min', v === '10' ? null : v)
                  set('orf', null)
                }}
                options={THRESHOLDS.map((t) => ({ value: t, label: `≥ ${t} aa` }))}
              />
            </div>
          }
        >
          Carte des 6 cadres · <span className="tabular-nums">{fmt(dna.length)}</span> nt
        </CardTitle>
        <div className="space-y-1.5">
          {FRAMES.map((f) => (
            <div key={f} className="flex items-center gap-3">
              <span className="w-8 text-right font-mono text-xs font-bold text-gray-600">{f}</span>
              <div className="relative h-6 flex-1 rounded bg-gray-100">
                {orfs
                  .filter((o) => o.frame === f)
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => set('orf', o.id)}
                      aria-label={`${o.id}, cadre ${o.frame}, ${o.protein.length} acides aminés`}
                      className={cx('absolute inset-y-0 rounded transition-colors', selected?.id === o.id ? 'bg-brand-700' : f.startsWith('+') ? 'bg-brand-500/60 hover:bg-brand-600' : 'bg-violet-400/70 hover:bg-violet-500')}
                      style={{ left: `${((o.start - 1) / dna.length) * 100}%`, width: `${Math.max(((o.end - o.start + 1) / dna.length) * 100, 0.8)}%` }}
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-gray-500">Vert : brin sens (+1, +2, +3). Violet : brin complémentaire (−1, −2, −3). Positions sur le brin sens.</p>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card className="min-w-0">
          <CardTitle aside={<span className="text-xs text-gray-500 tabular-nums" aria-live="polite">{fmt(orfs.length)} ORF trouvé(s)</span>}>ORF triés par longueur</CardTitle>
          {orfs.length === 0 ? (
            <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">Aucun ORF avec ce seuil. Essayez une longueur minimale plus faible ou une séquence plus longue.</p>
          ) : (
            <div className="max-h-96 overflow-auto overscroll-contain">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white text-xs text-gray-500">
                  <tr>
                    <th scope="col" className="py-2 pr-2 font-semibold">ORF</th>
                    <th scope="col" className="py-2 pr-2 font-semibold">Cadre</th>
                    <th scope="col" className="py-2 pr-2 font-semibold">Début–fin</th>
                    <th scope="col" className="py-2 text-right font-semibold">Longueur</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {orfs.map((o) => (
                    <tr key={o.id} className={cx('border-t border-gray-100', selected?.id === o.id && 'bg-brand-50')}>
                      <td className="py-1">
                        <button type="button" onClick={() => set('orf', o.id)} aria-pressed={selected?.id === o.id} className="min-h-9 rounded px-1 font-semibold text-brand-800 hover:underline">
                          {o.id}
                        </button>
                      </td>
                      <td className="py-1 font-mono">{o.frame}</td>
                      <td className="py-1">
                        {fmt(o.start)}–{fmt(o.end)}
                      </td>
                      <td className="py-1 text-right">{fmt(o.protein.length)} aa</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card className="min-w-0" aria-live="polite">
          <CardTitle aside={selected && <CopyButton text={selected.protein} />}>{selected ? `Peptide de ${selected.id}` : 'Peptide'}</CardTitle>
          {selected ? (
            <>
              <p className="text-sm text-gray-600">
                Cadre <span className="font-mono">{selected.frame}</span> · {fmt(selected.protein.length)} acides aminés
              </p>
              <p className="mt-3 rounded-lg bg-gray-50 p-3 font-mono text-sm break-all" translate="no">
                {selected.protein}
              </p>
            </>
          ) : (
            <p className="text-sm text-gray-600">Sélectionnez un ORF dans la carte ou le tableau.</p>
          )}
        </Card>
      </div>
    </div>
  )
}

export default function OrfPage() {
  return (
    <ProGate title="Cadres ouverts de lecture (ORF)" features={['Recherche sur les 6 cadres de lecture', 'Seuil de longueur réglable', 'Peptide de chaque ORF prêt à copier']}>
      <Finder />
    </ProGate>
  )
}
