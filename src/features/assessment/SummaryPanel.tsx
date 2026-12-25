import { MessageSquareText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Assessment, Audience } from '@/lib/api/types'

/** The engine's one-paragraph summary of the whole result, for the chosen reader (FE-017). */
export function SummaryPanel({ assessment, audience }: { assessment: Assessment; audience: Audience }) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="flex items-center gap-2 text-lg">
          <MessageSquareText className="size-5 shrink-0" aria-hidden />
          {t('result.summaryTitle')}
        </CardTitle>
        {audience === 'merchant' && (
          <p className="text-sm text-muted-foreground">{t('result.audience.merchantHint')}</p>
        )}
      </CardHeader>
      <CardContent>
        {/* Written by the engine, always in Bahasa Indonesia (FE-005). */}
        <p lang="id" className="text-lg">
          {assessment.summary[audience]}
        </p>
      </CardContent>
    </Card>
  )
}
