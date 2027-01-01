import { RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ErrorPanel } from '@/features/wizard/ErrorPanel'
import { StepNav } from '@/features/wizard/StepNav'
import type { Audience } from '@/lib/api/types'
import { areaComparisons } from '@/lib/areaContext'
import { creditHistoryFor } from '@/lib/creditHistory'
import { cn } from '@/lib/utils'
import { useWizard } from '@/store/wizard'
import { AppSwitch, COMBINED, type AppView } from './AppSwitch'
import { AreaContextCard } from './AreaContextCard'
import { AudienceToggle } from './AudienceToggle'
import { BusinessFacts } from './BusinessFacts'
import { ConventionalView } from './ConventionalView'
import { MethodToggle, type Method } from './MethodToggle'
import { MonthlySalesChart } from './MonthlySalesChart'
import { NextSteps } from './NextSteps'
import { RuleCard } from './RuleCard'
import { RunningScreen } from './RunningScreen'
import { ScoreGauge } from './ScoreGauge'
import { ScoreHeldCard } from './ScoreHeldCard'
import { ScoreWaterfall } from './ScoreWaterfall'
import { SummaryPanel } from './SummaryPanel'
import { useAssessment } from './useAssessment'
import { VerdictBanner } from './VerdictBanner'

/** FE-014: result sections fade up one after another, 90 ms apart, after the loading screen. */
function Reveal({ order, className, children }: { order: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn('fade-up', className)} style={{ animationDelay: `${order * 90}ms` }}>
      {children}
    </div>
  )
}

/**
 * Result page, in the order an officer needs it (FE-012): the verdict, what to do next, why
 * (sales per month, gauge and waterfall), the business in rupiah, then each check in detail.
 * A merchant with several payment apps gets a switch between each app and the whole (FE-026).
 * A switch swaps the page for what a credit history would have shown (FE-028).
 * The engine's texts can be read as the loan officer's or the merchant's version (FE-017).
 */
export function ResultStep() {
  const { t } = useTranslation()
  const { dataset, profile, goTo, reset, startDecision, results: known, area, chooseArea } = useWizard()
  const results = useAssessment(dataset, profile, known)
  const [audience, setAudience] = useState<Audience>('loan_officer')
  const [method, setMethod] = useState<Method>('qris')
  const [view, setView] = useState<AppView>(COMBINED)

  // Guard: step 3 without data (should not happen through the wizard) sends the user back.
  if (!dataset || !profile) return <StepNav onBack={() => goTo(1)} />
  if (results.isPending) return <RunningScreen />

  // FE-026: everything below follows the chosen payment app; the decision always uses them combined.
  const app = results.data?.apps.find((a) => a.app.key === view)
  const assessment = app?.assessment ?? results.data?.combined
  const conventional = method === 'conventional'
  const areas = results.data ? areaComparisons(dataset.preset_id, results.data.combined) : []
  const shownDataset = app ? { ...dataset, summary: app.app.summary } : dataset

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t('result.title')}</h2>
        {assessment && !conventional && <AudienceToggle value={audience} onChange={setAudience} />}
      </div>

      {results.data && <MethodToggle value={method} onChange={setMethod} />}

      {results.isError && (
        <ErrorPanel error={results.error} service="engine" onRetry={() => results.refetch()} />
      )}

      {results.data && conventional && (
        <ConventionalView
          history={creditHistoryFor(dataset.preset_id)}
          assessment={results.data.combined}
          businessName={profile.businessName}
        />
      )}

      {results.data && !conventional && results.data.apps.length > 0 && (
        <AppSwitch results={results.data} summary={dataset.summary} value={view} onChange={setView} />
      )}

      {assessment && !conventional && (
        <>
          <Reveal order={0}>
            <VerdictBanner assessment={assessment} businessName={profile.businessName} />
          </Reveal>
          {/* For not_assessed the officer's summary is the banner's reason; don't say it twice. */}
          {!(assessment.decision === 'not_assessed' && audience === 'loan_officer') && (
            <Reveal order={1}>
              <SummaryPanel assessment={assessment} audience={audience} />
            </Reveal>
          )}
          <Reveal order={1}>
            <NextSteps assessment={assessment} />
          </Reveal>
          {assessment.revenue_facts?.monthly && (
            <Reveal order={2}>
              <MonthlySalesChart months={assessment.revenue_facts.monthly} />
            </Reveal>
          )}
          {areas.length > 0 && (
            <Reveal order={2}>
              <AreaContextCard areas={areas} value={area} onChange={chooseArea} />
            </Reveal>
          )}
          {assessment.score_hold && (
            <Reveal order={2}>
              <ScoreHeldCard hold={assessment.score_hold} />
            </Reveal>
          )}
          {assessment.score !== null && (
            <Reveal order={2} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScoreGauge assessment={assessment} />
              <ScoreWaterfall assessment={assessment} />
            </Reveal>
          )}
          <Reveal order={3}>
            <BusinessFacts dataset={shownDataset} facts={assessment.revenue_facts} />
          </Reveal>
          {assessment.rules.length > 0 && (
            <Reveal order={4} className="space-y-3">
              <h3 className="text-xl font-semibold">{t('result.rules')}</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {assessment.rules.map((r) => (
                  <RuleCard key={r.rule} rule={r} audience={audience} scoreHeld={!!assessment.score_hold} />
                ))}
              </div>
            </Reveal>
          )}
        </>
      )}

      <StepNav
        onBack={() => goTo(2)}
        onNext={results.data && (() => startDecision(results.data))}
        nextLabel={t('result.toDecision')}
        extra={
          <Button size="xl" variant="secondary" onClick={reset} className="w-full sm:w-auto">
            <RotateCcw aria-hidden /> {t('result.startOver')}
          </Button>
        }
      />
    </section>
  )
}
