import { describe, expect, it } from 'vitest'
import { buildBody, DEFAULT_FORM, parseDates, parseNumber, type CustomForm } from './buildBody'

const form = (over: Partial<CustomForm> = {}): CustomForm => ({ ...DEFAULT_FORM, ...over })

describe('parseNumber', () => {
  it('reads Indonesian rupiah amounts', () => {
    expect(parseNumber('1.200.000', 'rupiah')).toBe(1_200_000)
    expect(parseNumber('Rp 350.000', 'rupiah')).toBe(350_000)
  })
  it('reads decimals with a dot or a comma', () => {
    expect(parseNumber('0.001')).toBe(0.001)
    expect(parseNumber('0,5')).toBe(0.5)
    expect(parseNumber('-0.002')).toBe(-0.002)
  })
  it('treats empty as "use the default" and rejects text', () => {
    expect(parseNumber('  ')).toBeUndefined()
    expect(parseNumber('abc')).toBeUndefined()
  })
})

describe('buildBody', () => {
  it('sends only general settings when nothing advanced is filled in', () => {
    expect(buildBody(form())).toEqual({
      general: {
        archetype: 'steady',
        business_type: 'warung_sembako',
        scale: 'UMI',
        location_type: 'residential',
        days: 365,
        start_date: '2025-01-01',
        shock: null,
      },
    })
  })

  it('includes the closure only when ticked', () => {
    const body = buildBody(
      form({
        hasShock: true,
        shock_date: '2025-04-10',
        shock_duration_days: '18',
        shock_recovery: 'partial',
      }),
    )
    expect(body.general.shock).toEqual({ date: '2025-04-10', duration_days: 18, recovery: 'partial' })
  })

  it('sends the filled-in advanced fields, grouped as the API expects', () => {
    const body = buildBody(
      form({
        seed: '42',
        business_name: ' Kopi Pak Budi ',
        base_daily_revenue: '1.200.000',
        trend_slope: '0,001',
        hasSeasonal: true,
        peak_date: '2025-03-31',
        amplitude: '0.5',
        width_days: '10',
        holidays: '2025-03-31, 2025-04-01',
      }),
    )
    expect(body.advanced).toEqual({
      seed: 42,
      merchant: { business_name: 'Kopi Pak Budi' },
      volume: { base_daily_revenue: 1_200_000 },
      pattern: { trend_slope: 0.001, seasonal: { peak_date: '2025-03-31', amplitude: 0.5, width_days: 10 } },
      holidays: ['2025-03-31', '2025-04-01'],
    })
  })

  it('event-based: drops closure, pattern and holidays, and keeps the event settings', () => {
    const body = buildBody(
      form({
        archetype: 'event_based',
        business_type: 'bazaar_vendor',
        hasShock: true,
        trend_slope: '0.001',
        hasSeasonal: true,
        holidays: '2025-03-31',
        n_events: '6',
        duration_max: '3',
      }),
    )
    expect(body.general.shock).toBeNull()
    expect(body.advanced).toEqual({ event: { n_events: 6, duration_max: 3 } })
  })

  it('non-event: drops event settings left over from switching pattern', () => {
    expect(buildBody(form({ n_events: '6' })).advanced).toBeUndefined()
  })
})

describe('parseDates', () => {
  it('splits on commas, spaces and new lines', () => {
    expect(parseDates('2025-01-01,2025-01-02\n 2025-01-03')).toEqual([
      '2025-01-01',
      '2025-01-02',
      '2025-01-03',
    ])
  })
})
