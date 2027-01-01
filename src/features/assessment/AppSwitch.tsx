import { Smartphone, Store } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Assessment, DatasetSummary } from '@/lib/api/types'
import { salesMoved, type AssessmentSet } from '@/lib/apps'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DECISION_STYLE } from './status'

/** Which result the page shows: one payment app (its key) or all of them together. */
export type AppView = string
export const COMBINED: AppView = 'combined'

function Option({
  name,
  assessment,
  summary,
  selected,
  combined,
  onSelect,
}: {
  name: string
  assessment: Assessment
  summary: DatasetSummary
  selected: boolean
  combined?: boolean
  onSelect: () => void
}) {
  const { t, i18n } = useTranslation()
  const { icon: VerdictIcon, className } = DECISION_STYLE[assessment.decision]
  const SourceIcon = combined ? Store : Smartphone
  const period = [summary.first_transaction_date, summary.last_transaction_date]
    .map((d) => d && formatDate(d, i18n.language))
    .join(' – ')
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'flex flex-col gap-2 rounded-lg border-2 p-4 text-left text-base focus-visible:outline-3 focus-visible:outline-ring',
        selected ? 'border-foreground bg-muted' : 'border-border hover:bg-muted/50',
      )}
    >
      <span className="flex items-center gap-2 font-semibold">
        <SourceIcon className="size-5 shrink-0" aria-hidden /> {name}
      </span>
      <span className="text-4xl leading-none font-bold">{assessment.score ?? '–'}</span>
      <span className={cn('flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-semibold', className)}>
        <VerdictIcon className="size-4 shrink-0" aria-hidden /> {t(`result.apps.verdict.${assessment.decision}`)}
      </span>
      <span className="text-sm text-muted-foreground">{period}</span>
    </button>
  )
}

/**
 * FE-026: a merchant with several payment apps. Each box is what a lender would conclude from that
 * app alone; the last one is the whole business. Choosing a box shows the full page for it. The
 * periods are there because an export that ends early looks like falling sales.
 */
export function AppSwitch({
  results,
  summary,
  value,
  onChange,
}: {
  results: AssessmentSet
  summary: DatasetSummary
  value: AppView
  onChange: (view: AppView) => void
}) {
  const { t } = useTranslation()
  const moved = salesMoved(results)
  const viewed = results.apps.find((a) => a.app.key === value)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t('result.apps.title', { count: results.apps.length })}</CardTitle>
        <CardDescription className="text-base">{t('result.apps.hint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {results.apps.map(({ app, assessment }) => (
            <Option
              key={app.key}
              name={app.name}
              assessment={assessment}
              summary={app.summary}
              selected={value === app.key}
              onSelect={() => onChange(app.key)}
            />
          ))}
          <Option
            combined
            name={t('result.apps.combined')}
            assessment={results.combined}
            summary={summary}
            selected={value === COMBINED}
            onSelect={() => onChange(COMBINED)}
          />
        </div>
        {moved && <p className="text-lg font-medium">{t('result.apps.moved', moved)}</p>}
        <p className="text-base text-muted-foreground" aria-live="polite">
          {viewed ? t('result.apps.viewingOne', { app: viewed.app.name }) : t('result.apps.viewingCombined')}
        </p>
      </CardContent>
    </Card>
  )
}
