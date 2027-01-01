import { ArrowDown, ArrowUp, CircleCheck, CircleMinus, CircleX, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EngineText } from '@/components/EngineText'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Audience, RuleOutcome } from '@/lib/api/types'
import { effectOf, RULE_ASPECT } from '@/lib/results'
import { cn } from '@/lib/utils'
import { STATUS } from './status'

/**
 * One check: status icon + word, which of the 5C it informs, its effect on the score in words,
 * and the engine's own explanation for the chosen reader (FE-007, FE-012, FE-017). This list is
 * also the table view of the charts.
 */
export function RuleCard({
  rule,
  audience = 'loan_officer',
  scoreHeld = false,
}: {
  rule: RuleOutcome
  audience?: Audience
  scoreHeld?: boolean
}) {
  const { t } = useTranslation()
  const status = !rule.applicable ? 'notApplicable' : rule.passed ? 'passed' : 'failed'
  const Icon = { passed: CircleCheck, failed: CircleX, notApplicable: CircleMinus }[status]
  const iconColor = { passed: STATUS.good, failed: STATUS.critical, notApplicable: undefined }[status]
  const effect = effectOf(rule, scoreHeld)
  const EffectIcon = effect === 'up' ? ArrowUp : effect === 'down' ? ArrowDown : null
  const aspect = RULE_ASPECT[rule.rule]

  return (
    <Card className={cn(rule.blocks_approval && rule.applicable && !rule.passed && 'ring-2 ring-amber-500')}>
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Icon
              className={cn('size-6 shrink-0', !iconColor && 'text-muted-foreground')}
              style={{ color: iconColor }}
              aria-hidden
            />
            {t(`rules.${rule.rule}.title`)}
          </CardTitle>
          <Badge variant={status === 'failed' ? 'destructive' : 'secondary'} className="text-sm">
            {t(`result.status.${status}`)}
          </Badge>
        </div>
        <p className="text-muted-foreground">{t(`rules.${rule.rule}.summary`)}</p>
        <div className="flex flex-wrap gap-2">
          {aspect && (
            <Badge variant="outline" className="text-sm">
              {t('result.aspect', { aspect: t(`aspects.${aspect}`) })}
            </Badge>
          )}
          {rule.blocks_approval && (
            <Badge variant="outline" className="text-sm">
              <ShieldAlert aria-hidden /> {t('result.requiredBadge')}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="flex items-center gap-2 font-semibold">
          {EffectIcon && (
            <EffectIcon
              className="size-5"
              style={{ color: effect === 'up' ? STATUS.good : STATUS.critical }}
              aria-hidden
            />
          )}
          {t(`result.effect.${effect}`)}
        </p>
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-sm text-muted-foreground">{t('result.engineNote')}</p>
          <EngineText id={rule.explanation[audience]} en={rule.explanation_en?.[audience]} className="text-base" />
        </div>
      </CardContent>
    </Card>
  )
}
