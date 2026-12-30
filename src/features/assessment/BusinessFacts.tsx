import { Info, TrendingDown, TrendingUp, MoveRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Dataset, RevenueFacts } from '@/lib/api/types'
import { formatDate, formatIDR } from '@/lib/format'
import { monthlyRevenue, salesTrendOf } from '@/lib/results'
import { cn } from '@/lib/utils'

const TREND_ICON = { up: TrendingUp, down: TrendingDown, flat: MoveRight }

function Fact({ label, value, note, strong }: { label: string; value: string; note?: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cn('rounded-lg p-4', strong ? 'border-2 border-foreground/80' : 'bg-muted/50')}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold">{value}</dd>
      {note && <dd className="mt-1 text-sm">{note}</dd>}
    </div>
  )
}

/**
 * FE-012: the business in rupiah and days, the units an officer already reasons in.
 * FE-021: recent sales come first, from the engine's revenue_facts (counted back from the
 * assessment date). The whole-period average hides a fall, and a loan is sized on recent sales.
 * Without revenue_facts (an older engine) it falls back to the whole-period average only.
 */
export function BusinessFacts({ dataset, facts }: { dataset: Dataset; facts?: RevenueFacts | null }) {
  const { t, i18n } = useTranslation()
  const s = dataset.summary
  const trend = facts ? salesTrendOf(facts.change_first_to_last_90_days) : null
  const TrendIcon = trend ? TREND_ICON[trend] : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.facts.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {facts && (
          <>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Fact strong label={t('result.facts.last30')} value={formatIDR(facts.last_30_days)} />
              <Fact label={t('result.facts.last90')} value={formatIDR(facts.avg_month_last_90_days)} />
              <Fact
                label={t('result.facts.monthly')}
                value={formatIDR(facts.avg_month)}
                note={
                  trend &&
                  TrendIcon && (
                    <span className="flex items-start gap-1.5">
                      <TrendIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {t(`result.facts.trend.${trend}`, {
                        pct: Math.round(Math.abs(facts.change_first_to_last_90_days ?? 0) * 100),
                      })}
                    </span>
                  )
                }
              />
            </dl>
            <p className="flex items-start gap-2 text-base text-muted-foreground">
              <Info className="mt-1 size-4 shrink-0" aria-hidden />
              {t('result.facts.sizingNote')}
            </p>
          </>
        )}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {!facts && (
            <Fact label={t('result.facts.monthly')} value={formatIDR(monthlyRevenue(s.total_revenue, s.total_days))} />
          )}
          <Fact label={t('result.facts.daily')} value={formatIDR(s.avg_daily_revenue)} />
          <Fact
            label={t('result.facts.activeDays')}
            value={t('dataset.preview.activeDaysValue', { active: s.active_days, total: s.total_days })}
          />
          <Fact
            label={t('result.facts.period')}
            value={`${formatDate(s.period_start, i18n.language)} – ${formatDate(s.period_end, i18n.language)}`}
          />
        </dl>
      </CardContent>
    </Card>
  )
}
