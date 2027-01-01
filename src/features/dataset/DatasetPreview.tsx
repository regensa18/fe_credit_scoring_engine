import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { generatorApi } from '@/lib/api/generator'
import type { Dataset } from '@/lib/api/types'
import { formatDate, formatIDR, formatNumber } from '@/lib/format'

/** Summary of the generated data, a CSV download and a few sample rows. Shown at the top of step 2 (FE-014). */
export function DatasetPreview({ dataset }: { dataset: Dataset }) {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const s = dataset.summary
  const sample = useQuery({
    queryKey: ['transactions', dataset.dataset_id],
    queryFn: () => generatorApi.transactions(dataset.dataset_id, 5),
  })

  const stats = [
    [t('dataset.preview.period'), `${formatDate(s.period_start, lng)} – ${formatDate(s.period_end, lng)}`],
    [t('dataset.preview.transactions'), formatNumber(s.rows, lng)],
    [
      t('dataset.preview.activeDays'),
      t('dataset.preview.activeDaysValue', { active: s.active_days, total: s.total_days }),
    ],
    [t('dataset.preview.totalRevenue'), formatIDR(s.total_revenue)],
    [t('dataset.preview.avgDaily'), formatIDR(s.avg_daily_revenue)],
  ]

  // FE-026: with several payment apps the officer gets one export per app, as in real life.
  const exports = dataset.apps?.length
    ? dataset.apps.map((app) => ({
        key: app.key as string | undefined,
        label: t('dataset.preview.downloadApp', { app: app.name, count: formatNumber(app.summary.rows, lng) }),
        file: `${dataset.merchant_id}-app-${app.key}.csv`,
      }))
    : [{ key: undefined, label: t('dataset.preview.download'), file: `${dataset.merchant_id}.csv` }]

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-xl">{t('dataset.preview.title')}</CardTitle>
          <p className="font-mono text-sm break-all text-muted-foreground">{dataset.merchant_id}</p>
        </div>
        {/* FE-011: officers know Excel, not CSV; the hint says the file opens there. */}
        <div className="w-full space-y-2 sm:w-auto sm:space-x-2">
          {exports.map(({ key, label, file }) => (
            <a
              key={file}
              href={generatorApi.csvUrl(dataset.dataset_id, key)}
              download={file}
              className={buttonVariants({
                variant: 'secondary',
                size: 'xl',
                className: 'w-full border border-input sm:w-auto',
              })}
            >
              <Download aria-hidden /> {label}
            </a>
          ))}
          <p className="text-center text-sm text-muted-foreground sm:text-right">
            {t('dataset.preview.downloadHint')}
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-muted/50 p-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Collapsed by default: on step 2 it would otherwise push the form far down on a phone. */}
        <details className="group rounded-lg border">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-5 transition-transform group-open:rotate-90" aria-hidden />
            {t('dataset.preview.showSample')}
          </summary>
          <div className="px-2 pb-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('dataset.preview.date')}</TableHead>
                  <TableHead className="text-right">{t('dataset.preview.amount')}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t('dataset.preview.reference')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sample.data?.rows.map((row) => (
                  <TableRow key={String(row.rrn)}>
                    <TableCell>{formatDate(String(row.date), lng)}</TableCell>
                    <TableCell className="text-right">{formatIDR(Number(row.amount))}</TableCell>
                    <TableCell className="hidden font-mono sm:table-cell">{row.rrn}</TableCell>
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
