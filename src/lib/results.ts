import type { Assessment, RuleOutcome, ScoringConfig } from './api/types'

export type Zone = 'low' | 'review' | 'good'

/** Which band of the gauge a score falls in, using the engine's own thresholds (GET /rules, scoring). */
export function zoneOf(score: number, scoring: ScoringConfig): Zone {
  if (score >= scoring.eligible_threshold) return 'good'
  if (score >= scoring.review_threshold) return 'review'
  return 'low'
}

export type Aspect = 'capacity' | 'character' | 'condition'

/**
 * FE-012: which of the 5C each engine rule informs, so the officer can carry the result into
 * their usual credit analysis. Capital and Collateral are not covered by transaction data.
 * This mapping is a product judgement, not engine output: change it here if the bank sees it differently.
 */
export const RULE_ASPECT: Record<string, Aspect> = {
  revenue_stability: 'capacity',
  trend_direction: 'capacity',
  structural_irregularity_handling: 'character',
  shock_recovery: 'condition',
  recent_activity: 'condition',
}

export type RuleEffect = 'up' | 'down' | 'none' | 'notApplicable' | 'required'

/** How a rule moved the score, in words the officer can read (no raw engine points). */
export function effectOf(rule: RuleOutcome): RuleEffect {
  if (!rule.applicable) return 'notApplicable'
  if (rule.max_points === 0) return rule.blocks_approval ? 'required' : 'none'
  if (rule.points > 0) return 'up'
  if (rule.points < 0) return 'down'
  return 'none'
}

export interface NextSteps {
  /** i18n keys under result.nextSteps, in display order. */
  intro: string[]
  /** Rules whose survey question ("rules.<rule>.check") the officer should ask. */
  checks: string[]
  /** i18n key shown above the checks, if there are any. */
  checksLead: string | null
  /** Show the reminder that Capital and Collateral are outside this tool. */
  fiveCNote: boolean
}

/** FE-012: what the officer does next, derived from the decision and the failed rules. */
export function nextSteps(a: Assessment): NextSteps {
  if (a.decision === 'not_assessed') {
    return { intro: ['moreData'], checks: [], checksLead: null, fiveCNote: false }
  }
  // Blockers first: they are why an otherwise good score was held back.
  const failed = a.rules.filter((r) => r.applicable && !r.passed)
  const checks = [...failed.filter((r) => r.blocks_approval), ...failed.filter((r) => !r.blocks_approval)].map(
    (r) => r.rule,
  )
  if (a.decision === 'eligible') {
    return { intro: ['eligible'], checks, checksLead: checks.length ? 'checkDuringSurvey' : null, fiveCNote: true }
  }
  if (a.decision === 'not_eligible') {
    return { intro: ['explain'], checks, checksLead: checks.length ? 'not_eligible' : null, fiveCNote: true }
  }
  return { intro: [], checks, checksLead: checks.length ? 'checkDuringSurvey' : null, fiveCNote: true }
}

/** Average sales per calendar month over the data period (officers reason in monthly income). */
export function monthlyRevenue(totalRevenue: number, totalDays: number): number {
  return totalDays > 0 ? (totalRevenue / totalDays) * (365.25 / 12) : 0
}
