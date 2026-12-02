import { useId, useMemo, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { applyMutation, aaThree, transcribe, translate, type MutationType } from '../lib/bio'
import { sampleById } from '../lib/samples'
import { fmt } from '../lib/format'
import { Card, CardTitle, PageHeader, Segmented, SeqLetters, cx } from '../components/ui'
import ProGate from '../components/ProGate'
import { useAppState } from '../state/AppState'

// Clinical examples on the HBB sample. Positions are 1-based on the coding strand.
const PRESETS: { label: string; type: MutationType; position: number; base: string }[] = [
  { label: 'Drépanocytose (HbS, Glu6Val)', type: 'substitution', position: 20, base: 'T' },
  { label: 'Non-sens (codon stop)', type: 'substitution', position: 22, base: 'T' },
  { label: 'Décalage du cadre (+1 G)', type: 'insertion', position: 20, base: 'G' },
  { label: 'Silencieuse (synonyme)', type: 'substitution', position: 9, base: 'T' },
]

const CONSEQUENCE_STYLE: Record<string, string> = {
  Silencieuse: 'bg-brand-50 text-brand-900 border-brand-200',
  'Faux-sens': 'bg-amber-50 text-amber-900 border-amber-200',
  'Non-sens': 'bg-rose-50 text-rose-900 border-rose-200',
  'Décalage du cadre': 'bg-rose-50 text-rose-900 border-rose-200',
  Aucune: 'bg-gray-50 text-gray-800 border-gray-200',
}

function ProteinRow({ protein, compare, label }: { protein: string; compare?: string; label: string }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-700">{label}</h3>
      <ol className="mt-1.5 flex flex-wrap gap-1">
        {protein.split('').map((aa, i) => {
          const changed = compare !== undefined && compare[i] !== aa
          return (
            <li key={i} className={cx('rounded-md border px-1.5 py-0.5 font-mono text-xs font-semibold', changed ? 'border-rose-400 bg-rose-100 text-rose-900' : 'border-gray-200 bg-white text-gray-800')}>
              {aaThree(aa)}
            </li>
          )
        })}
        <li className="rounded-md bg-gray-900 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">Stop/fin</li>
      </ol>
    </div>
  )
}

function Simulator() {
  const id = useId()
  const { active, loadSample } = useAppState()
  const dna = active.sequence
  const [type, setType] = useState<MutationType>('substitution')
  const [position, setPosition] = useState(Math.min(20, dna.length))
  const [base, setBase] = useState('T')

  const pos = Math.max(1, Math.min(position || 1, dna.length))
  const result = useMemo(() => applyMutation(dna, type, pos, base), [dna, type, pos, base])
  const wt = translate(transcribe(dna)).protein
  const mt = translate(transcribe(result.mutated)).protein
  const window0 = Math.max(0, pos - 21)

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    const hbb = sampleById('hbb')
    if (hbb && active.sampleId !== 'hbb') loadSample(hbb)
    setType(p.type)
    setPosition(p.position)
    setBase(p.base)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader icon={<Shuffle aria-hidden className="size-5" />} title="Analyse des mutations">
        Modifiez une base de <strong className="text-gray-900">{active.name}</strong> et observez l’effet sur l’ARNm et la protéine.
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-gray-700">Cas cliniques (gène HBB) :</span>
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => applyPreset(p)} className="min-h-9 rounded-full border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 hover:border-brand-600">
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <Card className="h-fit">
          <CardTitle>Paramètres</CardTitle>
          <p className="text-xs font-semibold text-gray-700">Type de mutation</p>
          <div className="mt-1.5">
            <Segmented
              label="Type de mutation"
              value={type}
              onChange={setType}
              options={[
                { value: 'substitution', label: 'Substitution' },
                { value: 'insertion', label: 'Insertion' },
                { value: 'deletion', label: 'Délétion' },
              ]}
            />
          </div>
          <label htmlFor={`${id}-pos`} className="mt-5 block text-xs font-semibold text-gray-700">
            Position (1 à {fmt(dna.length)})
          </label>
          <div className="mt-1.5 flex items-center gap-3">
            <input
              id={`${id}-pos`}
              type="number"
              inputMode="numeric"
              name="position"
              min={1}
              max={dna.length}
              value={position}
              onChange={(e) => setPosition(Number(e.target.value))}
              className="min-h-10 w-24 rounded-lg border border-gray-300 px-3 tabular-nums focus:border-brand-600"
            />
            <span className="text-sm text-gray-600">
              Base actuelle : <SeqLetters seq={dna[pos - 1] ?? ''} />
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={dna.length}
            value={pos}
            onChange={(e) => setPosition(Number(e.target.value))}
            aria-label="Position de la mutation"
            className="mt-3 w-full accent-brand-700"
          />
          {type !== 'deletion' && (
            <>
              <p className="mt-5 text-xs font-semibold text-gray-700">{type === 'insertion' ? 'Base insérée' : 'Remplacer par'}</p>
              <div role="radiogroup" aria-label={type === 'insertion' ? 'Base insérée' : 'Nouvelle base'} className="mt-1.5 grid grid-cols-4 gap-2">
                {['A', 'T', 'G', 'C'].map((b) => (
                  <button
                    key={b}
                    type="button"
                    role="radio"
                    aria-checked={base === b}
                    onClick={() => setBase(b)}
                    className={cx('min-h-11 rounded-lg border font-mono text-lg font-bold transition-colors', base === b ? 'border-brand-700 bg-brand-700 text-white' : 'border-gray-300 hover:border-brand-600')}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </>
          )}
        </Card>

        <div className="min-w-0 space-y-6">
          <div className={cx('rounded-2xl border p-5', CONSEQUENCE_STYLE[result.consequence])} aria-live="polite">
            <p className="text-xs font-semibold opacity-80">Conséquence · codon #{result.codonIndex}</p>
            <p className="mt-1 text-xl font-extrabold">{result.consequence}</p>
            <p className="mt-1 text-sm">{result.explanation}</p>
          </div>

          <Card>
            <CardTitle>ADN codant : sauvage et muté</CardTitle>
            <div className="space-y-1 overflow-x-auto overscroll-x-contain rounded-lg bg-gray-50 p-3 font-mono text-sm">
              <div className="whitespace-nowrap">
                <span className="inline-block w-16 font-sans text-xs text-gray-500">Sauvage</span>
                {window0 > 0 && '…'}
                <SeqLetters seq={dna.slice(window0, window0 + 42)} highlight={pos - 1 - window0} className="break-normal" />…
              </div>
              <div className="whitespace-nowrap">
                <span className="inline-block w-16 font-sans text-xs text-gray-500">Muté</span>
                {window0 > 0 && '…'}
                <SeqLetters seq={result.mutated.slice(window0, window0 + 42)} highlight={type === 'deletion' ? undefined : pos - 1 - window0} className="break-normal" />…
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle>Protéine : sauvage et mutée</CardTitle>
            <div className="space-y-4">
              <ProteinRow protein={wt} label={`Protéine sauvage (${fmt(wt.length)} aa)`} />
              <ProteinRow protein={mt} compare={wt} label={`Protéine mutée (${fmt(mt.length)} aa) · acides aminés modifiés en rouge`} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function MutationsPage() {
  return (
    <ProGate
      title="Analyse des mutations"
      features={[
        'Substitutions, insertions et délétions à n’importe quelle position',
        'Classement automatique : silencieuse, faux-sens, non-sens, décalage du cadre',
        'Cas cliniques prêts à l’emploi (drépanocytose…)',
      ]}
    >
      <Simulator />
    </ProGate>
  )
}
