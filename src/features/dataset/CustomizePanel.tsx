import { Lock, SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/**
 * PLACEHOLDER (next phase): a form built from GET /catalog that posts
 * {params: {archetype, business_type, scale, location_type, shock}} to POST /datasets.
 * Until then it is shown greyed out and cannot be selected, so nobody mistakes it for a card.
 */
export function CustomizePanel() {
  const { t } = useTranslation()
  return (
    <Card
      aria-disabled="true"
      className="cursor-not-allowed border-dashed bg-muted/60 opacity-60 select-none"
    >
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <SlidersHorizontal className="size-5" aria-hidden /> {t('dataset.customize.title')}
          </CardTitle>
          <Badge variant="outline" className="text-sm">
            <Lock aria-hidden /> {t('dataset.customize.soon')}
          </Badge>
        </div>
        <CardDescription className="text-base">{t('dataset.customize.comingSoon')}</CardDescription>
      </CardHeader>
    </Card>
  )
}
