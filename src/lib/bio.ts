// Pure biology helpers. Everything runs locally in the browser.

export type Base = 'A' | 'T' | 'G' | 'C'

export const BASE_COLORS: Record<string, string> = {
  A: '#E5484D',
  T: '#3B82F6',
  U: '#8B5CF6',
  G: '#22A06B',
  C: '#F5B301',
}

const DNA_COMPLEMENT: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }

export const complement = (dna: string) =>
  dna.split('').map((b) => DNA_COMPLEMENT[b] ?? 'N').join('')

export const reverseComplement = (dna: string) => complement(dna).split('').reverse().join('')

export const transcribe = (codingDna: string) => codingDna.replace(/T/g, 'U')

// NCBI Translation Table 1, bases ordered U C A G.
const RNA_BASES = ['U', 'C', 'A', 'G']
const TABLE1 = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'

export const CODON_TABLE: Record<string, string> = {}
RNA_BASES.forEach((b1, i) =>
  RNA_BASES.forEach((b2, j) =>
    RNA_BASES.forEach((b3, k) => {
      CODON_TABLE[b1 + b2 + b3] = TABLE1[i * 16 + j * 4 + k]
    }),
  ),
)

export const RNA_ORDER = RNA_BASES
export const STOP_CODONS = ['UAA', 'UAG', 'UGA']

export const codonsOf = (seq: string) => {
  const out: string[] = []
  for (let i = 0; i + 3 <= seq.length; i += 3) out.push(seq.slice(i, i + 3))
  return out
}

export interface Translation {
  /** One-letter amino acids, stop not included. */
  protein: string
  /** Codons that were read, including the stop codon if one was hit. */
  codons: string[]
  stoppedAt: number | null
}

/** Translate an mRNA from its first base up to (and including) the first stop codon. */
export function translate(mrna: string): Translation {
  const codons: string[] = []
  let protein = ''
  for (const codon of codonsOf(mrna)) {
    codons.push(codon)
    const aa = CODON_TABLE[codon] ?? 'X'
    if (aa === '*') return { protein, codons, stoppedAt: codons.length }
    protein += aa
  }
  return { protein, codons, stoppedAt: null }
}

export interface DnaStats {
  length: number
  counts: Record<Base, number>
  gcPercent: number
  /** Wallace rule below 14 nt, basic GC formula above. */
  tm: number
  hBonds: number
  /** Average mass of a base pair: 650 Da. */
  massKDa: number
}

export function dnaStats(seq: string): DnaStats {
  const counts: Record<Base, number> = { A: 0, T: 0, G: 0, C: 0 }
  for (const b of seq) if (b in counts) counts[b as Base]++
  const n = seq.length
  const gc = counts.G + counts.C
  const at = counts.A + counts.T
  const tm = n === 0 ? 0 : n < 14 ? 2 * at + 4 * gc : 64.9 + (41 * (gc - 16.4)) / n
  return {
    length: n,
    counts,
    gcPercent: n === 0 ? 0 : (100 * gc) / n,
    tm,
    hBonds: 2 * at + 3 * gc,
    massKDa: (n * 650) / 1000,
  }
}

export const gcPercent = (seq: string) => {
  if (!seq.length) return 0
  let gc = 0
  for (const b of seq) if (b === 'G' || b === 'C') gc++
  return (100 * gc) / seq.length
}

export interface FastaResult {
  header: string
  sequence: string
  errors: { message: string; position?: number }[]
}

/** Parse FASTA or raw text. Whitespace and digits are ignored; anything else not A/T/G/C is an error. */
export function parseFasta(text: string): FastaResult {
  const lines = text.split(/\r?\n/)
  let header = ''
  let raw = ''
  for (const line of lines) {
    if (line.startsWith('>')) {
      if (!header) header = line.slice(1).trim()
      continue
    }
    raw += line.replace(/[\s\d]/g, '')
  }
  const sequence = raw.toUpperCase()
  const errors: FastaResult['errors'] = []
  const bad = sequence.search(/[^ATGC]/)
  if (bad >= 0) {
    const ch = sequence[bad]
    const hint = ch === 'U' ? ' Remplacez U par T : la séquence attendue est de l’ADN.' : ' Seules les bases A, T, G et C sont acceptées.'
    errors.push({ message: `Caractère « ${ch} » invalide en position ${bad + 1}.${hint}`, position: bad + 1 })
  }
  if (!sequence.length) errors.push({ message: 'Aucune séquence détectée. Collez une séquence ADN ou un fichier FASTA commençant par « > ».' })
  return { header, sequence, errors }
}

export interface Orf {
  id: string
  frame: string
  /** 1-based positions on the forward strand, start <= end. */
  start: number
  end: number
  protein: string
}

