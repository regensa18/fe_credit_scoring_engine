import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Dataset } from '@/lib/api/types'
import { formatDate, formatIDR } from '@/lib/format'
import { monthlyRevenue } from '@/lib/results'

/** FE-012: the business in rupiah and days, the units an officer already reasons in. */
export function BusinessFacts({ dataset }: { dataset: Dataset }) {
  const { t, i18n } = useTranslation()
  const s = dataset.summary
  const facts = [
    [t('result.facts.monthly'), formatIDR(monthlyRevenue(s.total_revenue, s.total_days))],
    [t('result.facts.daily'), formatIDR(s.avg_daily_revenue)],
    [t('result.facts.activeDays'), t('dataset.preview.activeDaysValue', { active: s.active_days, total: s.total_days })],
    [t('result.facts.period'), `${formatDate(s.period_start, i18n.language)} – ${formatDate(s.period_end, i18n.language)}`],
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.facts.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-muted/50 p-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
