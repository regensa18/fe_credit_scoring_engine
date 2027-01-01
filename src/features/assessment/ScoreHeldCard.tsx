import { CirclePause } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ScoreHold } from '@/lib/api/types'

/**
 * FE-022: takes the place of the gauge and the waterfall when the business stopped selling. A number
 * here would be compared with shops that are still open.
 */
export function ScoreHeldCard({ hold }: { hold: ScoreHold }) {
  const { t } = useTranslation()
  return (
    <Card className="ring-2 ring-amber-500">
      <CardHeader>
        <CardTitle className="flex items-start gap-3 text-xl font-bold sm:text-2xl">
          <CirclePause className="mt-0.5 size-7 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
          {t('result.held.title', { days: hold.days_without_sales })}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-base">{t('result.held.desc')}</p>
      </CardContent>
    </Card>
  )
}
