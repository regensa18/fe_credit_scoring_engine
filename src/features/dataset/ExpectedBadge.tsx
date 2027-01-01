import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { Decision, ExpectedDecision } from '@/lib/api/types'
import { DECISION_STYLE } from '@/features/assessment/status'

const KNOWN: ExpectedDecision[] = ['eligible', 'manual_review', 'not_eligible', 'not_assessed', 'unknown']

/** 'unknown' shares the "not assessed" look: a grey circle with a question mark. */
const STYLE_OF: Record<ExpectedDecision, Decision> = {
  eligible: 'eligible',
  manual_review: 'manual_review',
  not_eligible: 'not_eligible',
  not_assessed: 'not_assessed',
  unknown: 'not_assessed',
}

/**
 * The generator's expected engine decision, shown on a preset card as a hint (it is not the
 * engine's verdict). It uses the verdict banner's icon and colour, so the card and the result
 * page look alike when they agree. An unrecognised value (an older generator) shows as unknown.
 */
export function ExpectedBadge({ value }: { value: ExpectedDecision | undefined }) {
  const { t } = useTranslation()
  const key: ExpectedDecision = value && KNOWN.includes(value) ? value : 'unknown'
  const { icon: Icon, className } = DECISION_STYLE[STYLE_OF[key]]
  return (
    <Badge variant="outline" className={className}>
      <Icon aria-hidden="true" />
      {t(`dataset.expected.${key}`)}
    </Badge>
  )
}
