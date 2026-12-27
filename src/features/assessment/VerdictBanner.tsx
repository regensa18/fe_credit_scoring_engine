import { useTranslation } from 'react-i18next'
import type { Assessment } from '@/lib/api/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DECISION_STYLE } from './status'

/** The plain-word verdict: icon + text + colour, never colour alone (FE-007, FE-008). */
export function VerdictBanner({ assessment, businessName }: { assessment: Assessment; businessName: string }) {
  const { t, i18n } = useTranslation()
  const { icon: Icon, className } = DECISION_STYLE[assessment.decision]

  return (
    <div className={cn('flex items-start gap-3 rounded-xl border-2 p-4 sm:gap-4 sm:p-6', className)} role="status">
      <Icon className="size-10 shrink-0 sm:size-12" aria-hidden />
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-medium opacity-80">{businessName}</p>
        <p className="text-2xl leading-tight font-bold sm:text-3xl">{t(`result.verdict.${assessment.decision}`)}</p>
        <p className="text-lg">{t(`result.verdictDesc.${assessment.decision}`)}</p>
        {/* The engine's reason for not_assessed, always in Bahasa Indonesia (FE-005). */}
        {assessment.reason && (
          <p lang="id" className="text-base">
            {assessment.reason}
          </p>
        )}
        <p className="text-sm opacity-80">{t('result.assessedAs', { date: formatDate(assessment.as_of, i18n.language) })}</p>
        <p className="font-mono text-xs break-all opacity-70">{assessment.merchant_id}</p>
      </div>
    </div>
  )
}
