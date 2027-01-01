import { describe, expect, it } from 'vitest'
import type { Assessment, Decision, RuleOutcome } from './api/types'
import { findingKeys, ON_SITE, reasonsFor, risksToExplain, trailNumber, type Findings, type FindingStatus } from './decision'

const rule = (name: string, passed: boolean, applicable = true): RuleOutcome => ({
  rule: name,
  applicable,
  passed,
  points: 0,
  max_points: 0,
  blocks_approval: false,
  explanation: { loan_officer: '', merchant: '' },
})
const assessment = (decision: Decision, rules: RuleOutcome[] = []) => ({ decision, rules }) as Assessment
const found = (a: Assessment, status: FindingStatus): Findings =>
  Object.fromEntries(findingKeys(a).map((k) => [k, { status, note: '' }]))

const healthy = assessment('eligible', [rule('trend_direction', true), rule('shock_recovery', false, false)])

describe('risksToExplain (FE-025)', () => {
  it('has nothing to explain for an eligible merchant with every finding in order', () => {
    expect(risksToExplain(healthy, found(healthy, 'ok'))).toEqual([])
  })

  it.each<Decision>(['manual_review', 'not_eligible', 'not_assessed'])('names the category %s', (decision) => {
    const a = assessment(decision)
    expect(risksToExplain(a, found(a, 'ok'))).toEqual([{ kind: 'category' }])
  })

  it('names a failed check even when the merchant is eligible and the survey was fine', () => {
    const a = assessment('eligible', [rule('shock_recovery', false)])
    expect(risksToExplain(a, found(a, 'ok'))).toEqual([{ kind: 'failedCheck', key: 'shock_recovery' }])
  })

  it('names risky and unchecked findings', () => {
    expect(risksToExplain(healthy, found(healthy, 'risk'))).toEqual([{ kind: 'findingRisk', key: ON_SITE }])
    expect(risksToExplain(healthy, found(healthy, 'unchecked'))).toEqual([{ kind: 'findingUnchecked', key: ON_SITE }])
    expect(risksToExplain(healthy, {})).toEqual([{ kind: 'findingUnchecked', key: ON_SITE }])
  })
})

it('offers "healthy sales" only when the engine found them healthy', () => {
  expect(reasonsFor('forward', healthy, {})).toContain('healthy')
  expect(reasonsFor('forward', assessment('manual_review'), {})).not.toContain('healthy')
})

it('offers "explained during the survey" only when every finding is in order', () => {
  const a = assessment('manual_review', [rule('trend_direction', false)])
  expect(reasonsFor('forward', a, found(a, 'ok'))).toContain('explained')
  expect(reasonsFor('forward', a, { ...found(a, 'ok'), trend_direction: { status: 'unchecked', note: '' } })).not.toContain(
    'explained',
  )
})

it('trail numbers carry the local date', () => {
  expect(trailNumber(new Date(2027, 0, 5))).toMatch(/^JK-20270105-[0-9A-Z]{4}$/)
})
