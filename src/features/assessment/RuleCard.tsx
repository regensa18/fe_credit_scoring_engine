import { CircleCheck, CircleMinus, CircleX, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { RuleOutcome } from '@/lib/api/types'
import { cn } from '@/lib/utils'

/** One rule: status icon + word, points out of max, the engine's explanation (FE-007). */
export function RuleCard({ rule }: { rule: RuleOutcome }) {
  const { t } = useTranslation()
  const status = !rule.applicable ? 'notApplicable' : rule.passed ? 'passed' : 'failed'
  const Icon = { passed: CircleCheck, failed: CircleX, notApplicable: CircleMinus }[status]
  const color = { passed: 'text-green-700', failed: 'text-red-700', notApplicable: 'text-muted-foreground' }[status]

  return (
    <Card className={cn(rule.blocks_approval && !rule.passed && 'ring-2 ring-amber-500')}>
      <CardHeader className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Icon className={cn('size-6', color)} aria-hidden />
            {t(`rules.${rule.rule}.title`)}
          </CardTitle>
          <div className="flex gap-2">
            {rule.blocks_approval && (
              <Badge variant="outline">
                <ShieldAlert aria-hidden /> {t('result.blocker')}
              </Badge>
            )}
            <Badge variant={status === 'failed' ? 'destructive' : 'secondary'}>{t(`result.${status}`)}</Badge>
          </div>
        </div>
        <p className="text-muted-foreground">{t(`rules.${rule.rule}.summary`)}</p>
      </CardHeader>
      <CardContent className="space-y-2">
        {rule.applicable && rule.max_points > 0 && (
          <p className="font-semibold">{t('result.points', { points: rule.points, max: rule.max_points })}</p>
        )}
        {/* The engine's own explanation, always in Bahasa Indonesia (FE-005). */}
        <p lang="id" className="text-base">{rule.explanation}</p>
      </CardContent>
    </Card>
  )
}
