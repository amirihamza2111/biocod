// Number formatting goes through Intl so separators follow French conventions.
const cache = new Map<string, Intl.NumberFormat>()

export function fmt(n: number, digits = 0) {
  const key = String(digits)
  let f = cache.get(key)
  if (!f) {
    f = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    cache.set(key, f)
  }
  return f.format(n)
}

export const fmtBig = (n: bigint) => new Intl.NumberFormat('fr-FR').format(n)

export const fmtEuro = (n: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n)

export const fmtDate = (d: Date) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(d)

export function downloadText(filename: string, text: string, mime = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** Wrap a sequence at 60 characters per line, the usual FASTA width. */
export const wrap60 = (s: string) => s.match(/.{1,60}/g)?.join('\n') ?? ''
