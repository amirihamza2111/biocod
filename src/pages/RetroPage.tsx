import { useId, useMemo, useState } from 'react'
import { AlertCircle, RefreshCw, Repeat2 } from 'lucide-react'
import { HUMAN_PREFERRED, aaThree, gcPercent, parseProtein, synonymsOf, transcribe, translate } from '../lib/bio'
import { fmt, fmtBig } from '../lib/format'
import { Button, Card, CardTitle, CopyButton, PageHeader, SeqLetters } from '../components/ui'
import { useAppState } from '../state/AppState'

/** Small seeded PRNG so "random" candidates are stable until the user asks for new ones. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const gcCount = (c: string) => c.split('').filter((b) => b === 'G' || b === 'C').length

function candidates(aas: string[], seed: number) {
  const withStop = [...aas, '*']
  const pick = (choose: (syn: string[], aa: string) => string) => withStop.map((aa) => choose(synonymsOf(aa), aa)).join('')
  const rand = mulberry32(seed)
  return [
    { title: 'Codons humains les plus fréquents', note: 'Optimisation pour l’expression chez l’humain.', seq: pick((_, aa) => HUMAN_PREFERRED[aa]) },
    { title: 'GC maximal', note: 'Codons les plus riches en G et C : ARNm plus stable.', seq: pick((s) => [...s].sort((a, b) => gcCount(b) - gcCount(a))[0]) },
    { title: 'GC minimal', note: 'Codons les plus riches en A et U.', seq: pick((s) => [...s].sort((a, b) => gcCount(a) - gcCount(b))[0]) },
    { title: 'Tirage aléatoire A', note: 'Un codon synonyme au hasard pour chaque position.', seq: pick((s) => s[Math.floor(rand() * s.length)]) },
    { title: 'Tirage aléatoire B', note: 'Un autre tirage indépendant.', seq: pick((s) => s[Math.floor(rand() * s.length)]) },
  ]
}

const EXAMPLES = [
  { label: 'HBB (10 aa)', value: 'Met-Val-His-Leu-Thr-Pro-Glu-Glu-Lys-Ser' },
  { label: 'Peptide court', value: 'MAGIC' },
]

export default function RetroPage() {
  const id = useId()
  const { active } = useAppState()
  const [input, setInput] = useState(EXAMPLES[0].value)
  const [seed, setSeed] = useState(1)
  const { aas, error } = parseProtein(input)

  const total = useMemo(() => [...aas, '*'].reduce((acc, aa) => acc * BigInt(synonymsOf(aa).length), 1n), [aas])
  const list = useMemo(() => (error ? [] : candidates(aas, seed)), [aas, error, seed])
  const activeProtein = translate(transcribe(active.sequence)).protein

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader icon={<Repeat2 aria-hidden className="size-5" />} title="Rétro-traduction dégénérée">
        Plusieurs codons codent pour le même acide aminé. Comptez tous les ARNm possibles pour une protéine et comparez des séquences candidates.
      </PageHeader>

      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">Exemples :</span>
          {[...EXAMPLES, ...(activeProtein ? [{ label: `Protéine active (${activeProtein.length} aa)`, value: activeProtein }] : [])].map((e) => (
            <button key={e.label} type="button" onClick={() => setInput(e.value)} className="min-h-9 rounded-full border border-gray-300 px-3 text-xs font-semibold text-gray-700 hover:border-brand-600">
              {e.label}
            </button>
          ))}
        </div>
        <label htmlFor={id} className="text-sm font-semibold text-gray-900">
          Séquence protéique
        </label>
        <textarea
          id={id}
          name="protein"
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder="Met-Val-His… ou MVH…"
          aria-invalid={!!error}
          aria-describedby={`${id}-help ${error ? `${id}-err` : ''}`}
          className="mt-2 w-full rounded-lg border border-gray-300 bg-gray-50 p-3 font-mono text-sm break-all focus:border-brand-600 focus:bg-white"
        />
        <p id={`${id}-help`} className="mt-1 text-xs text-gray-500">
          Codes à 3 lettres (Met, Ala…) séparés par des tirets ou des espaces, ou codes à 1 lettre (MAC…). Le codon stop est ajouté automatiquement.
        </p>
        {error && (
          <p id={`${id}-err`} role="alert" className="mt-2 flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
            <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
      </Card>

      {!error && (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
            <Card>
              <CardTitle>Codons possibles par position</CardTitle>
              <ol className="flex flex-wrap gap-1.5">
                {[...aas, '*'].map((aa, i) => (
                  <li key={i} className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-center">
                    <span className="block font-mono text-xs font-semibold text-gray-900">{aaThree(aa)}</span>
                    <span className="block text-[11px] text-gray-600 tabular-nums">×{synonymsOf(aa).length}</span>
                  </li>
                ))}
              </ol>
            </Card>
            <section className="rounded-2xl bg-brand-900 p-5 text-white shadow-sm sm:p-6" aria-live="polite">
              <p className="text-xs font-semibold text-brand-100">ARNm possibles (produit des choix)</p>
              <p className="mt-2 text-3xl font-extrabold break-all tabular-nums">{fmtBig(total)}</p>
              <p className="mt-2 text-sm text-brand-100">séquences différentes codent exactement cette protéine de {fmt(aas.length)} acides aminés.</p>
            </section>
          </div>

          <Card className="mt-6">
            <CardTitle
              aside={
                <Button variant="secondary" onClick={() => setSeed((s) => s + 1)}>
                  <RefreshCw aria-hidden className="size-4" />
                  Nouveaux tirages
                </Button>
              }
            >
              5 ARNm candidats
            </CardTitle>
            <ol className="space-y-3">
              {list.map((c, i) => (
                <li key={c.title} className="rounded-xl border border-gray-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {i + 1}. {c.title}
                      </h3>
                      <p className="text-xs text-gray-600">
                        {c.note} · GC&nbsp;: <span className="tabular-nums">{fmt(gcPercent(c.seq), 1)}&nbsp;%</span>
                      </p>
                    </div>
                    <CopyButton text={c.seq} />
                  </div>
                  <p className="mt-2 text-sm">
                    <span className="text-gray-500">5′-</span>
                    <SeqLetters seq={c.seq.match(/.{3}/g)?.join(' ') ?? ''} />
                    <span className="text-gray-500">-3′</span>
                  </p>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs text-gray-500">
              Les fréquences de codons humains viennent de la base Kazusa (Homo sapiens). Le choix réel d’un ARNm thérapeutique tient aussi compte de la structure secondaire, non calculée ici.
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
