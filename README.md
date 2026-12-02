# Biocodon frontend (rebuild)

New frontend for https://biocodon.ai.studio/, rebuilt from the live site's content and the UI audit in `../UI_AUDIT.md`.
Frontend only: all calculations run in the browser, no backend.

## Run

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

Stack: Vite 6, React 19, TypeScript, React Router 7, Tailwind CSS 4, three.js (loaded only on the 3D page), lucide-react icons.

Deploying: the host must serve `index.html` for every path (SPA fallback), otherwise opening `/mutations` directly returns a 404.

## Pages (each has its own URL)

| URL | Page |
|---|---|
| `/` | Home: live DNA → mRNA → protein sandbox, reference genes, tools |
| `/sequence` | FASTA import, validation with inline errors, stats, duplex |
| `/modele-3d` | 3D double helix synced with the base-pair table, with buttons for rotation and zoom |
| `/transcription` | DNA duplex → mRNA codons → protein |
| `/code-genetique?codon=CUG&classe=hydrophobe` | 64-codon table, amino-acid sheet |
| `/retro-traduction` | Count of possible mRNAs and 5 candidates |
| `/mutations` (Pro) | Substitution / insertion / deletion, clinical presets |
| `/orf?min=10&orf=ORF1` (Pro) | 6-frame ORF finder |
| `/export` | FASTA (Pro), CSV, print/PDF report |
| `/tarifs?facturation=annuel` | Pricing |

Add `?gene=hbb|ins|gfp|tp53` to any tool URL to load a reference gene.

## What changed vs. the original UI

- Real routes and `<a>` links: back button, bookmarks, sharing, open in new tab all work. Filters and selections that matter are in the URL.
- One navigation (desktop bar, mobile drawer) instead of two; Pro tools marked with a lock everywhere.
- Removed the demo role switcher and fake user from the header. The Pro demo is turned on from the Pro gate or the pricing page.
- The Pro gate is a clear page with two actions, not a blurred page behind a modal.
- Accessibility: skip link, visible focus ring, labeled fields, inline errors that point to the fix, live regions, icons hidden from screen readers, 44 px touch targets, keyboard controls for the 3D view.
- `prefers-reduced-motion` respected (3D auto-rotation off, animations off).
- Performance: three.js split into its own chunk, loaded only on `/modele-3d`; logo shrunk from 2560 px to 128 px; one font request instead of two (no icon font).
- Fixed data inconsistencies: gene lengths are computed from the sequences (HBB is 144 bp, not 142/147; TP53 is 276, not 270).

## To check before going live

- Prices: the original showed 19 €/month on the lock screen and 24 €/month on the pricing page. This build uses 24 € monthly and −20 % yearly (`src/pages/PricingPage.tsx`).
- "Demander un devis" uses a placeholder address `contact@biocodon.example`.
- Legal pages (CGU, confidentialité, mentions légales) and the PDF guide/API docs were not on the original site as real pages, so they are not linked. Add them when they exist.
- Payment and accounts are not implemented: "Pro" is a local demo flag in `localStorage`.
- Retro-translation shows only GC %. The original showed CAI and ΔG values that were not computed; they were removed rather than faked.
