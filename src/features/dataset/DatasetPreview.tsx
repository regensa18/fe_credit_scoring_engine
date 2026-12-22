import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { generatorApi } from '@/lib/api/generator'
import type { Dataset } from '@/lib/api/types'
import { formatDate, formatIDR, formatNumber } from '@/lib/format'

/** Summary of the generated data, a CSV download and a few sample rows. */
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
    [t('dataset.preview.activeDays'), `${s.active_days} / ${s.total_days}`],
    [t('dataset.preview.totalRevenue'), formatIDR(s.total_revenue)],
    [t('dataset.preview.avgDaily'), formatIDR(s.avg_daily_revenue)],
  ]

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
        <CardTitle className="text-xl">
          {t('dataset.preview.title')}: <span className="font-mono text-base">{dataset.merchant_id}</span>
        </CardTitle>
        <a
          href={generatorApi.csvUrl(dataset.dataset_id)}
          download={`${dataset.merchant_id}.csv`}
          className={buttonVariants({ variant: 'outline', size: 'xl' })}
        >
          <Download aria-hidden /> {t('dataset.preview.download')}
        </a>
      </CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-muted/50 p-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <div>
          <h3 className="mb-2 font-semibold">{t('dataset.preview.sample')}</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('dataset.preview.date')}</TableHead>
                <TableHead className="text-right">{t('dataset.preview.amount')}</TableHead>
                <TableHead>{t('dataset.preview.reference')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sample.data?.rows.map((row) => (
                <TableRow key={String(row.rrn)}>
                  <TableCell>{formatDate(String(row.date), lng)}</TableCell>
                  <TableCell className="text-right">{formatIDR(Number(row.amount))}</TableCell>
                  <TableCell className="font-mono">{row.rrn}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
