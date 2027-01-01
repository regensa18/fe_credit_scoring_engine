import { Info, Pencil, Printer, RotateCcw } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { EngineText } from '@/components/EngineText'
import { Button } from '@/components/ui/button'
import { MonthlySalesChart } from '@/features/assessment/MonthlySalesChart'
import { useAreaText } from '@/features/assessment/useAreaText'
import { StepNav } from '@/features/wizard/StepNav'
import type { Assessment, Dataset } from '@/lib/api/types'
import type { AreaComparison } from '@/lib/areaContext'
import { findingKeys, risksToExplain } from '@/lib/decision'
import { formatDate, formatDateTime, formatNumber } from '@/lib/format'
import { useWizard, type DecisionRecord, type MerchantProfile } from '@/store/wizard'
import { useDecisionText } from './useDecisionText'

interface Props {
  dataset: Dataset
  profile: MerchantProfile
  assessment: Assessment
  area: AreaComparison | null
  record: DecisionRecord
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 print:space-y-1">
      <h3 className="break-after-avoid border-b border-foreground/40 pb-1 text-lg font-bold">{title}</h3>
      {children}
    </section>
  )
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex gap-2">
          <dt className="w-36 shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** One finding or check: name and outcome on a line, details under it. Never split over two pages. */
function Item({ title, outcome, children }: { title: string; outcome: string; children?: ReactNode }) {
  return (
    <li className="break-inside-avoid py-1.5 print:py-1">
      <div className="flex flex-wrap justify-between gap-x-4">
        <strong>{title}</strong>
        <span className="font-semibold">{outcome}</span>
      </div>
      {children}
    </li>
  )
}

function Signature({ role, name }: { role: string; name?: string }) {
  const { t } = useTranslation()
  return (
    <div>
      <p>{role}</p>
      <div className="h-16 border-b border-foreground print:h-11" />
      <p className="pt-1">{name ?? t('decision.trail.nameAndDate')}</p>
    </div>
  )
}

/**
 * FE-025: "Jejak Keputusan", one sheet with the data, the result, the findings and the
 * recommendation. What is on screen is what prints: a white page in both themes, at most two A4.
 */
