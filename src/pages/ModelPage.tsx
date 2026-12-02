import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Box, Pause, Play, RotateCcw, RotateCw, Workflow, ZoomIn, ZoomOut } from 'lucide-react'
import { complement } from '../lib/bio'
import { fmt } from '../lib/format'
import Helix3D, { type HelixHandle } from '../components/Helix3D'
import { ButtonLink, Card, CardTitle, PageHeader, SeqLetters, cx } from '../components/ui'
import { useAppState } from '../state/AppState'

const WINDOW = 100 // max pairs drawn at once (free plan limit, and keeps the scene light)

function IconButton({ label, onClick, children, pressed }: { label: string; onClick: () => void; children: ReactNode; pressed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className="grid size-11 place-items-center rounded-lg border border-gray-200 bg-white/90 text-gray-700 shadow-sm transition-colors hover:border-brand-600 hover:text-brand-800"
    >
      {children}
    </button>
  )
}

export default function ModelPage() {
  const { active, plan } = useAppState()
  const id = useId()
  const helix = useRef<HelixHandle>(null)
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([])
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const [autoRotate, setAutoRotate] = useState(!reducedMotion)
  const [start, setStart] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)

  const full = active.sequence
  const maxWindow = plan === 'pro' ? Math.min(full.length, 300) : WINDOW
  const seq = full.slice(start, start + maxWindow)
  const comp = useMemo(() => complement(seq), [seq])

  useEffect(() => {
    setStart(0)
    setSelected(null)
  }, [full])

  // Selecting in 3D scrolls the table row into view.
  useEffect(() => {
    if (selected !== null) rowRefs.current[selected]?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  const windows = Math.ceil(full.length / maxWindow)
  const sel = selected !== null ? selected + start + 1 : null

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        icon={<Box aria-hidden className="size-5" />}
        title="Modèle 3D de la double hélice"
        actions={
          <ButtonLink to="/transcription" variant="secondary">
            <Workflow aria-hidden className="size-4" />
            Passer à la transcription
          </ButtonLink>
        }
      >
        <strong className="text-gray-900">{active.name}</strong> · {fmt(full.length)} pb. Cliquez une paire de bases dans la vue 3D ou dans le tableau : la sélection est synchronisée.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="h-72 bg-gradient-to-b from-brand-50 to-white sm:h-80 lg:h-[26rem]">
            <Helix3D
              ref={helix}
              sequence={seq}
              complementSeq={comp}
              selected={selected}
              onSelect={setSelected}
              autoRotate={autoRotate}
              label={`Double hélice d’ADN, paires ${start + 1} à ${start + seq.length}${sel ? `, paire ${sel} sélectionnée` : ''}`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 px-4 py-3" role="toolbar" aria-label="Contrôles de la vue 3D">
            <IconButton label={autoRotate ? 'Arrêter la rotation automatique' : 'Lancer la rotation automatique'} pressed={autoRotate} onClick={() => setAutoRotate((v) => !v)}>
              {autoRotate ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
            </IconButton>
            <IconButton label="Tourner à gauche" onClick={() => helix.current?.rotate(-Math.PI / 8)}>
              <RotateCcw aria-hidden className="size-4" />
            </IconButton>
            <IconButton label="Tourner à droite" onClick={() => helix.current?.rotate(Math.PI / 8)}>
              <RotateCw aria-hidden className="size-4" />
            </IconButton>
            <IconButton label="Zoom avant" onClick={() => helix.current?.zoom(0.8)}>
              <ZoomIn aria-hidden className="size-4" />
            </IconButton>
            <IconButton label="Zoom arrière" onClick={() => helix.current?.zoom(1.25)}>
              <ZoomOut aria-hidden className="size-4" />
            </IconButton>
            <button type="button" onClick={() => helix.current?.reset()} className="ml-auto min-h-11 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 shadow-sm hover:border-brand-600">
              Recentrer
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-4 py-2.5 text-xs text-gray-600">
            <span>Glisser pour tourner · molette ou pincement pour zoomer</span>
            <span className="font-semibold text-gray-900" aria-live="polite">
              {sel !== null ? (
                <>
                  Paire n°&nbsp;{sel} : <SeqLetters seq={seq[selected!]} /> – <SeqLetters seq={comp[selected!]} />
                </>
              ) : (
                'Aucune paire sélectionnée'
              )}
            </span>
          </div>
        </section>

        <Card className="flex min-w-0 flex-col">
          <CardTitle
            aside={
              selected !== null && (
                <button type="button" onClick={() => setSelected(null)} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-brand-800 hover:bg-brand-50">
                  Désélectionner
                </button>
              )
            }
          >
            Paires de bases
          </CardTitle>
          {windows > 1 && (
            <div className="mb-3">
              <label htmlFor={`${id}-win`} className="text-xs font-semibold text-gray-700">
                Segment affiché
              </label>
              <select
                id={`${id}-win`}
                value={start}
                onChange={(e) => {
                  setStart(Number(e.target.value))
                  setSelected(null)
                }}
                className="mt-1 block min-h-10 w-full rounded-lg border border-gray-300 px-2 text-sm tabular-nums"
              >
                {Array.from({ length: windows }, (_, w) => w * maxWindow).map((s) => (
                  <option key={s} value={s}>
                    Paires {fmt(s + 1)} à {fmt(Math.min(s + maxWindow, full.length))}
                  </option>
                ))}
              </select>
              {plan === 'free' && <p className="mt-1 text-xs text-gray-500">Plan Découverte : 100 paires affichées à la fois.</p>}
            </div>
          )}
          <div className="max-h-[30rem] flex-1 overflow-auto overscroll-contain rounded-lg border border-gray-100">
            <table className="w-full text-center text-sm">
              <thead className="sticky top-0 bg-gray-50 text-xs text-gray-600">
                <tr>
                  <th scope="col" className="py-2 font-semibold">N°</th>
                  <th scope="col" className="py-2 font-semibold">Brin sens 5′→3′</th>
                  <th scope="col" className="py-2 font-semibold">Liaisons H</th>
                  <th scope="col" className="py-2 font-semibold">Matrice 3′→5′</th>
                  <th scope="col" className="py-2 font-semibold">Codon</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {seq.split('').map((b, i) => {
                  const gc = b === 'G' || b === 'C'
                  const isSel = selected === i
                  return (
                    <tr key={i} ref={(el) => void (rowRefs.current[i] = el)} className={cx('border-t border-gray-100', isSel && 'bg-yellow-50')}>
                      <td className="p-0">
                        <button
                          type="button"
                          onClick={() => setSelected(isSel ? null : i)}
                          aria-pressed={isSel}
                          aria-label={`Sélectionner la paire ${start + i + 1}`}
                          className="min-h-9 w-full font-semibold text-gray-700 hover:bg-brand-50"
                        >
                          {start + i + 1}
                        </button>
                      </td>
                      <td className="font-mono text-base">
                        <SeqLetters seq={b} />
                      </td>
                      <td className="text-xs text-gray-600">{gc ? '3 (G≡C)' : '2 (A=T)'}</td>
                      <td className="font-mono text-base">
                        <SeqLetters seq={comp[i]} />
                      </td>
                      <td className="text-xs text-gray-500">#{Math.floor((start + i) / 3) + 1}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
