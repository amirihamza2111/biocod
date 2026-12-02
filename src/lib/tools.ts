import {
  Download,
  FileUp,
  Grid3x3,
  Repeat2,
  ScanSearch,
  Shuffle,
  Box,
  Workflow,
  type LucideIcon,
} from 'lucide-react'

export type ToolGroup = 'sequence' | 'visualiser' | 'analyser' | 'reference'

export interface Tool {
  path: string
  group: ToolGroup
  /** One line shown under the label in the navigation menus. */
  short: string
  label: string
  title: string
  description: string
  cta: string
  icon: LucideIcon
  pro: boolean
}

// Single source of truth for navigation, the home feature grid and the footer.
export const TOOLS: Tool[] = [
  {
    path: '/sequence',
    group: 'sequence',
    short: 'Coller ou importer un fichier FASTA',
    label: 'Séquence',
    title: 'Import FASTA & vérification',
    description: 'Collez ou importez une séquence. Vérification A/T/G/C, %GC, Tm, masse et duplex Watson-Crick.',
    cta: 'Importer une séquence',
    icon: FileUp,
    pro: false,
  },
  {
    path: '/modele-3d',
    group: 'visualiser',
    short: 'Double hélice interactive',
    label: 'Modèle 3D',
    title: 'Modèle 3D de la double hélice',
    description: 'Double hélice en 3D synchronisée avec la table des paires de bases : sélectionnez une paire d’un côté, elle s’allume de l’autre.',
    cta: 'Ouvrir la vue 3D',
    icon: Box,
    pro: false,
  },
  {
    path: '/transcription',
    group: 'visualiser',
    short: 'De l’ADN à la protéine, codon par codon',
    label: 'Transcription',
    title: 'Transcription & traduction',
    description: 'Du brin matrice à l’ARNm puis à la chaîne polypeptidique, codon par codon.',
    cta: 'Lancer la transcription',
    icon: Workflow,
    pro: false,
  },
  {
    path: '/code-genetique',
    group: 'reference',
    short: 'Table des 64 codons',
    label: 'Code génétique',
    title: 'Code génétique (64 codons)',
    description: 'Table NCBI interactive : synonymes, masse, pI, hydropathie et classe chimique des 20 acides aminés.',
    cta: 'Consulter la table',
    icon: Grid3x3,
    pro: false,
  },
  {
    path: '/retro-traduction',
    group: 'analyser',
    short: 'Protéine → ARNm possibles',
    label: 'Rétro-traduction',
    title: 'Rétro-traduction dégénérée',
    description: 'Comptez les ARNm possibles pour une protéine donnée et générez des séquences candidates.',
    cta: 'Générer des ARNm',
    icon: Repeat2,
    pro: false,
  },
  {
    path: '/mutations',
    group: 'analyser',
    short: 'Substitutions, insertions, délétions',
    label: 'Mutations',
    title: 'Analyse des mutations',
    description: 'Substitutions, insertions et délétions : mutations silencieuses, faux-sens, non-sens et décalages de cadre.',
    cta: 'Tester une mutation',
    icon: Shuffle,
    pro: true,
  },
  {
    path: '/orf',
    group: 'analyser',
    short: 'Cadres de lecture sur les 6 phases',
    label: 'ORF',
    title: 'Cadres ouverts de lecture (ORF)',
    description: 'Recherche des ORF sur les 6 cadres de lecture (+1, +2, +3, −1, −2, −3).',
    cta: 'Analyser les 6 cadres',
    icon: ScanSearch,
    pro: true,
  },
  {
    path: '/export',
    group: 'sequence',
    short: 'FASTA, CSV ou rapport PDF',
    label: 'Export',
    title: 'Export & rapport de laboratoire',
    description: 'Exportez vos séquences en FASTA ou CSV, ou imprimez un rapport PDF.',
    cta: 'Exporter',
    icon: Download,
    pro: false,
  },
]

export const NAV_GROUPS: { id: ToolGroup; label: string }[] = [
  { id: 'sequence', label: 'Séquence' },
  { id: 'visualiser', label: 'Visualiser' },
  { id: 'analyser', label: 'Analyser' },
  { id: 'reference', label: 'Référence' },
]

export const toolsIn = (g: ToolGroup) => TOOLS.filter((t) => t.group === g)
