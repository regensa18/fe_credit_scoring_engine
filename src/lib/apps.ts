import type { Assessment, DatasetApp } from './api/types'
import { salesTrendOf } from './results'

/** What the engine says when it sees only one payment app of the merchant (FE-026). */
export interface AppResult {
  app: DatasetApp
  assessment: Assessment
}

/** The combined result, and one result per app if the merchant has several. */
export interface AssessmentSet {
  combined: Assessment
  apps: AppResult[]
}

const trendOf = (a: Assessment) => salesTrendOf(a.revenue_facts?.change_first_to_last_90_days ?? null)

/**
 * Whether sales moved between apps: one app falls, another grows, and the total is steady.
 * Null when the figures do not show that, so the page never claims it.
 */
export function salesMoved({ combined, apps }: AssessmentSet): { from: string; to: string } | null {
  const down = apps.filter((a) => trendOf(a.assessment) === 'down')
  const up = apps.filter((a) => trendOf(a.assessment) === 'up')
  return trendOf(combined) === 'flat' && down.length === 1 && up.length === 1
    ? { from: down[0].app.name, to: up[0].app.name }
    : null
}