/** Find ATG…stop ORFs in the six reading frames. */
export function findOrfs(dna: string, minAa: number): Orf[] {
  const orfs: Orf[] = []
  const n = dna.length
  const strands: { seq: string; sign: '+' | '-' }[] = [
    { seq: dna, sign: '+' },
    { seq: reverseComplement(dna), sign: '-' },
  ]
  for (const { seq, sign } of strands) {
    const mrna = transcribe(seq)
    for (let offset = 0; offset < 3; offset++) {
      let i = offset
      while (i + 3 <= mrna.length) {
        if (mrna.slice(i, i + 3) === 'AUG') {
          const t = translate(mrna.slice(i))
          if (t.stoppedAt !== null && t.protein.length >= minAa) {
            const ntLen = t.stoppedAt * 3
            const s = i + 1
            const e = i + ntLen
            const [start, end] = sign === '+' ? [s, e] : [n - e + 1, n - s + 1]
            orfs.push({ id: '', frame: `${sign}${offset + 1}`, start, end, protein: t.protein })
            i += ntLen // continue after this ORF's stop codon
            continue
          }
        }
        i += 3
      }
    }
  }
  orfs.sort((a, b) => b.protein.length - a.protein.length)
  orfs.forEach((o, k) => (o.id = `ORF${k + 1}`))
  return orfs
}

export type MutationType = 'substitution' | 'insertion' | 'deletion'

export interface MutationResult {
  mutated: string
  consequence: 'Silencieuse' | 'Faux-sens' | 'Non-sens' | 'Décalage du cadre' | 'Indel en phase' | 'Aucune'
  codonIndex: number
  explanation: string
}

export function applyMutation(dna: string, type: MutationType, position: number, base: string): MutationResult {
  const p = position - 1
  const mutated =
    type === 'substitution'
      ? dna.slice(0, p) + base + dna.slice(p + 1)
      : type === 'insertion'
        ? dna.slice(0, p) + base + dna.slice(p)
        : dna.slice(0, p) + dna.slice(p + 1)
  const codonIndex = Math.floor(p / 3) + 1

  if (type !== 'substitution') {
    return {
      mutated,
      consequence: 'Décalage du cadre',
      codonIndex,
      explanation: `${type === 'insertion' ? 'L’insertion' : 'La délétion'} d’une base au codon #${codonIndex} décale le cadre de lecture : tous les codons suivants sont modifiés.`,
    }
  }
  const wt = transcribe(dna.slice((codonIndex - 1) * 3, codonIndex * 3))
  const mt = transcribe(mutated.slice((codonIndex - 1) * 3, codonIndex * 3))
  if (wt === mt) return { mutated, consequence: 'Aucune', codonIndex, explanation: 'La base choisie est identique à la base actuelle.' }
  const a = CODON_TABLE[wt]
  const b = CODON_TABLE[mt]
  const name = (x: string) => (x === '*' ? 'Stop' : AA_INFO[x]?.three ?? x)
  if (a === b)
    return { mutated, consequence: 'Silencieuse', codonIndex, explanation: `${wt} → ${mt} code toujours ${name(a)} : la protéine ne change pas.` }
  if (b === '*')
    return { mutated, consequence: 'Non-sens', codonIndex, explanation: `${wt} (${name(a)}) devient le codon stop ${mt} : la protéine est tronquée au codon #${codonIndex}.` }
  return { mutated, consequence: 'Faux-sens', codonIndex, explanation: `Au codon #${codonIndex}, ${name(a)} (${wt}) est remplacé par ${name(b)} (${mt}).` }
}

export type AaClass = 'hydrophobe' | 'polaire' | 'basique' | 'acide'

export interface AaInfo {
  one: string
  three: string
  name: string
  mass: number
  pI: number
  formula: string
  hydropathy: number
  cls: AaClass
}

