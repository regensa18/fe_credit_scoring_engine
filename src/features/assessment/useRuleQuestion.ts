import { useTranslation } from 'react-i18next'
import type { Assessment } from '@/lib/api/types'
import { formatDayMonth } from '@/lib/format'

/**
 * The survey question for a failed check. When sales stopped, the continuity question names the
 * date instead of asking about "many days without sales" (FE-022).
 */
export function useRuleQuestion(assessment: Assessment) {
  const { t, i18n } = useTranslation()
  const hold = assessment.score_hold
  return (rule: string) =>
    hold && rule === 'structural_irregularity_handling'
      ? t(`rules.${rule}.checkStopped`, { date: formatDayMonth(hold.since, assessment.as_of, i18n.language) })
      : t(`rules.${rule}.check`)
}
