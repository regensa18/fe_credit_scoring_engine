import { RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ErrorPanel } from '@/features/wizard/ErrorPanel'
import { StepNav } from '@/features/wizard/StepNav'
import type { Audience } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import { useWizard } from '@/store/wizard'
import { AudienceToggle } from './AudienceToggle'
import { BusinessFacts } from './BusinessFacts'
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
 * The engine's texts can be read as the loan officer's or the merchant's version (FE-017).
 */
export function ResultStep() {
  const { t } = useTranslation()
  const { dataset, profile, goTo, reset, startDecision, assessment: known } = useWizard()
  const assessment = useAssessment(dataset, profile, known)
  const [audience, setAudience] = useState<Audience>('loan_officer')

  // Guard: step 3 without data (should not happen through the wizard) sends the user back.
  if (!dataset || !profile) return <StepNav onBack={() => goTo(1)} />
  if (assessment.isPending) return <RunningScreen />

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t('result.title')}</h2>
        {assessment.data && <AudienceToggle value={audience} onChange={setAudience} />}
      </div>

      {assessment.isError && (
        <ErrorPanel error={assessment.error} service="engine" onRetry={() => assessment.refetch()} />
      )}

      {assessment.data && (
        <>
          <Reveal order={0}>
            <VerdictBanner assessment={assessment.data} businessName={profile.businessName} />
          </Reveal>
          {/* For not_assessed the officer's summary is the banner's reason; don't say it twice. */}
          {!(assessment.data.decision === 'not_assessed' && audience === 'loan_officer') && (
            <Reveal order={1}>
              <SummaryPanel assessment={assessment.data} audience={audience} />
            </Reveal>
          )}
          <Reveal order={1}>
            <NextSteps assessment={assessment.data} />
          </Reveal>
          {assessment.data.revenue_facts?.monthly && (
            <Reveal order={2}>
              <MonthlySalesChart months={assessment.data.revenue_facts.monthly} />
            </Reveal>
          )}
          {assessment.data.score_hold && (
            <Reveal order={2}>
              <ScoreHeldCard hold={assessment.data.score_hold} />
            </Reveal>
          )}
          {assessment.data.score !== null && (
            <Reveal order={2} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScoreGauge assessment={assessment.data} />
              <ScoreWaterfall assessment={assessment.data} />
            </Reveal>
          )}
          <Reveal order={3}>
            <BusinessFacts dataset={dataset} facts={assessment.data.revenue_facts} />
          </Reveal>
          {assessment.data.rules.length > 0 && (
            <Reveal order={4} className="space-y-3">
              <h3 className="text-xl font-semibold">{t('result.rules')}</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {assessment.data.rules.map((r) => (
                  <RuleCard key={r.rule} rule={r} audience={audience} scoreHeld={!!assessment.data.score_hold} />
                ))}
              </div>
            </Reveal>
          )}
        </>
      )}

      <StepNav
        onBack={() => goTo(2)}
        onNext={assessment.data && (() => startDecision(assessment.data))}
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