export function DecisionTrail({ dataset, profile, assessment: a, area, record }: Props) {
  const { t, i18n } = useTranslation()
  const { editDecision, reset } = useWizard()
  const text = useDecisionText(a, area)
  const areaText = useAreaText()
  const lng = i18n.language
  const s = dataset.summary
  const risks = record.decision === 'forward' ? risksToExplain(a, record.findings, area) : []
  const score = a.score_hold
    ? t('result.held.title', { days: a.score_hold.days_without_sales })
    : a.score === null
      ? t('decision.trail.noScore')
      : `${a.score} ${t('result.scoreOutOf', { max: a.scoring.scale_max })}`

  // The browser suggests the page title as the PDF's file name.
  useEffect(() => {
    const before = document.title
    document.title = `${t('decision.trail.title')} ${record.number}`
    window.scrollTo?.({ top: 0 })
    return () => {
      document.title = before
    }
  }, [record.number, t])

  return (
    <div className="space-y-6 print:space-y-0">
      <div className="space-y-4 print:hidden">
        <h2 className="text-2xl font-bold">{t('decision.trail.ready')}</h2>
        <p className="flex items-start gap-2 text-base">
          <Info className="mt-1 size-5 shrink-0" aria-hidden /> {t('decision.trail.notStored')}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="xl" onClick={() => window.print()}>
            <Printer aria-hidden /> {t('decision.trail.print')}
          </Button>
          <Button size="xl" variant="outline" onClick={editDecision}>
            <Pencil aria-hidden /> {t('decision.trail.edit')}
          </Button>
        </div>
      </div>

      <article className="paper space-y-5 rounded-xl border bg-background p-4 text-base text-foreground sm:p-8 print:space-y-3 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
          <div>
            <p className="text-2xl font-bold">{t('decision.trail.title')}</p>
            <p>{t('app.title')}</p>
          </div>
          <div className="sm:text-right">
            <p className="font-mono">{record.number}</p>
            <p>{formatDateTime(record.savedAt, lng)}</p>
            <p className="font-bold">{t('app.sampleData')}</p>
          </div>
        </header>

        <Section title={t('decision.trail.business')}>
          <Facts
            rows={[
              [t('merchant.fields.businessName'), profile.businessName],
              [t('merchant.fields.ownerName'), profile.ownerName || '-'],
              [t('merchant.fields.businessType'), profile.businessType],
              [t('merchant.fields.scale'), t(`scales.${profile.scale}`)],
              [t('merchant.fields.location'), `${t(`locations.${profile.location}`)}${profile.city ? `, ${profile.city}` : ''}`],
              [t('decision.trail.years'), profile.yearsOperated],
            ]}
          />
        </Section>

        <Section title={t('decision.trail.result')}>
          <p className="text-xl font-bold">{t(`result.verdict.${a.decision}`)}</p>
          <Facts
            rows={[
              [t('result.score'), score],
              [t('decision.trail.assessedAt'), formatDate(a.as_of, lng)],
              [t('result.facts.period'), `${formatDate(s.period_start, lng)} – ${formatDate(s.period_end, lng)}`],
              [t('decision.trail.transactions'), formatNumber(s.rows, lng)],
            ]}
          />
          {a.sources && a.sources.length > 1 && (
            <p>
              {t('decision.trail.sources')}:{' '}
              <strong>
                {a.sources
                  .map((f) =>
                    t('decision.trail.source', {
                      name: f.name.replace(/\.csv$/i, ''),
                      transactions: formatNumber(f.transactions, lng),
                    }),
                  )
                  .join(', ')}
              </strong>
            </p>
          )}
          {a.reason && <EngineText id={a.reason} en={a.reason_en} />}
        </Section>

        {a.revenue_facts?.monthly && (
          <div className="break-inside-avoid">
            <MonthlySalesChart months={a.revenue_facts.monthly} />
          </div>
        )}

        {a.rules.length > 0 && (
          <Section title={t('result.rules')}>
            <ul className="divide-y">
              {a.rules.map((r) => (
                <Item
                  key={r.rule}
                  title={t(`rules.${r.rule}.title`)}
                  outcome={t(`result.status.${!r.applicable ? 'notApplicable' : r.passed ? 'passed' : 'failed'}`)}
                >
                  <EngineText id={r.explanation.loan_officer} en={r.explanation_en?.loan_officer} />
                </Item>
              ))}
            </ul>
          </Section>
        )}

        {area && (
          <div className="break-inside-avoid">
            <Section title={t('result.area.trailTitle')}>
              <p>
                <strong>{areaText.name(area)}.</strong> {areaText.note(area)}
              </p>
              <p>
                {t('result.area.shop')}: <strong>{areaText.change(area.shopChange)}</strong>. {t('result.area.around')}:{' '}
                <strong>{areaText.change(area.areaChange)}</strong>.
              </p>
              <p>
                <strong>{areaText.reading(area)}</strong> {t('result.area.noScoreChange')}
              </p>
            </Section>
          </div>
        )}

        <Section title={t('decision.findings')}>
          <ul className="divide-y">
            {findingKeys(a, area).map((key) => {
              const f = record.findings[key]
              return (
                <Item key={key} title={text.title(key)} outcome={text.status(key, f.status)}>
                  <p>{text.question(key)}</p>
                  {f.note && <p className="break-words">{t('decision.trail.note', { note: f.note })}</p>}
                </Item>
              )
            })}
          </ul>
        </Section>

        <div className="break-inside-avoid space-y-5 print:space-y-3">
          <Section title={t('decision.recommendation')}>
            <p className="text-xl font-bold">{t(`decision.choices.${record.decision}`)}</p>
            <p>
              {t('decision.reason')}: <strong>{t(`decision.reasons.${record.reason}`)}</strong>
            </p>
            {risks.length > 0 && (
              <div>
                <p>{t('decision.trail.risks')}</p>
                <ul className="list-disc pl-6">
                  {risks.map((r) => (
                    <li key={`${r.kind}-${r.key}`}>{text.risk(r)}</li>
                  ))}
                </ul>
              </div>
            )}
            {record.explanation && (
              <p className="break-words whitespace-pre-line">
                {t('decision.trail.explanation')}: <strong>{record.explanation}</strong>
              </p>
            )}
          </Section>

          <div className="grid grid-cols-2 gap-8 pt-2 print:pt-0">
            <Signature role={t('decision.trail.officer')} name={record.officerName} />
            <Signature role={t('decision.trail.committee')} />
          </div>

          <footer className="border-t pt-2 text-sm text-muted-foreground">
            <p>{t('decision.trail.footer')}</p>
            <p>{t('decision.trail.engine', { number: record.number, engine: a.engine, merchant: a.merchant_id })}</p>
          </footer>
        </div>
      </article>

      <div className="print:hidden">
        <StepNav
          onBack={editDecision}
          extra={
            <Button size="xl" variant="secondary" onClick={reset} className="w-full sm:w-auto">
              <RotateCcw aria-hidden /> {t('result.startOver')}
            </Button>
          }
        />
      </div>
    </div>
  )
}
