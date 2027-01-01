import type { Assessment } from './api/types'
import { salesTrendOf } from './results'

/** Made-up sales of the surrounding shops, one index value per month (first month = 100). */
interface Area {
  key: string
  index: number[]
}

/**
 * FE-027: two fictional areas for one sample merchant. Demo data, kept in the front end: the engine
 * never sees it. Real regional figures would come from a service, not from this file.
 */
const AREAS: Record<string, Area[]> = {
  'declining-photocopy_shop-UMI-4': [
    { key: 'A', index: [100, 93, 91, 85, 81, 74, 70, 65, 60, 57, 53, 50] },
    { key: 'B', index: [100, 99, 101, 100, 98, 101, 100, 99, 101, 100, 99, 100] },
  ],
}

/** A shop may fall this much more than its area and still count as moving with it. */
const TOLERANCE = 0.1

export interface AreaComparison {
  key: string
  shopChange: number
  areaChange: number
  /** 'withArea': the surrounding shops fell about as much. 'ownDecline': this shop fell clearly more. */
  reading: 'withArea' | 'ownDecline'
  /** Both indexed to their own first three months = 1; null when the months do not line up. */
  lines: { shop: number[]; area: number[] } | null
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const indexed = (v: number[]) => v.map((x) => x / mean(v.slice(0, 3)))

/**
 * The merchant's fall next to each area's: last three months against the first three, as in
 * "Ringkasan usaha". Empty for a merchant without area data or without a fall to explain.
 */
export function areaComparisons(presetId: string | null, a: Assessment): AreaComparison[] {
  const shopChange = a.revenue_facts?.change_first_to_last_90_days ?? null
  const areas = (presetId && AREAS[presetId]) || []
  if (shopChange === null || salesTrendOf(shopChange) !== 'down') return []
  const sales = a.revenue_facts?.monthly?.map((m) => m.revenue) ?? []
  return areas.map(({ key, index }) => {
    const areaChange = mean(index.slice(-3)) / mean(index.slice(0, 3)) - 1
    return {
      key,
      shopChange,
      areaChange,
      reading: shopChange >= areaChange - TOLERANCE ? 'withArea' : 'ownDecline',
      lines: sales.length === index.length ? { shop: indexed(sales), area: indexed(index) } : null,
    }
  })
}
