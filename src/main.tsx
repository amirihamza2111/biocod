import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import { AppStateProvider } from './state/AppState'
import Layout from './components/Layout'
import Home from './pages/Home'
import SequencePage from './pages/SequencePage'
import TranscriptionPage from './pages/TranscriptionPage'
import CodePage from './pages/CodePage'
import RetroPage from './pages/RetroPage'
import MutationsPage from './pages/MutationsPage'
import OrfPage from './pages/OrfPage'
import ExportPage from './pages/ExportPage'
import PricingPage from './pages/PricingPage'
import NotFound from './pages/NotFound'

// three.js is ~600 KB: load the 3D page only when someone opens it.
const ModelPage = lazy(() => import('./pages/ModelPage'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="sequence" element={<SequencePage />} />
            <Route
              path="modele-3d"
              element={
                <Suspense fallback={<p className="p-10 text-center text-gray-600" role="status">Chargement du modèle 3D…</p>}>
                  <ModelPage />
                </Suspense>
              }
            />
            <Route path="transcription" element={<TranscriptionPage />} />
            <Route path="code-genetique" element={<CodePage />} />
            <Route path="retro-traduction" element={<RetroPage />} />
            <Route path="mutations" element={<MutationsPage />} />
            <Route path="orf" element={<OrfPage />} />
            <Route path="export" element={<ExportPage />} />
            <Route path="tarifs" element={<PricingPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  </StrictMode>,
)
