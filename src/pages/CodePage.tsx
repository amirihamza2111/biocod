import { useId, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Grid3x3, Search } from 'lucide-react'
import { AA_INFO, CLASS_LABELS, CLASS_STYLES, CODON_TABLE, RNA_ORDER, aaThree, synonymsOf, type AaClass } from '../lib/bio'
import { fmt } from '../lib/format'
import { Card, CardTitle, PageHeader, Segmented, cx } from '../components/ui'

type Filter = 'all' | AaClass

export default function CodePage() {
  // Selected codon, filter and search live in the URL so a view can be shared.
  const [params, setParams] = useSearchParams()
  const selected = (params.get('codon') ?? 'AUG').toUpperCase()
  const filter = (params.get('classe') ?? 'all') as Filter
  const query = params.get('q') ?? ''
  const searchId = useId()

  const update = (k: string, v: string, def: string) =>
    setParams(
      (p) => {
        if (v === def) p.delete(k)
        else p.set(k, v)
        return p
      },
      { replace: true },
    )

  const selAa = CODON_TABLE[selected] ?? 'M'
  const info = AA_INFO[selAa]
  const synonyms = synonymsOf(selAa)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (codon: string) => {
      const aa = CODON_TABLE[codon]
      if (filter !== 'all' && AA_INFO[aa]?.cls !== filter) return false
      if (!q) return true
      const a = AA_INFO[aa]
      return codon.toLowerCase().includes(q) || (a ? [a.one, a.three, a.name].some((x) => x.toLowerCase().includes(q)) : 'stop'.includes(q))
    }
  }, [query, filter])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader icon={<Grid3x3 aria-hidden className="size-5" />} title="Code génétique standard (64 codons)">
        Table NCBI n°&nbsp;1. Sélectionnez un codon pour voir ses synonymes et les propriétés de l’acide aminé.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card className="min-w-0">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative">
              <label htmlFor={searchId} className="sr-only">
                Rechercher un codon ou un acide aminé
              </label>
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" />
              <input
                id={searchId}
                type="search"
                name="q"
                value={query}
                onChange={(e) => update('q', e.target.value, '')}
                placeholder="Codon ou acide aminé, ex. Leu…"
                autoComplete="off"
                spellCheck={false}
                className="min-h-10 w-full rounded-lg border border-gray-300 py-2 pr-3 pl-9 text-sm focus:border-brand-600 sm:w-64"
              />
            </div>
            <Segmented
              label="Filtrer par classe chimique"
              value={filter}
              onChange={(v) => update('classe', v, 'all')}
              options={[{ value: 'all' as Filter, label: 'Tous' }, ...(Object.keys(CLASS_LABELS) as AaClass[]).map((c) => ({ value: c as Filter, label: CLASS_LABELS[c] }))]}
            />
          </div>

          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-[34rem] border-separate border-spacing-1 text-center">
              <caption className="sr-only">Table du code génétique : 1re base en ligne, 2e base en colonne, 3e base dans chaque case</caption>
              <thead>
                <tr className="text-xs text-gray-500">
                  <th scope="col">1re base</th>
                  {RNA_ORDER.map((b) => (
                    <th key={b} scope="col" className="font-mono text-sm font-bold text-gray-800">
                      {b}
                    </th>
                  ))}
                  <th scope="col">3e base</th>
                </tr>
              </thead>
              <tbody>
                {RNA_ORDER.map((b1) =>
                  RNA_ORDER.map((b3, k) => (
                    <tr key={b1 + b3}>
                      {k === 0 && (
                        <th scope="row" rowSpan={4} className="font-mono text-sm font-bold text-gray-800">
                          {b1}
                        </th>
                      )}
                      {RNA_ORDER.map((b2) => {
                        const codon = b1 + b2 + b3
                        const aa = CODON_TABLE[codon]
                        const cls = aa === '*' ? 'stop' : AA_INFO[aa].cls
                        const isSel = codon === selected
                        const isSyn = !isSel && aa === selAa
                        const dim = !matches(codon)
                        return (
                          <td key={codon} className="p-0">
                            <button
                              type="button"
                              onClick={() => update('codon', codon, 'AUG')}
                              aria-pressed={isSel}
                              aria-label={`${codon} : ${aa === '*' ? 'codon stop' : AA_INFO[aa].name}`}
                              className={cx(
                                'w-full rounded-lg border px-1 py-1.5 transition-[opacity,box-shadow]',
                                CLASS_STYLES[cls],
                                isSel && 'ring-2 ring-brand-700 ring-offset-1',
                                isSyn && 'ring-2 ring-brand-500/60',
                                dim && 'opacity-25',
                              )}
                            >
                              <span className="block font-mono text-sm font-bold" translate="no">
                                {codon}
                              </span>
                              <span className="block text-[11px] font-semibold uppercase">{aaThree(aa)}</span>
                            </button>
                          </td>
                        )
                      })}
                      <td className="font-mono text-xs text-gray-500">{b3}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-gray-500">61 codons sens + 3 codons stop = 64 triplets.</p>
        </Card>

        <Card className="h-fit lg:sticky lg:top-20" aria-live="polite">
          {info ? (
            <>
              <p className="text-xs font-semibold text-gray-500">{CLASS_LABELS[info.cls].replace(/s$/, '')}</p>
              <h2 className="mt-1 text-2xl font-extrabold text-gray-900">
                {info.name}
                {selected === 'AUG' && <span className="ml-2 text-sm font-semibold text-brand-700">(Start)</span>}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {info.three} · {info.one}
              </p>
              <h3 className="mt-5 text-xs font-semibold text-gray-700">Codons synonymes ({synonyms.length})</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {synonyms.map((c) => (
                  <li key={c}>
                    <button
                      type="button"
                      onClick={() => update('codon', c, 'AUG')}
                      className={cx('min-h-9 rounded-lg border px-2.5 font-mono text-sm font-semibold', c === selected ? 'border-brand-700 bg-brand-700 text-white' : 'border-gray-300 hover:border-brand-600')}
                    >
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
              {synonyms.length > 1 && <p className="mt-2 text-xs text-gray-600">Ces codons diffèrent surtout par la 3e base (« wobble ») sans changer l’acide aminé.</p>}
              <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Masse moléculaire', `${fmt(info.mass, 2)} g/mol`],
                  ['Point isoélectrique', fmt(info.pI, 2)],
                  ['Formule brute', info.formula],
                  ['Hydropathie (Kyte-Doolittle)', `${info.hydropathy > 0 ? '+' : ''}${fmt(info.hydropathy, 1)}`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-gray-50 p-3">
                    <dt className="text-xs text-gray-600">{k}</dt>
                    <dd className="mt-0.5 font-semibold text-gray-900 tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <>
              <CardTitle>Codon stop {selected}</CardTitle>
              <p className="text-sm text-gray-600">UAA, UAG et UGA ne codent aucun acide aminé : ils signalent la fin de la traduction et la libération de la chaîne polypeptidique.</p>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
