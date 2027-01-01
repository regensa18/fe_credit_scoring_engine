import { useTranslation } from 'react-i18next'
import { useRuleQuestion } from '@/features/assessment/useRuleQuestion'
import type { Assessment } from '@/lib/api/types'
import { ON_SITE, type FindingStatus, type Risk } from '@/lib/decision'

/** The words for findings and risks, shared by the form and the printed trail. */
export function useDecisionText(assessment: Assessment) {
  const { t } = useTranslation()
  const ruleQuestion = useRuleQuestion(assessment)
  const title = (key: string) => (key === ON_SITE ? t('decision.onSite.title') : t(`rules.${key}.title`))
  return {
    title,
    question: (key: string) => (key === ON_SITE ? t('decision.onSite.check') : ruleQuestion(key)),
    status: (key: string, status: FindingStatus) =>
      t(key === ON_SITE ? `decision.onSite.status.${status}` : `decision.findingStatus.${status}`),
    risk: (r: Risk) =>
      t(`decision.risks.${r.kind}`, {
        name: r.key ? title(r.key) : t(`result.verdict.${assessment.decision}`),
      }),
  }
}
