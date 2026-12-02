import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileText, Lock, Printer, Table } from 'lucide-react'
import { aaThree, complement, dnaStats, transcribe, translate } from '../lib/bio'
import { downloadText, fmt, fmtDate, wrap60 } from '../lib/format'
import { Button, Card, PageHeader, ProBadge, cx } from '../components/ui'
import { useAppState } from '../state/AppState'

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sequence'

export default function ExportPage() {
  const { active, plan } = useAppState()
  const [include, setInclude] = useState({ dna: true, mrna: true, protein: true })
  const dna = active.sequence
  const mrna = transcribe(dna)
  const t = translate(mrna)
  const stats = dnaStats(dna)
  const isPro = plan === 'pro'
  const name = slug(active.name)

  const exportFasta = () => {
    const parts: string[] = []
    if (include.dna) parts.push(`>${active.header} | ADN brin codant\n${wrap60(dna)}`)
    if (include.mrna) parts.push(`>${active.header} | ARNm\n${wrap60(mrna)}`)
    if (include.protein) parts.push(`>${active.header} | protéine\n${wrap60(t.protein)}`)
    downloadText(`${name}.fasta`, parts.join('\n') + '\n')
  }

  const exportCsv = () => {
    const rows = [['codon_n', 'adn', 'arnm', 'acide_amine_3', 'acide_amine_1']]
    t.codons.forEach((c, i) => {
      const aa = translate(c).protein || '*'
      rows.push([String(i + 1), c.replace(/U/g, 'T'), c, aaThree(aa), aa])
    })
    downloadText(`${name}-codons.csv`, rows.map((r) => r.join(',')).join('\n') + '\n', 'text/csv')
  }

  const formats = [
    { key: 'fasta', icon: FileText, title: 'FASTA (.fasta)', desc: 'Pour BLAST, NCBI et les séquenceurs.', pro: true, action: exportFasta, label: 'Télécharger le FASTA' },
    { key: 'csv', icon: Table, title: 'Tableur (.csv)', desc: 'Un codon par ligne, pour Excel, R ou pandas.', pro: false, action: exportCsv, label: 'Télécharger le CSV' },
    { key: 'pdf', icon: Printer, title: 'Rapport PDF', desc: 'Imprimez le rapport ci-dessous ou enregistrez-le en PDF.', pro: true, action: () => window.print(), label: 'Imprimer / PDF' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="no-print">
        <PageHeader icon={<Download aria-hidden className="size-5" />} title="Export & rapport">
          Exportez la séquence active (<strong className="text-gray-900">{active.name}</strong>) et ses produits de transcription et de traduction.
        </PageHeader>

        <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
          <Card className="h-fit">
            <fieldset>
              <legend className="text-sm font-bold text-gray-900">Séquences à inclure (FASTA)</legend>
              <div className="mt-3 space-y-1">
                {(
                  [
                    ['dna', 'ADN, brin codant'],
                    ['mrna', 'ARNm'],
                    ['protein', 'Protéine (code à 1 lettre)'],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-gray-50">
                    <input type="checkbox" checked={include[k]} onChange={(e) => setInclude((s) => ({ ...s, [k]: e.target.checked }))} className="size-4 accent-brand-700" />
                    <span className="text-sm text-gray-800">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Card>

          <ul className="grid gap-4 sm:grid-cols-3">
            {formats.map((f) => {
              const locked = f.pro && !isPro
              const disabled = f.key === 'fasta' && !include.dna && !include.mrna && !include.protein
              return (
                <li key={f.key} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <f.icon aria-hidden className="size-6 text-brand-700" />
                    {f.pro ? <ProBadge /> : <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-800">Gratuit</span>}
                  </div>
                  <h2 className="mt-3 font-bold text-gray-900">{f.title}</h2>
                  <p className="mt-1 mb-4 text-sm text-gray-600">{f.desc}</p>
                  {locked ? (
                    <Link to="/tarifs" className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-900 hover:bg-amber-100">
                      <Lock aria-hidden className="size-4" />
                      Débloquer avec Pro
                    </Link>
                  ) : (
                    <Button className="mt-auto" onClick={f.action} disabled={disabled}>
                      {f.label}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
        <h2 className="mt-10 mb-3 text-lg font-bold text-gray-900">Aperçu du rapport</h2>
      </div>

      <article className={cx('rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 print:border-0 print:p-0 print:shadow-none')}>
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-4">
          <div>
            <p className="text-xs font-bold tracking-wide text-brand-700 uppercase">Biocodon · Rapport de simulation</p>
            <h2 className="mt-1 text-xl font-extrabold text-gray-900">{active.name}</h2>
            {active.organism && <p className="text-sm text-gray-600 italic">{active.organism}</p>}
          </div>
          <p className="text-sm text-gray-600">{fmtDate(new Date())}</p>
        </header>

        <h3 className="mt-5 text-sm font-bold text-gray-900">1. Propriétés physico-chimiques</h3>
        <dl className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [`${fmt(stats.length)} pb`, 'Longueur'],
            [`${fmt(stats.gcPercent, 1)} %`, 'GC'],
            [`${fmt(stats.tm, 1)} °C`, 'Tm'],
            [fmt(stats.hBonds), 'Liaisons H'],
          ].map(([v, k]) => (
            <div key={k} className="rounded-lg bg-gray-50 p-3">
              <dd className="font-bold text-gray-900 tabular-nums">{v}</dd>
              <dt className="text-xs text-gray-600">{k}</dt>
            </div>
          ))}
        </dl>

        <h3 className="mt-5 text-sm font-bold text-gray-900">2. Duplex ADN</h3>
        <p className="mt-2 font-mono text-xs break-all text-gray-800">5′-{dna}-3′ (brin codant)</p>
        <p className="mt-1 font-mono text-xs break-all text-gray-800">3′-{complement(dna)}-5′ (brin matrice)</p>

        <h3 className="mt-5 text-sm font-bold text-gray-900">3. ARNm (5′ → 3′)</h3>
        <p className="mt-2 font-mono text-xs break-all text-gray-800">{mrna}</p>

        <h3 className="mt-5 text-sm font-bold text-gray-900">4. Protéine · {fmt(t.protein.length)} acides aminés</h3>
        <p className="mt-2 font-mono text-xs break-all text-gray-800">{t.protein}</p>
        <p className="mt-6 border-t border-gray-200 pt-3 text-xs text-gray-500">Traduction selon le code génétique standard NCBI (Table 1). Calculé localement par Biocodon.</p>
      </article>
    </div>
  )
}
