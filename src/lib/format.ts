const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export const formatIDR = (n: number) => idr.format(n)

export const formatDate = (iso: string, locale: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

export const formatNumber = (n: number, locale: string) =>
  n.toLocaleString(locale === 'en' ? 'en-GB' : 'id-ID')
