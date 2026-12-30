import { describe, expect, it } from 'vitest'
import type { Assessment, Decision, RuleOutcome } from './api/types'
import { categoryOf, effectOf, monthlyRevenue, nextSteps, salesTrendOf, zoneOf } from './results'

const scoring = { scale_max: 100, eligible_threshold: 80, review_threshold: 50 }

const rule = (name: string, o: Partial<RuleOutcome> = {}): RuleOutcome => ({
  rule: name,
  applicable: true,
  passed: true,
  points: 15,
  max_points: 15,
  blocks_approval: false,
  explanation: { loan_officer: '', merchant: '' },
  ...o,
})

const assessment = (decision: Decision, rules: RuleOutcome[]): Assessment => ({
  merchant_id: 'SYN-test',
  engine: 'rule_based_v1',
  summary: { loan_officer: '', merchant: '' },
  as_of: '2025-12-31',
  score: decision === 'not_assessed' ? null : 70,
  decision,
  reason: null,
  approval_blocked_by: [],
  rules,
  scoring: { ...scoring, best_possible: 60 },
})

describe('zoneOf', () => {
  it('uses the engine thresholds, inclusive at the lower edge', () => {
    expect(zoneOf(49, scoring)).toBe('low')
    expect(zoneOf(50, scoring)).toBe('review')
    expect(zoneOf(79, scoring)).toBe('review')
    expect(zoneOf(80, scoring)).toBe('good')
  })
})

describe('effectOf', () => {
  it('describes each kind of rule outcome', () => {
    expect(effectOf(rule('a'))).toBe('up')
    expect(effectOf(rule('a', { passed: false, points: -15 }))).toBe('down')
    expect(effectOf(rule('a', { applicable: false, points: 0, max_points: 0 }))).toBe('notApplicable')
    expect(effectOf(rule('recent_activity', { points: 0, max_points: 0, blocks_approval: true }))).toBe('required')
  })
})

describe('nextSteps', () => {
  it('asks for more data when the engine could not assess', () => {
    expect(nextSteps(assessment('not_assessed', []))).toMatchObject({ intro: ['moreData'], checks: [], fiveCNote: false })
  })

  it('lists the survey questions for failed rules, blockers first, skipping rules that do not apply', () => {
    const s = nextSteps(
      assessment('manual_review', [
        rule('trend_direction', { passed: false, points: -15 }),
        rule('shock_recovery', { applicable: false, passed: false, points: 0, max_points: 0 }),
        rule('recent_activity', { passed: false, points: 0, max_points: 0, blocks_approval: true }),
      ]),
    )
    expect(s.checks).toEqual(['recent_activity', 'trend_direction'])
    expect(s.checksLead).toBe('checkDuringSurvey')
    expect(s.fiveCNote).toBe(true)
  })

  it('has no checks for an eligible merchant that passed everything', () => {
    expect(nextSteps(assessment('eligible', [rule('a')]))).toMatchObject({ intro: ['eligible'], checks: [], checksLead: null })
  })
})

describe('monthlyRevenue', () => {
  it('averages over calendar months, not open days', () => {
    expect(monthlyRevenue(365_250_000, 365.25)).toBeCloseTo(30_437_500)
    expect(monthlyRevenue(1, 0)).toBe(0)
  })
})

describe('categoryOf', () => {
  it('follows the decision, not the score (FE-021)', () => {
    const a = { scoring, score: 100 }
    expect(categoryOf({ ...a, decision: 'manual_review' })).toBe('review')
    expect(categoryOf({ ...a, decision: 'eligible' })).toBe('good')
    expect(categoryOf({ ...a, decision: 'not_eligible' })).toBe('low')
  })
})

describe('salesTrendOf', () => {
  it('reads changes under 5% as flat', () => {
    expect(salesTrendOf(-0.49)).toBe('down')
    expect(salesTrendOf(0.04)).toBe('flat')
    expect(salesTrendOf(0.2)).toBe('up')
    expect(salesTrendOf(null)).toBeNull()
  })
})
