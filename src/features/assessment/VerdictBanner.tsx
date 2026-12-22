import { CircleCheck, CircleHelp, CircleX, Eye, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Assessment, Decision } from '@/lib/api/types'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const STYLE: Record<Decision, { icon: LucideIcon; className: string }> = {
  eligible: { icon: CircleCheck, className: 'border-green-600 bg-green-50 text-green-900' },
  manual_review: { icon: Eye, className: 'border-amber-500 bg-amber-50 text-amber-900' },
  not_eligible: { icon: CircleX, className: 'border-red-600 bg-red-50 text-red-900' },
  not_assessed: { icon: CircleHelp, className: 'border-slate-400 bg-slate-50 text-slate-900' },
}

/** The plain-word verdict: icon + text + colour, never colour alone (FE-007, FE-008). */
export function VerdictBanner({ assessment }: { assessment: Assessment }) {
  const { t, i18n } = useTranslation()
  const { icon: Icon, className } = STYLE[assessment.decision]
  const blockers = assessment.approval_blocked_by.map((r) => t(`rules.${r}.title`)).join(', ')

  return (
    <div className={cn('flex items-start gap-4 rounded-xl border-2 p-6', className)}>
      <Icon className="size-12 shrink-0" aria-hidden />
      <div className="space-y-1">
        <p className="text-3xl font-bold">{t(`result.verdict.${assessment.decision}`)}</p>
        <p className="text-lg">{t(`result.verdictDesc.${assessment.decision}`)}</p>
        {assessment.reason && <p className="text-base">{assessment.reason}</p>}
        {blockers && <p className="text-base font-semibold">{t('result.blockedBy', { rules: blockers })}</p>}
        <p className="text-sm opacity-80">
          {assessment.merchant_id} · {t('result.asOf', { date: formatDate(assessment.as_of, i18n.language) })}
        </p>
      </div>
    </div>
  )
}
