import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Assessment } from '@/lib/api/types'
import { waterfall } from '@/lib/score'

/**
 * PLACEHOLDER (next phase): a Recharts waterfall. The numbers are already final: they come from
 * lib/score.ts, which reproduces the engine's formula exactly. For now: a plain list.
 */
export function ScoreWaterfall({ assessment }: { assessment: Assessment }) {
  const { t } = useTranslation()
  if (assessment.score === null) return null
  const { neutral, steps, final } = waterfall(assessment)
  const sign = (n: number) => (n > 0 ? `+${n.toFixed(1)}` : n.toFixed(1))
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.waterfall')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2 text-base">
          <li className="flex justify-between">
            <span>{t('result.start')}</span>
            <span className="font-mono">{neutral}</span>
          </li>
          {steps.map((s) => (
            <li key={s.rule} className="flex justify-between">
              <span>{t(`rules.${s.rule}.title`)}</span>
              <span className={s.delta < 0 ? 'font-mono text-red-700' : 'font-mono text-green-700'}>{sign(s.delta)}</span>
            </li>
          ))}
          <li className="flex justify-between border-t pt-2 font-bold">
            <span>{t('result.score')}</span>
            <span className="font-mono">{final}</span>
          </li>
        </ol>
        <p className="mt-3 text-sm text-muted-foreground">{t('result.placeholder')}</p>
      </CardContent>
    </Card>
  )
}
