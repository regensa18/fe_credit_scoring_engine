import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Assessment } from '@/lib/api/types'

/**
 * PLACEHOLDER (next phase): a 0–100 semicircle gauge with red/amber/green bands at
 * scoring.review_threshold and scoring.eligible_threshold. For now: the number and a flat bar.
 */
export function ScoreGauge({ assessment }: { assessment: Assessment }) {
  const { t } = useTranslation()
  const { score, scoring } = assessment
  if (score === null) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.score')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-6xl font-bold">
          {score}
          <span className="text-2xl text-muted-foreground"> / {scoring.scale_max}</span>
        </p>
        <div className="relative h-4 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary" style={{ width: `${(score / scoring.scale_max) * 100}%` }} />
          {[scoring.review_threshold, scoring.eligible_threshold].map((th) => (
            <span key={th} className="absolute top-0 h-full w-0.5 bg-foreground" style={{ left: `${th}%` }} />
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{t('result.placeholder')}</p>
      </CardContent>
    </Card>
  )
}
