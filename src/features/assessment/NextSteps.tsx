import { ClipboardList, Info, MessageCircleQuestion, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Assessment } from '@/lib/api/types'
import { formatDayMonth } from '@/lib/format'
import { nextSteps } from '@/lib/results'

/**
 * FE-012: what the officer does next. Failed checks become questions to ask during the field
 * survey, required checks (approval blockers) first. When sales stopped, the continuity question
 * names the date instead of asking about "many days without sales" (FE-022).
 */
export function NextSteps({ assessment }: { assessment: Assessment }) {
  const { t, i18n } = useTranslation()
  const hold = assessment.score_hold
  const steps = nextSteps(assessment)
  const blocking = new Set(assessment.rules.filter((r) => r.blocks_approval).map((r) => r.rule))

  const question = (rule: string) =>
    hold && rule === 'structural_irregularity_handling'
      ? t(`rules.${rule}.checkStopped`, { date: formatDayMonth(hold.since, assessment.as_of, i18n.language) })
      : t(`rules.${rule}.check`)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ClipboardList className="size-6" aria-hidden /> {t('result.nextSteps.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-base">
        {steps.intro.map((key) => (
          <p key={key} className="text-lg font-medium">
            {t(`result.nextSteps.${key}`)}
          </p>
        ))}

        {steps.checksLead && (
          <div className="space-y-3">
            <p className="font-medium">{t(`result.nextSteps.${steps.checksLead}`)}</p>
            <ol className="space-y-3">
              {steps.checks.map((rule) => {
                const Icon = blocking.has(rule) ? ShieldAlert : MessageCircleQuestion
                return (
                  <li key={rule} className="flex gap-3 rounded-lg bg-muted/60 p-3">
                    <Icon className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
                    <div>
                      <p className="font-semibold">{t(`rules.${rule}.title`)}</p>
                      <p>{question(rule)}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        )}

        {steps.fiveCNote && (
          <p className="flex items-start gap-2 text-muted-foreground">
            <Info className="mt-0.5 size-5 shrink-0" aria-hidden /> {t('result.nextSteps.fiveC')}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
