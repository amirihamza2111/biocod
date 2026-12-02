import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Box, CheckCircle2, FileUp, FlaskConical } from 'lucide-react'
import { BASE_COLORS, aaThree, transcribe, translate } from '../lib/bio'
import { SAMPLES } from '../lib/samples'
import { TOOLS } from '../lib/tools'
import { fmt } from '../lib/format'
import { ButtonLink, ProBadge, SeqLetters } from '../components/ui'
import { useAppState } from '../state/AppState'

function Sandbox() {
  const id = useId()
  const [raw, setRaw] = useState('ATGGTGCACCTGACTCCTGAGGAGAAGTCT')
  const dna = raw.toUpperCase().replace(/[^ATGC]/g, '')
  const hasInvalid = raw.replace(/\s/g, '').length !== dna.length
  const mrna = transcribe(dna)
  const t = useMemo(() => translate(mrna), [mrna])

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg shadow-brand-900/5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-900">Essayez : de l’ADN à la protéine</h2>
        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700">Temps réel</span>
      </div>
      <label htmlFor={id} className="flex items-baseline justify-between text-xs font-semibold text-gray-700">
        Brin codant ADN (5′ → 3′)
        <span className="font-normal text-gray-500 tabular-nums">{fmt(dna.length)} nucléotides</span>
      </label>
      <input
        id={id}
        name="sandbox-dna"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        autoCapitalize="characters"
        placeholder="ATGGTGCACCTG…"
        aria-describedby={hasInvalid ? `${id}-err` : undefined}
        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 font-mono text-sm tracking-wide focus:border-brand-600 focus:bg-white"
      />
      {hasInvalid && (
        <p id={`${id}-err`} className="mt-1 text-xs text-rose-700" aria-live="polite">
          Les caractères autres que A, T, G et C sont ignorés.
        </p>
      )}

      <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-3">
        <p className="text-xs font-bold text-violet-900">1. Transcription (ARNm 5′ → 3′, T → U)</p>
        <p className="mt-1 min-h-5 text-sm">
          {mrna ? <SeqLetters seq={mrna} /> : <span className="text-gray-500">Saisissez une séquence ci-dessus.</span>}
        </p>
      </div>
      <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
        <p className="text-xs font-bold text-brand-900">2. Traduction (codons de 3 bases)</p>
        <ul className="mt-2 flex min-h-7 flex-wrap gap-1" aria-label="Chaîne peptidique">
          {t.protein.split('').map((aa, i) => (
            <li key={i} className="rounded-md border border-brand-200 bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-800">
              {aaThree(aa)}
            </li>
          ))}
          {t.stoppedAt !== null && <li className="rounded-md bg-gray-900 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">Stop</li>}
        </ul>
      </div>
    </div>
  )
}

export default function Home() {
  const { active } = useAppState()
  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-[#f7fbf8]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-800">
              <FlaskConical aria-hidden className="size-4" />
              Pour l’université et les laboratoires de biologie moléculaire
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              De l’ADN à la protéine, <span className="text-brand-700">en 3D et en temps réel</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-gray-600">
              Simulez la transcription et la traduction de vos séquences, visualisez la double hélice, testez des mutations et explorez le code génétique.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/sequence" className="px-5">
                <FileUp aria-hidden className="size-4" />
                Importer une séquence
              </ButtonLink>
              <ButtonLink to="/modele-3d" variant="secondary" className="px-5">
                <Box aria-hidden className="size-4" />
                Voir le modèle 3D
              </ButtonLink>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
              {['Code génétique NCBI Table 1', 'Orientation 5′ → 3′ stricte', 'Calculs 100 % locaux'].map((x) => (
                <li key={x} className="flex items-center gap-1.5">
                  <CheckCircle2 aria-hidden className="size-4 text-brand-600" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <Sandbox />
        </div>
      </section>

      <section aria-labelledby="samples-title" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="samples-title" className="text-2xl font-extrabold text-gray-900">
              Gènes de référence
            </h2>
            <p className="mt-1 text-gray-600">Chargez une séquence étalon en un clic pour vos travaux pratiques.</p>
          </div>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLES.map((s) => {
            const isActive = active.sampleId === s.id
            return (
              <li key={s.id}>
                <Link
                  to={`/transcription?gene=${s.id}`}
                  className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-[border-color,box-shadow] hover:border-brand-600 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-gray-500 italic">{s.organism}</span>
                    <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 font-semibold text-gray-700 tabular-nums">{fmt(s.sequence.length)}&nbsp;pb</span>
                  </div>
                  <h3 className="mt-3 font-bold text-gray-900">{s.name}</h3>
                  <p className="mt-1 text-sm text-gray-600">{s.note}</p>
                  <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-brand-700 group-hover:text-brand-900">
                    {isActive ? 'Séquence active · Ouvrir' : 'Charger et simuler'}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="tools-title" className="border-y border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 id="tools-title" className="text-2xl font-extrabold text-gray-900">
            Tous les outils
          </h2>
          <p className="mt-1 text-gray-600">Chaque module répond aux besoins de l’enseignement universitaire et de la recherche.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.map((t) => (
              <li key={t.path}>
                <Link
                  to={t.path}
                  className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-[#fbfdfc] p-5 transition-[border-color,box-shadow] hover:border-brand-600 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-brand-100 text-brand-700">
                      <t.icon aria-hidden className="size-5" />
                    </span>
                    {t.pro && <ProBadge />}
                  </div>
                  <h3 className="mt-4 font-bold text-gray-900">{t.title}</h3>
                  <p className="mt-1 text-sm text-gray-600">{t.description}</p>
                  <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-brand-700 group-hover:text-brand-900">
                    {t.cta}
                    <ArrowRight aria-hidden className="size-4" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="palette-title" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 id="palette-title" className="text-lg font-bold text-gray-900">
          Code couleur des bases azotées
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            ['A', 'Adénine', 'Purine (ADN & ARN)'],
            ['T', 'Thymine', 'Pyrimidine (ADN)'],
            ['G', 'Guanine', 'Purine (ADN & ARN)'],
            ['C', 'Cytosine', 'Pyrimidine (ADN & ARN)'],
            ['U', 'Uracile', 'Pyrimidine (ARN)'],
          ].map(([b, name, kind]) => (
            <li key={b} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
              <span className="grid size-10 place-items-center rounded-lg font-mono text-lg font-bold text-white" style={{ background: BASE_COLORS[b] }}>
                {b}
              </span>
              <span>
                <span className="block text-sm font-semibold text-gray-900">{name}</span>
                <span className="block text-xs text-gray-600">{kind}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
