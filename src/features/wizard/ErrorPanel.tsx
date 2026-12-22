import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api/http'

/** Error box with a retry button. A network failure is reported as "service not reachable". */
export function ErrorPanel({ error, service, onRetry }: { error: unknown; service: string; onRetry?: () => void }) {
  const { t } = useTranslation()
  const message =
    error instanceof ApiError && error.status < 500 ? error.message : t('common.serviceDown', { service })
  return (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden />
      <AlertTitle>{t('common.error')}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{message}</p>
        {onRetry && (
          <Button variant="outline" size="lg" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
