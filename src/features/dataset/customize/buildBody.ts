import type { CustomDatasetBody } from '@/lib/api/types'

/**
 * What the "Atur sendiri" form holds. Inputs give strings; an empty string means "use the
 * default" and is left out of the request, so the generator picks the archetype/scale value.
 */
export interface CustomForm {
  archetype: string
  business_type: string
  scale: string
  location_type: string
  days: string
  start_date: string
  hasShock: boolean
  shock_date: string
  shock_duration_days: string
  shock_recovery: 'full' | 'partial' | 'none'
  // --- Opsi lanjutan ---
  seed: string
  business_name: string
  merchant_id: string
  base_daily_revenue: string
  mean_tx_per_day: string
  amount_spread_sigma: string
  trend_slope: string
  noise_sigma: string
  hasSeasonal: boolean
  peak_date: string
  amplitude: string
  width_days: string
  holidays: string
  n_events: string
  event_revenue: string
  duration_min: string
  duration_max: string
  event_noise_sigma: string
}

/** The fields under "Opsi lanjutan". */
export const ADVANCED_FIELDS: (keyof CustomForm)[] = [
  'seed',
  'business_name',
  'merchant_id',
  'base_daily_revenue',
  'mean_tx_per_day',
  'amount_spread_sigma',
  'trend_slope',
  'noise_sigma',
  'hasSeasonal',
  'peak_date',
  'amplitude',
  'width_days',
  'holidays',
  'n_events',
  'event_revenue',
  'duration_min',
  'duration_max',
  'event_noise_sigma',
]

export const DEFAULT_FORM: CustomForm = {
  archetype: 'steady',
  business_type: 'warung_sembako',
  scale: 'UMI',
  location_type: 'residential',
  days: '365',
  start_date: '2025-01-01',
  hasShock: false,
  shock_date: '2025-06-01',
  shock_duration_days: '7',
  shock_recovery: 'full',
  seed: '',
  business_name: '',
  merchant_id: '',
  base_daily_revenue: '',
  mean_tx_per_day: '',
  amount_spread_sigma: '',
  trend_slope: '',
  noise_sigma: '',
  hasSeasonal: false,
  peak_date: '2025-03-31',
  amplitude: '0.5',
  width_days: '10',
  holidays: '',
  n_events: '',
  event_revenue: '',
  duration_min: '',
  duration_max: '',
  event_noise_sigma: '',
}

/**
 * Numbers as people type them. A comma is always a decimal mark ("0,5"). For rupiah amounts a dot
 * is a thousands separator ("1.200.000"); everywhere else it is a decimal point ("0.001").
 */
export function parseNumber(value: string, kind: 'rupiah' | 'decimal' = 'decimal'): number | undefined {
  let v = value.trim().replace(/\s/g, '')
  if (!v) return undefined
  if (kind === 'rupiah') v = v.replace(/^Rp/i, '').replace(/\./g, '')
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}

/** Holiday list: dates separated by commas, spaces or new lines. */
export function parseDates(value: string): string[] {
  return value
    .split(/[\s,;]+/)
    .map((d) => d.trim())
    .filter(Boolean)
}

export const isIsoDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))

/** Drop undefined fields, and the whole object when nothing is left. */
function compact<T extends object>(obj: T): T | undefined {
  const entries = Object.entries(obj).filter(([, v]) => v !== undefined && v !== '')
  return entries.length ? (Object.fromEntries(entries) as T) : undefined
}

export function buildBody(f: CustomForm): CustomDatasetBody {
  const isEvent = f.archetype === 'event_based'
  const num = parseNumber

  const general: CustomDatasetBody['general'] = {
    archetype: f.archetype,
    business_type: f.business_type,
    scale: f.scale,
    location_type: f.location_type,
    days: num(f.days) ?? 365,
    start_date: f.start_date,
    // The generator does not allow a closure on event-based merchants.
    shock:
      f.hasShock && !isEvent
        ? { date: f.shock_date, duration_days: num(f.shock_duration_days) ?? 7, recovery: f.shock_recovery }
        : null,
  }

  const seasonal =
    f.hasSeasonal && !isEvent
      ? { peak_date: f.peak_date, amplitude: num(f.amplitude) ?? 0.5, width_days: num(f.width_days) }
      : undefined
  const holidays = isEvent ? [] : parseDates(f.holidays)

  const advanced = compact({
    seed: num(f.seed),
    merchant: compact({ merchant_id: f.merchant_id.trim(), business_name: f.business_name.trim() }),
    volume: compact({
      base_daily_revenue: num(f.base_daily_revenue, 'rupiah'),
      mean_tx_per_day: num(f.mean_tx_per_day),
      amount_spread_sigma: num(f.amount_spread_sigma),
    }),
    // Only the fields that fit the chosen pattern are sent; the API rejects the rest.
    pattern: isEvent
      ? undefined
      : compact({ trend_slope: num(f.trend_slope), noise_sigma: num(f.noise_sigma), seasonal }),
    holidays: holidays.length ? holidays : undefined,
    event: isEvent
      ? compact({
          n_events: num(f.n_events),
          event_revenue: num(f.event_revenue, 'rupiah'),
          duration_min: num(f.duration_min),
          duration_max: num(f.duration_max),
          noise_sigma: num(f.event_noise_sigma),
        })
      : undefined,
  })

  return advanced ? { general, advanced } : { general }
}
