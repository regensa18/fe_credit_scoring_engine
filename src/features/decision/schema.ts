import { z } from 'zod'
import type { Assessment } from '@/lib/api/types'
import {
  DECISIONS,
  FINDING_STATUSES,
  findingKeys,
  MIN_EXPLANATION,
  reasonsFor,
  risksToExplain,
  type ChosenArea,
  type DecisionChoice,
} from '@/lib/decision'

const draft = z.object({
  findings: z.record(z.string(), z.object({ status: z.enum(FINDING_STATUSES), note: z.string().trim().max(150) })),
  decision: z.enum(DECISIONS).nullable(),
  reason: z.string().nullable(),
  explanation: z.string().trim().max(600),
  officerName: z.string().trim().max(60),
})

/** The form while it is being filled in: nothing is chosen for the officer. */
export type DecisionDraft = z.infer<typeof draft>
export type DecisionForm = DecisionDraft & { decision: DecisionChoice; reason: string }

/** All required fields are checked together, so the officer sees every gap at once. Messages are i18n keys. */
export const decisionSchema = (assessment: Assessment, area: ChosenArea = null) =>
  draft
    .superRefine((v, ctx) => {
      const require = (ok: boolean, field: keyof DecisionDraft, message: string) => {
        if (!ok) ctx.addIssue({ code: 'custom', path: [field], message })
      }
      require(!!v.decision, 'decision', 'decision.errors.decision')
      if (v.decision) {
        require(reasonsFor(v.decision, assessment, v.findings, area).includes(v.reason ?? ''), 'reason', 'decision.errors.reason')
        const risky = v.decision === 'forward' && risksToExplain(assessment, v.findings, area).length > 0
        require(!risky || v.explanation.length >= MIN_EXPLANATION, 'explanation', 'decision.errors.explanation')
      }
      require(v.officerName.length > 0, 'officerName', 'merchant.errors.required')
    })
    .transform((v) => v as DecisionForm)

/** The form to start with: what was filled in before, for the questions that are asked now. */
export const startDraft = (assessment: Assessment, area: ChosenArea, saved: DecisionDraft | null): DecisionDraft => ({
  ...(saved ?? { decision: null, reason: null, explanation: '', officerName: '' }),
  findings: Object.fromEntries(
    findingKeys(assessment, area).map((k) => [k, saved?.findings[k] ?? { status: 'unchecked', note: '' }]),
  ),
})