const AA_ROWS: [string, string, string, number, number, string, number, AaClass][] = [
  ['A', 'Ala', 'Alanine', 89.09, 6.0, 'C3H7NO2', 1.8, 'hydrophobe'],
  ['R', 'Arg', 'Arginine', 174.2, 10.76, 'C6H14N4O2', -4.5, 'basique'],
  ['N', 'Asn', 'Asparagine', 132.12, 5.41, 'C4H8N2O3', -3.5, 'polaire'],
  ['D', 'Asp', 'Acide aspartique', 133.1, 2.77, 'C4H7NO4', -3.5, 'acide'],
  ['C', 'Cys', 'Cystéine', 121.16, 5.07, 'C3H7NO2S', 2.5, 'polaire'],
  ['E', 'Glu', 'Acide glutamique', 147.13, 3.22, 'C5H9NO4', -3.5, 'acide'],
  ['Q', 'Gln', 'Glutamine', 146.15, 5.65, 'C5H10N2O3', -3.5, 'polaire'],
  ['G', 'Gly', 'Glycine', 75.07, 5.97, 'C2H5NO2', -0.4, 'hydrophobe'],
  ['H', 'His', 'Histidine', 155.16, 7.59, 'C6H9N3O2', -3.2, 'basique'],
  ['I', 'Ile', 'Isoleucine', 131.17, 6.02, 'C6H13NO2', 4.5, 'hydrophobe'],
  ['L', 'Leu', 'Leucine', 131.17, 5.98, 'C6H13NO2', 3.8, 'hydrophobe'],
  ['K', 'Lys', 'Lysine', 146.19, 9.74, 'C6H14N2O2', -3.9, 'basique'],
  ['M', 'Met', 'Méthionine', 149.21, 5.74, 'C5H11NO2S', 1.9, 'hydrophobe'],
  ['F', 'Phe', 'Phénylalanine', 165.19, 5.48, 'C9H11NO2', 2.8, 'hydrophobe'],
  ['P', 'Pro', 'Proline', 115.13, 6.3, 'C5H9NO2', -1.6, 'hydrophobe'],
  ['S', 'Ser', 'Sérine', 105.09, 5.68, 'C3H7NO3', -0.8, 'polaire'],
  ['T', 'Thr', 'Thréonine', 119.12, 5.6, 'C4H9NO3', -0.7, 'polaire'],
  ['W', 'Trp', 'Tryptophane', 204.23, 5.89, 'C11H12N2O2', -0.9, 'hydrophobe'],
  ['Y', 'Tyr', 'Tyrosine', 181.19, 5.66, 'C9H11NO3', -1.3, 'polaire'],
  ['V', 'Val', 'Valine', 117.15, 5.96, 'C5H11NO2', 4.2, 'hydrophobe'],
]

export const AA_INFO: Record<string, AaInfo> = Object.fromEntries(
  AA_ROWS.map(([one, three, name, mass, pI, formula, hydropathy, cls]) => [
    one,
    { one, three, name, mass, pI, formula, hydropathy, cls },
  ]),
)

export const aaThree = (one: string) => (one === '*' ? 'Stop' : AA_INFO[one]?.three ?? '???')

export const CLASS_LABELS: Record<AaClass, string> = {
  hydrophobe: 'Hydrophobes',
  polaire: 'Polaires',
  basique: 'Basiques',
  acide: 'Acides',
}

export const CLASS_STYLES: Record<AaClass | 'stop', string> = {
  hydrophobe: 'bg-amber-50 text-amber-900 border-amber-200',
  polaire: 'bg-sky-50 text-sky-900 border-sky-200',
  basique: 'bg-violet-50 text-violet-900 border-violet-200',
  acide: 'bg-rose-50 text-rose-900 border-rose-200',
  stop: 'bg-gray-900 text-white border-gray-900',
}

/** All codons (RNA) that code for a one-letter amino acid ('*' for stop). */
export const synonymsOf = (aa: string) => Object.keys(CODON_TABLE).filter((c) => CODON_TABLE[c] === aa)

/** Most frequent human codon per amino acid (Kazusa codon usage, Homo sapiens). */
export const HUMAN_PREFERRED: Record<string, string> = {
  A: 'GCC', R: 'AGA', N: 'AAC', D: 'GAC', C: 'UGC', E: 'GAG', Q: 'CAG', G: 'GGC', H: 'CAC', I: 'AUC',
  L: 'CUG', K: 'AAG', M: 'AUG', F: 'UUC', P: 'CCC', S: 'AGC', T: 'ACC', W: 'UGG', Y: 'UAC', V: 'GUG', '*': 'UGA',
}

/** Accepts 3-letter codes separated by spaces/dashes/commas, or a 1-letter string. */
export function parseProtein(input: string): { aas: string[]; error: string | null } {
  const text = input.trim()
  if (!text) return { aas: [], error: 'Saisissez au moins un acide aminé, par exemple « Met-Val-His » ou « MVH ».' }
  const tokens = text.split(/[\s,\-–]+/).filter(Boolean)
  const byThree = Object.fromEntries(Object.values(AA_INFO).map((a) => [a.three.toUpperCase(), a.one]))
  const looksThree = tokens.every((t) => t.length === 3)
  const aas: string[] = []
  if (looksThree && tokens.some((t) => byThree[t.toUpperCase()])) {
    for (const t of tokens) {
      if (t.toUpperCase() === 'STP' || t.toUpperCase() === 'STOP') continue
      const one = byThree[t.toUpperCase()]
      if (!one) return { aas: [], error: `« ${t} » n’est pas un code à 3 lettres reconnu (exemples : Met, Ala, Cys).` }
      aas.push(one)
    }
  } else {
    for (const ch of tokens.join('').toUpperCase()) {
      if (ch === '*') continue
      if (!AA_INFO[ch]) return { aas: [], error: `« ${ch} » n’est pas un code à 1 lettre valide. Lettres acceptées : ACDEFGHIKLMNPQRSTVWY.` }
      aas.push(ch)
    }
  }
  return { aas, error: null }
}
