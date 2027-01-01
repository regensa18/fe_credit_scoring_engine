const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export const formatIDR = (n: number) => idr.format(n)

export const formatDate = (iso: string, locale: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

export const formatDateTime = (d: Date, locale: string) =>
  d.toLocaleString(locale === 'en' ? 'en-GB' : 'id-ID', { dateStyle: 'long', timeStyle: 'short' })

/** "11 Oktober": the year is added only when it differs from the reference date's year. */
export const formatDayMonth = (iso: string, reference: string, locale: string) =>
  iso.slice(0, 4) === reference.slice(0, 4)
    ? new Date(`${iso}T00:00:00`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long' })
    : formatDate(iso, locale)

const localeOf = (locale: string) => (locale === 'en' ? 'en-GB' : 'id-ID')

/** "2025-10" -> "Okt" (short) or "Oktober 2025" (long). */
export const formatMonth = (month: string, locale: string, style: 'short' | 'long') =>
  new Date(`${month}-01T00:00:00`)
    .toLocaleDateString(localeOf(locale), style === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' })
    .slice(0, style === 'short' ? 3 : undefined) // British English has "Sept"

/** Rupiah in millions without a unit, for chart labels: 7_123_000 -> "7,1". */
export const formatMillions = (n: number, locale: string) => {
  const m = n / 1_000_000
  const digits = m === 0 || m >= 100 ? 0 : 1
  return m.toLocaleString(localeOf(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export const formatNumber = (n: number, locale: string) =>
  n.toLocaleString(locale === 'en' ? 'en-GB' : 'id-ID')
