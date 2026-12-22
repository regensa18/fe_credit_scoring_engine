import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/**
 * PLACEHOLDER (next phase): a form built from GET /catalog that posts
 * {params: {archetype, business_type, scale, location_type, shock}} to POST /datasets.
 */
export function CustomizePanel() {
  const { t } = useTranslation()
  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <SlidersHorizontal className="size-5" aria-hidden /> {t('dataset.customize.title')}
        </CardTitle>
        <CardDescription className="text-base">{t('dataset.customize.comingSoon')}</CardDescription>
      </CardHeader>
    </Card>
  )
}
