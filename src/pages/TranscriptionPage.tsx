import { useMemo } from 'react'
import { Box, Info, Shuffle, Workflow } from 'lucide-react'
import { AA_INFO, aaThree, complement, transcribe, translate } from '../lib/bio'
import { fmt } from '../lib/format'
import { ButtonLink, Card, CardTitle, CopyButton, PageHeader, SeqLetters, cx } from '../components/ui'
import { useAppState } from '../state/AppState'

function StepNumber({ n }: { n: number }) {
  return <span className="grid size-7 place-items-center rounded-full bg-brand-700 text-xs font-bold text-white">{n}</span>
}

export default function TranscriptionPage() {
  const { active } = useAppState()
  const dna = active.sequence
  const mrna = transcribe(dna)
  const t = useMemo(() => translate(mrna), [mrna])
  const preview = dna.slice(0, 60)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        icon={<Workflow aria-hidden className="size-5" />}
        title="Transcription & traduction"
        actions={
          <>
            <ButtonLink to="/modele-3d" variant="secondary">
              <Box aria-hidden className="size-4" />
              Voir en 3D
            </ButtonLink>
            <ButtonLink to="/mutations" variant="secondary">
              <Shuffle aria-hidden className="size-4" />
              Tester une mutation
            </ButtonLink>
          </>
        }
      >
        Gène : <strong className="text-gray-900">{active.name}</strong>. Suivez l’information génétique de l’ADN double brin jusqu’à la chaîne polypeptidique.
      </PageHeader>

      {t.stoppedAt === null && (
        <div role="status" className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
          <p>
            <strong>Aucun codon stop (UAA, UAG, UGA) dans ce cadre.</strong> La lecture continue jusqu’à l’extrémité 3′ : la séquence est probablement un extrait de gène.
          </p>
        </div>
      )}

      <ol className="space-y-6">
        <li>
          <Card>
            <CardTitle icon={<StepNumber n={1} />} aside={<span className="text-xs text-gray-500 tabular-nums">{fmt(dna.length)} paires de bases</span>}>
              ADN double brin
            </CardTitle>
            <div className="overflow-x-auto overscroll-x-contain rounded-lg bg-gray-50 p-3 text-sm">
              <div className="whitespace-nowrap font-mono">
                <span className="text-gray-500">5′ — </span>
                <SeqLetters seq={preview} className="break-normal" />
                {dna.length > 60 && '…'}
                <span className="text-gray-500"> — 3′</span>
                <span className="ml-3 font-sans text-xs text-gray-500">brin codant</span>
              </div>
              <div className="whitespace-nowrap font-mono">
                <span className="text-gray-500">3′ — </span>
                <SeqLetters seq={complement(preview)} className="break-normal" />
                {dna.length > 60 && '…'}
                <span className="text-gray-500"> — 5′</span>
                <span className="ml-3 font-sans text-xs text-gray-500">brin matrice, lu par l’ARN polymérase</span>
              </div>
            </div>
            <p className="mt-3 text-sm text-gray-600">L’ARN polymérase avance sur le brin matrice de 3′ vers 5′ et synthétise un ARNm complémentaire et antiparallèle, de 5′ vers 3′.</p>
          </Card>
        </li>

        <li>
          <Card>
            <CardTitle icon={<StepNumber n={2} />} aside={<CopyButton text={mrna} label="Copier l’ARNm" />}>
              ARNm transcrit (5′ → 3′, T → U)
            </CardTitle>
            <ol className="flex flex-wrap gap-1.5" aria-label="Codons de l’ARNm">
              {t.codons.map((c, i) => {
                const aa = AA_INFO[translate(c).protein]?.three
                const isStop = t.stoppedAt === i + 1
                const isStart = c === 'AUG' && i === 0
                return (
                  <li
                    key={i}
                    className={cx(
                      'rounded-lg border px-2 py-1 text-center',
                      isStop ? 'border-gray-900 bg-gray-900 text-white' : isStart ? 'border-brand-600 bg-brand-50' : 'border-gray-200 bg-white',
                    )}
                  >
                    <span className="block text-[10px] text-gray-400 tabular-nums">#{i + 1}</span>
                    <span className="block font-mono text-sm font-semibold" translate="no">
                      {isStop ? c : <SeqLetters seq={c} />}
                    </span>
                    <span className={cx('block text-[10px] font-bold uppercase', isStop ? 'text-white' : 'text-gray-600')}>{isStop ? 'Stop' : aa}</span>
                  </li>
                )
              })}
            </ol>
            <ul className="mt-4 flex flex-wrap gap-4 text-xs text-gray-600">
              <li className="flex items-center gap-1.5">
                <span className="size-3 rounded border border-brand-600 bg-brand-50" aria-hidden /> Codon initiateur AUG
              </li>
              <li className="flex items-center gap-1.5">
                <span className="size-3 rounded bg-gray-900" aria-hidden /> Codon stop
              </li>
              <li className="flex items-center gap-1.5">
                <span className="size-3 rounded border border-gray-200 bg-white" aria-hidden /> Élongation
              </li>
            </ul>
          </Card>
        </li>

        <li>
          <Card>
            <CardTitle icon={<StepNumber n={3} />} aside={<CopyButton text={t.protein} label="Copier (1 lettre)" />}>
              Chaîne polypeptidique · <span className="tabular-nums">{fmt(t.protein.length)}</span> acides aminés
            </CardTitle>
            <ol className="flex flex-wrap items-center gap-1" aria-label="Acides aminés">
              <li className="mr-1 text-xs font-semibold text-gray-500">NH₂</li>
              {t.protein.split('').map((aa, i) => (
                <li key={i} title={`#${i + 1} ${AA_INFO[aa]?.name ?? ''}`} className="rounded-md border border-brand-200 bg-brand-50 px-1.5 py-0.5 text-center font-mono text-xs">
                  <span className="font-semibold text-brand-900">{aaThree(aa)}</span>
                </li>
              ))}
              <li className="ml-1 text-xs font-semibold text-gray-500">COOH</li>
            </ol>
            <h3 className="mt-5 text-xs font-semibold text-gray-700">Code à 1 lettre (IUPAC, FASTA)</h3>
            <p className="mt-1 rounded-lg bg-gray-50 p-3 font-mono text-sm break-all text-gray-900" translate="no">
              {t.protein || <span className="font-sans text-gray-500">Aucun acide aminé : la séquence fait moins de 3 bases.</span>}
            </p>
          </Card>
        </li>
      </ol>
    </div>
  )
}
