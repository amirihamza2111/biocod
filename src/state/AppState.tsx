import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { SAMPLES, type Sample } from '../lib/samples'

export interface ActiveSequence {
  name: string
  header: string
  organism: string
  sequence: string
  sampleId: string | null
}

export type Plan = 'free' | 'pro'

interface AppState {
  active: ActiveSequence
  setActive: (s: ActiveSequence) => void
  loadSample: (s: Sample) => void
  plan: Plan
  setPlan: (p: Plan) => void
}

const Ctx = createContext<AppState | null>(null)

const fromSample = (s: Sample): ActiveSequence => ({
  name: s.name,
  header: s.header,
  organism: s.organism,
  sequence: s.sequence,
  sampleId: s.id,
})

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [active, setActiveState] = useState<ActiveSequence>(() => readStored('biocodon.active', fromSample(SAMPLES[0])))
  const [plan, setPlanState] = useState<Plan>(() => readStored<Plan>('biocodon.plan', 'free'))

  useEffect(() => localStorage.setItem('biocodon.active', JSON.stringify(active)), [active])
  useEffect(() => localStorage.setItem('biocodon.plan', JSON.stringify(plan)), [plan])

  const setActive = useCallback((s: ActiveSequence) => setActiveState(s), [])
  const loadSample = useCallback((s: Sample) => setActiveState(fromSample(s)), [])
  const setPlan = useCallback((p: Plan) => setPlanState(p), [])

  const value = useMemo(() => ({ active, setActive, loadSample, plan, setPlan }), [active, setActive, loadSample, plan, setPlan])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppState() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAppState must be used inside AppStateProvider')
  return v
}
