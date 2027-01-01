import { Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Assessment, Decision } from '@/lib/api/types'
import { monthBefore, type CreditHistory, type CreditStory } from '@/lib/creditHistory'
import { formatMonth } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DECISION_STYLE } from './status'

/** The same colours and icons as the engine's verdicts, so the two pages compare fairly. */
const STYLE: Record<CreditStory, Decision> = { none: 'not_assessed', clean: 'eligible', late: 'manual_review' }

function LoanRecord({ history, asOf }: { history: CreditHistory; asOf: string }) {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const monthAt = (i: number) => monthBefore(asOf, history.quality.length - 1 - i)
  const counts = [...new Set(history.quality)].map((q) =>
    t('result.conventional.monthsAt', {
      count: history.quality.filter((x) => x === q).length,
      quality: t(`result.conventional.quality.${q}`),
    }),
  )
  const facts = [
    [t('result.conventional.loan'), t('result.conventional.loanType')],
    [t('result.conventional.loanStatus'), t(`result.conventional.stories.${history.story}.status`)],
    [
      t('result.conventional.longestDelay'),
      history.longestDelayDays
        ? t('result.conventional.days', { days: history.longestDelayDays })
        : t('result.conventional.neverLate'),
    ],
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.conventional.recordTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-base">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-muted/50 p-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-2">
          <p className="font-semibold">
            {t('result.conventional.monthly', {
              from: formatMonth(monthAt(0), lng, 'long'),
              to: formatMonth(monthAt(history.quality.length - 1), lng, 'long'),
            })}
          </p>
          <div aria-hidden className="grid grid-cols-6 gap-2 sm:grid-cols-12">
            {history.quality.map((q, i) => (
              <div key={monthAt(i)} className="text-center">
                <div className={cn('rounded-md border py-1.5 font-bold', DECISION_STYLE[q === 1 ? 'eligible' : 'manual_review'].className)}>
                  {q}
                </div>
                <span className="text-xs text-muted-foreground sm:text-sm">{formatMonth(monthAt(i), lng, 'short')}</span>
              </div>
            ))}
          </div>
          <p>{counts.join(' · ')}</p>
          <p className="text-sm text-muted-foreground">{t('result.conventional.scale')}</p>
        </div>
      </CardContent>
    </Card>
  )
}

/** Which questions each method answers for this merchant. The QRIS column is the engine's own result. */
function Comparison({ history, assessment: a }: { history: CreditHistory; assessment: Assessment }) {
  const { t } = useTranslation()
  const story = `result.conventional.stories.${history.story}`
  const notVisible = <span className="text-muted-foreground">{t('result.conventional.notVisible')}</span>
  const score = a.score_hold
    ? t('result.held.title', { days: a.score_hold.days_without_sales })
    : a.score !== null && `${t('result.score')} ${a.score} ${t('result.scoreOutOf', { max: a.scoring.scale_max })}`
  const check = (name: string) => {
    const r = a.rules.find((x) => x.rule === name)
    return r ? t(`result.status.${!r.applicable ? 'notApplicable' : r.passed ? 'passed' : 'failed'}`) : t('result.status.notApplicable')
  }
  const rows: [string, ReactNode, ReactNode][] = [
    [
      t('result.conventional.rows.outcome'),
      t(`${story}.title`),
      <>
        {t(`result.verdict.${a.decision}`)}
        {score && <span className="block font-normal">{score}</span>}
      </>,
    ],
    [t('result.conventional.rows.paid'), t(`${story}.paid`), notVisible],
    [t('result.conventional.rows.running'), t(`${story}.running`), notVisible],
    [t('result.conventional.rows.active'), notVisible, check('recent_activity')],
    [t('result.conventional.rows.trend'), notVisible, check('trend_direction')],
    [t('result.conventional.rows.basis'), t(`${story}.basis`), t(a.rules.length ? 'result.conventional.basisQris' : 'result.conventional.basisNone')],
  ]
  const credit = t('result.conventional.creditHistory')
  const qris = t('result.method.qris')
  const cell = 'block px-0 py-0.5 align-top font-semibold sm:table-cell sm:px-3 sm:py-3'
  const onPhone = (name: string) => <span className="mr-2 font-normal text-muted-foreground sm:hidden">{name}:</span>
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.conventional.compareTitle')}</CardTitle>
        <CardDescription className="text-base">{t('result.conventional.compareHint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-base">
        {/* On a phone each question becomes a block; the roles keep it a table for screen readers. */}
        <table role="table" className="block w-full text-left sm:table sm:table-fixed">
          <thead role="rowgroup" className="sr-only sm:not-sr-only sm:table-header-group">
            <tr role="row" className="border-b">
              {[t('result.conventional.question'), credit, qris].map((h) => (
                <th key={h} role="columnheader" scope="col" className="px-3 py-2 font-semibold text-muted-foreground first:pl-0">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="block divide-y sm:table-row-group">
            {rows.map(([question, conventional, engine]) => (
              <tr key={question} role="row" className="block py-3 sm:table-row sm:py-0">
                <th role="rowheader" scope="row" className="block pb-1 align-top font-normal sm:table-cell sm:py-3 sm:pr-3">
                  {question}
                </th>
                <td role="cell" className={cell}>
                  {onPhone(credit)}
                  {conventional}
                </td>
                <td role="cell" className={cell}>
                  {onPhone(qris)}
                  {engine}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="flex items-start gap-2 font-medium">
          <Info className="mt-0.5 size-5 shrink-0" aria-hidden /> {t('result.conventional.complement')}
        </p>
      </CardContent>
    </Card>
  )
}

/**
 * FE-028: what a lender learns about this merchant from a credit history instead of QRIS sales. Short on
 * purpose: this is all there is. The history is made up and says so; the engine's result is real.
 */
export function ConventionalView({
  history,
  assessment,
  businessName,
}: {
  history: CreditHistory
  assessment: Assessment
  businessName: string
}) {
  const { t } = useTranslation()
  const { icon: Icon, className } = DECISION_STYLE[STYLE[history.story]]
  const story = `result.conventional.stories.${history.story}`
  const conclusions = t(`${story}.conclusions`, { returnObjects: true }) as string[]
  return (
    <>
      <div className={cn('flex items-start gap-3 rounded-xl border-2 p-4 sm:gap-4 sm:p-6', className)}>
        <Icon className="size-10 shrink-0 sm:size-12" aria-hidden />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium break-words opacity-80">{businessName}</p>
          <p className="text-2xl leading-tight font-bold sm:text-3xl">{t(`${story}.title`)}</p>
          <p className="text-lg">{t(`${story}.desc`)}</p>
          <p className="text-base font-semibold">{t('result.conventional.fictional')}</p>
        </div>
      </div>

      {history.quality.length > 0 && <LoanRecord history={history} asOf={assessment.as_of} />}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('result.conventional.conclusionTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-base">
            {conclusions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Comparison history={history} assessment={assessment} />
    </>
  )
}
