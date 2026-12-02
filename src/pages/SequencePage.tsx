import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AlertCircle, Box, CheckCircle2, FileUp, Upload, Workflow } from 'lucide-react'
import { complement, dnaStats, parseFasta, reverseComplement, BASE_COLORS } from '../lib/bio'
import { SAMPLES } from '../lib/samples'
import { fmt, wrap60 } from '../lib/format'
import { Button, ButtonLink, Card, CardTitle, PageHeader, SeqLetters, Stat, cx } from '../components/ui'
import { useAppState } from '../state/AppState'

type Orientation = 'coding' | 'template'

export default function SequencePage() {
  const { active, setActive, loadSample } = useAppState()
  const id = useId()
  const [text, setText] = useState(() => `>${active.header}\n${wrap60(active.sequence)}`)
  const [orientation, setOrientation] = useState<Orientation>('coding')
  const [submitted, setSubmitted] = useState(false)
  const [saved, setSaved] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // When the active sequence changes elsewhere (sample button), show it in the editor.
  useEffect(() => {
    setText(`>${active.header}\n${wrap60(active.sequence)}`)
  }, [active.header, active.sequence])

  const parsed = useMemo(() => parseFasta(text), [text])
  const coding = orientation === 'coding' ? parsed.sequence : reverseComplement(parsed.sequence)
  const valid = parsed.errors.length === 0
  const isApplied = valid && coding === active.sequence
  const stats = dnaStats(active.sequence)

  const apply = () => {
    setSubmitted(true)
    if (!valid) {
      // Focus the field; its error message is linked with aria-describedby.
      textareaRef.current?.focus()
      return
    }
    setActive({
      name: parsed.header ? parsed.header.split(/\s+/).slice(1, 6).join(' ') || parsed.header : 'Séquence personnalisée',
      header: parsed.header || 'Séquence personnalisée',
      organism: '',
      sequence: coding,
      sampleId: SAMPLES.find((s) => s.sequence === coding)?.id ?? null,
    })
    // The editor now shows the coding strand, so the orientation goes back to "coding".
    setOrientation('coding')
    setSaved(true)
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    setText(await f.text())
    setSubmitted(false)
    setSaved(false)
  }

  const showErrors = submitted && !valid

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader icon={<FileUp aria-hidden className="size-5" />} title="Importer une séquence">
        Collez une séquence au format FASTA ou du texte brut. Seules les bases A, T, G et C sont acceptées ; les espaces et les numéros sont ignorés.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-gray-700">Exemples :</span>
            {SAMPLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  loadSample(s)
                  setSubmitted(false)
                  setSaved(false)
                }}
                className={cx(
                  'min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors',
                  active.sampleId === s.id ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-gray-300 text-gray-700 hover:border-brand-600',
                )}
              >
                {s.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <label htmlFor={id} className="text-sm font-semibold text-gray-900">
              Séquence FASTA ou texte brut
            </label>
            <input type="file" accept=".fasta,.fa,.fna,.txt" className="sr-only" id={`${id}-file`} onChange={(e) => onFile(e.target.files?.[0])} />
            <label
              htmlFor={`${id}-file`}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition-colors hover:border-brand-600 has-[:focus-visible]:outline-2"
            >
              <Upload aria-hidden className="size-4" />
              Choisir un fichier .fasta / .txt
            </label>
          </div>
          <textarea
            ref={textareaRef}
            id={id}
            name="fasta"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setSaved(false)
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              onFile(e.dataTransfer.files[0])
            }}
            rows={9}
            autoComplete="off"
            spellCheck={false}
            placeholder={'>Mon gène\nATGGTGCACCTGACTCCTGAG…'}
            aria-invalid={showErrors}
            aria-describedby={`${id}-help ${showErrors ? `${id}-err` : ''}`}
            className={cx(
              'mt-2 w-full resize-y rounded-lg border bg-gray-50 p-3 font-mono text-sm break-all focus:bg-white',
              showErrors ? 'border-rose-500' : 'border-gray-300 focus:border-brand-600',
            )}
          />
          <p id={`${id}-help`} className="mt-1 text-xs text-gray-500">
            Vous pouvez aussi déposer un fichier dans la zone. Ligne d’en-tête facultative, commençant par « &gt; ».
          </p>
          {showErrors && (
            <p id={`${id}-err`} role="alert" className="mt-2 flex gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
              <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              {parsed.errors[0].message}
            </p>
          )}

          <fieldset className="mt-5">
            <legend className="text-sm font-semibold text-gray-900">Ce brin est…</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {(
                [
                  ['coding', 'Le brin codant (sens)', 'Cas habituel : l’ARNm a la même séquence, avec U à la place de T.'],
                  ['template', 'Le brin matrice (antisens)', 'Biocodon calcule le brin codant par complément inverse.'],
                ] as const
              ).map(([v, title, desc]) => (
                <label
                  key={v}
                  className={cx(
                    'flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors',
                    orientation === v ? 'border-brand-600 bg-brand-50' : 'border-gray-200 hover:border-gray-400',
                  )}
                >
                  <input type="radio" name="orientation" value={v} checked={orientation === v} onChange={() => setOrientation(v)} className="mt-1 accent-brand-700" />
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">{title}</span>
                    <span className="block text-xs text-gray-600">{desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
            <Button onClick={apply} disabled={isApplied}>
              <CheckCircle2 aria-hidden className="size-4" />
              {isApplied ? 'Séquence active' : 'Utiliser cette séquence'}
            </Button>
            <span className="text-sm text-gray-600 tabular-nums" aria-live="polite">
              {valid ? `${fmt(coding.length)} nucléotides valides` : 'Séquence invalide'}
              {saved && isApplied && ' · enregistrée'}
            </span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardTitle aside={<span className="text-xs text-gray-500">Séquence active</span>}>Propriétés physico-chimiques</CardTitle>
            <div className="grid grid-cols-2 gap-3">
              <Stat value={`${fmt(stats.length)}`} label="Longueur (pb)" />
              <Stat value={`${fmt(stats.gcPercent, 1)} %`} label="Teneur en GC" />
              <Stat value={`${fmt(stats.tm, 1)} °C`} label="Température de fusion (Tm)" />
              <Stat value={`${fmt(stats.massKDa, 1)} kDa`} label="Masse (ADN double brin)" />
            </div>
            <p className="mt-4 text-xs font-semibold text-gray-700">
              Distribution des bases · <span className="tabular-nums">{fmt(stats.hBonds)}</span> liaisons H
            </p>
            <div className="mt-2 flex h-3 overflow-hidden rounded-full" aria-hidden>
              {(['A', 'T', 'G', 'C'] as const).map((b) => (
                <span key={b} style={{ width: `${(100 * stats.counts[b]) / (stats.length || 1)}%`, background: BASE_COLORS[b] }} />
              ))}
            </div>
            <dl className="mt-2 grid grid-cols-4 gap-2 text-center text-xs">
              {(['A', 'T', 'G', 'C'] as const).map((b) => (
                <div key={b}>
                  <dt className="font-bold" style={{ color: BASE_COLORS[b] }}>
                    {b}
                  </dt>
                  <dd className="tabular-nums text-gray-700">{fmt(stats.counts[b])}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card>
            <CardTitle>Étapes suivantes</CardTitle>
            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
              <ButtonLink to="/transcription" className="flex-1">
                <Workflow aria-hidden className="size-4" />
                Transcrire et traduire
              </ButtonLink>
              <ButtonLink to="/modele-3d" variant="secondary" className="flex-1">
                <Box aria-hidden className="size-4" />
                Voir en 3D
              </ButtonLink>
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <CardTitle aside={<span className="text-xs text-gray-500 tabular-nums">{fmt(active.sequence.length)} pb</span>}>Duplex ADN (Watson-Crick)</CardTitle>
        <div className="overflow-x-auto overscroll-x-contain rounded-lg bg-gray-50 p-3 font-mono text-sm">
          <div className="whitespace-nowrap">
            <span className="text-gray-500">5′ </span>
            <SeqLetters seq={active.sequence.slice(0, 60)} className="break-normal" />
            {active.sequence.length > 60 && '…'} <span className="text-gray-500">3′</span> <span className="font-sans text-xs text-gray-500">brin codant</span>
          </div>
          <div className="whitespace-nowrap">
            <span className="text-gray-500">3′ </span>
            <SeqLetters seq={complement(active.sequence.slice(0, 60))} className="break-normal" />
            {active.sequence.length > 60 && '…'} <span className="text-gray-500">5′</span> <span className="font-sans text-xs text-gray-500">brin matrice</span>
          </div>
        </div>
        <p className="mt-3 text-sm text-gray-600">Le brin matrice est complémentaire et antiparallèle. L’ARN polymérase le lit de 3′ vers 5′ pour synthétiser l’ARNm de 5′ vers 3′.</p>
      </Card>

      <Card className="mt-6">
        <CardTitle>Séquence par blocs de 10 bases</CardTitle>
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-4 gap-y-2 font-mono text-sm">
          {(active.sequence.match(/.{1,10}/g) ?? []).map((block, i) => (
            <li key={i} className="flex gap-2">
              <span className="w-9 shrink-0 text-right text-xs leading-5 text-gray-400 tabular-nums">{i * 10 + 1}</span>
              <SeqLetters seq={block} />
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
