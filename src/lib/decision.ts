import type { Assessment } from './api/types'
import { nextSteps } from './results'

/** What the survey found for one question. 'ok' also means "yes" for the on-site check. */
export const FINDING_STATUSES = ['ok', 'risk', 'unchecked'] as const
export type FindingStatus = (typeof FINDING_STATUSES)[number]

/** The officer recommends; the credit committee decides (FE-025). */
export const DECISIONS = ['forward', 'postpone', 'decline'] as const
export type DecisionChoice = (typeof DECISIONS)[number]

/** Asked for every merchant, next to the questions from the failed checks. */
export const ON_SITE = 'on_site'

/** The question of the area the officer chose, if any (FE-027). Its key names the area: another area is another question. */
export type ChosenArea = { key: string } | null
const AREA = 'area_'
export const isArea = (key: string) => key.startsWith(AREA)

export const MIN_EXPLANATION = 20

export interface Finding {
  status: FindingStatus
  note: string
}
export type Findings = Record<string, Finding>

/** The survey questions to answer: the on-site check, the same ones as "Langkah berikutnya", then the area's. */
export const findingKeys = (a: Assessment, area: ChosenArea = null): string[] => [
  ON_SITE,
  ...nextSteps(a).checks,
  ...(area ? [AREA + area.key] : []),
]

const REASONS: Record<DecisionChoice, string[]> = {
  forward: ['healthy', 'explained', 'otherData'],
  postpone: ['shortHistory', 'resurvey', 'otherApps'],
  decline: ['falling', 'notOperating', 'withdrawn'],
}

/**
 * Standard reasons for a decision, without the ones the page itself contradicts: "healthy sales" needs
 * the engine's best category, "explained during the survey" needs every finding to be in order.
 */
export const reasonsFor = (decision: DecisionChoice, a: Assessment, findings: Findings, area: ChosenArea = null): string[] =>
  REASONS[decision].filter((r) => {
    if (r === 'healthy') return a.decision === 'eligible'
    if (r === 'explained') return findingKeys(a, area).every((k) => findings[k]?.status === 'ok')
    return true
  })

export interface Risk {
  /** i18n key under decision.risks */
  kind: 'category' | 'failedCheck' | 'findingRisk' | 'findingUnchecked'
  /** The check or finding it is about; not set for 'category'. */
  key?: string
}

/** FE-025: everything an officer accepts by sending this merchant on to the committee. Empty = nothing to explain. */
export function risksToExplain(a: Assessment, findings: Findings, area: ChosenArea = null): Risk[] {
  const withStatus = (status: FindingStatus) =>
    findingKeys(a, area).filter((k) => (findings[k]?.status ?? 'unchecked') === status)
  return [
    ...(a.decision === 'eligible' ? [] : [{ kind: 'category' as const }]),
    ...a.rules.filter((r) => r.applicable && !r.passed).map((r) => ({ kind: 'failedCheck' as const, key: r.rule })),
    ...withStatus('risk').map((key) => ({ kind: 'findingRisk' as const, key })),
    ...withStatus('unchecked').map((key) => ({ kind: 'findingUnchecked' as const, key })),
  ]
}

/** "JK-20270101-7F3K": tells two printed versions apart. Not a registry number, nothing is stored. */
export function trailNumber(at: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0')
  return `JK-${at.getFullYear()}${two(at.getMonth() + 1)}${two(at.getDate())}-${suffix}`
}
