import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { MonthlyRevenue } from '@/lib/api/types'
import { formatIDR, formatMillions, formatMonth } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Above this many months the amounts no longer fit over the columns. */
const MAX_LABELLED = 13
const PLOT_HEIGHT = 'h-44 print:h-28'

const isPartial = (m: MonthlyRevenue) => m.days_covered < m.days_in_month

/**
 * FE-024: sales per calendar month, so a fall or a stop is visible at a glance. Plain HTML columns:
 * they print as they look. The columns are decorative for screen readers; the table has every amount.
 */
export function MonthlySalesChart({ months }: { months: MonthlyRevenue[] }) {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const max = Math.max(...months.map((m) => m.revenue))
  if (months.length === 0 || max <= 0) return null

  const labelled = months.length <= MAX_LABELLED
  // A phone has room for the amounts of the first, the best and the last month, and every third name.
  const peak = months.findIndex((m) => m.revenue === max)
  const onPhone = (i: number) => i === 0 || i === peak || i === months.length - 1
  const names = (list: MonthlyRevenue[]) => list.map((m) => formatMonth(m.month, lng, 'long')).join(', ')
  const empty = months.filter((m) => m.revenue === 0)
  const partial = months.filter(isPartial)

  return (
    <Card className="print:gap-2 print:py-0 print:ring-0">
      <CardHeader>
        <CardTitle className="text-lg">{t('result.monthly.title')}</CardTitle>
        <CardDescription className="text-base">{t('result.monthly.unit')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 print:space-y-1">
        <div aria-hidden className="flex">
          {months.map((m, i) => (
            <div key={m.month} className="group relative min-w-0 flex-1" data-month={m.month}>
              <div className={cn('flex flex-col items-center justify-end border-b px-px border-muted-foreground/60', PLOT_HEIGHT)}>
                {labelled && (
                  <span className={cn('text-xs font-semibold tabular-nums sm:inline sm:text-sm', !onPhone(i) && 'hidden')}>{formatMillions(m.revenue, lng)}</span>
                )}
                <span
                  className={cn('w-full max-w-6 rounded-t-[4px]', isPartial(m) && 'opacity-50')}
                  style={{
                    // 85%: leaves room above the tallest column for its amount.
                    height: `${(m.revenue / max) * 85}%`,
                    background: 'var(--series-sales)',
                    printColorAdjust: 'exact',
                  }}
                />
              </div>
              <div className="pt-1 text-center text-xs leading-tight text-muted-foreground sm:text-sm">
                <span className={cn(i % 3 !== 0 && (labelled ? 'invisible sm:visible' : 'invisible'))}>
                  {formatMonth(m.month, lng, 'short')}
                </span>
                {(i === 0 || m.month.endsWith('-01')) && <span className="block">{m.month.slice(0, 4)}</span>}
              </div>
              <div
                className={cn(
                  'pointer-events-none absolute top-0 z-10 hidden rounded-md border bg-popover px-3 py-2 text-sm whitespace-nowrap text-popover-foreground shadow-md group-hover:block print:hidden',
                  i < months.length / 2 ? 'left-0' : 'right-0',
                )}
              >
                <strong className="block">{formatIDR(m.revenue)}</strong>
                {formatMonth(m.month, lng, 'long')}
              </div>
            </div>
          ))}
        </div>

        {empty.length > 0 && <p className="text-base font-semibold">{t('result.monthly.empty', { months: names(empty) })}</p>}
        {partial.length > 0 && (
          <p className="text-sm text-muted-foreground">{t('result.monthly.partial', { months: names(partial) })}</p>
        )}

        <details className="group/table rounded-lg border print:hidden">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-5 transition-transform group-open/table:rotate-90" aria-hidden />
            {t('result.monthly.showTable')}
          </summary>
          <div className="px-2 pb-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('result.monthly.month')}</TableHead>
                  <TableHead className="text-right">{t('result.monthly.sales')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {months.map((m) => (
                  <TableRow key={m.month}>
                    <TableCell>{formatMonth(m.month, lng, 'long')}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatIDR(m.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </details>
      </CardContent>
    </Card>
  )
}
