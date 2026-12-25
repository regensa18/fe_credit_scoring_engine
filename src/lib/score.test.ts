import { describe, expect, it } from 'vitest'
import type { Assessment, RuleOutcome } from './api/types'
import { waterfall } from './score'

const rule = (name: string, points: number, max: number, applicable = true): RuleOutcome => ({
  rule: name,
  applicable,
  passed: points >= 0,
  points,
  max_points: max,
  blocks_approval: false,
  explanation: { loan_officer: '', merchant: '' },
})

const assessment = (rules: RuleOutcome[], score: number): Assessment => ({
  merchant_id: 'SYN-test',
  engine: 'rule_based_v1',
  summary: { loan_officer: '', merchant: '' },
  as_of: '2025-12-31',
  score,
  decision: 'eligible',
  reason: null,
  approval_blocked_by: [],
  rules,
  scoring: {
    scale_max: 100,
    eligible_threshold: 80,
    review_threshold: 50,
    best_possible: rules.filter((r) => r.applicable).reduce((s, r) => s + r.max_points, 0),
  },
})

describe('waterfall', () => {
  it('reproduces the engine score for a failed recovery (steady coffee shop with a closure: 83)', () => {
    const a = assessment(
      [
        rule('revenue_stability', 20, 20),
        rule('trend_direction', 15, 15),
        rule('shock_recovery', -10, 10),
        rule('structural_irregularity_handling', 15, 15),
        rule('recent_activity', 0, 0),
      ],
      83,
    )
    const w = waterfall(a)
    expect(w.neutral).toBe(50)
    expect(w.steps.map((s) => s.rule)).toEqual([
      'revenue_stability',
      'trend_direction',
      'shock_recovery',
      'structural_irregularity_handling',
    ])
    expect(w.final).toBe(a.score)
  })

  it('skips rules that are not applicable (no closure: shock_recovery excluded from best)', () => {
    const a = assessment(
      [
        rule('revenue_stability', 20, 20),
        rule('trend_direction', -15, 15),
        rule('shock_recovery', 0, 0, false),
        rule('structural_irregularity_handling', 15, 15),
      ],
      70,
    )
    const w = waterfall(a)
    expect(w.steps).toHaveLength(3)
    expect(w.final).toBe(70)
    expect(w.steps[1].end).toBeCloseTo(w.steps[1].start - 15)
  })
})
