import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ErrorPanel } from '@/features/wizard/ErrorPanel'
import { StepNav } from '@/features/wizard/StepNav'
import { cn } from '@/lib/utils'
import { useWizard } from '@/store/wizard'
import { BusinessFacts } from './BusinessFacts'
import { NextSteps } from './NextSteps'
import { RuleCard } from './RuleCard'
import { RunningScreen } from './RunningScreen'
import { ScoreGauge } from './ScoreGauge'
import { ScoreWaterfall } from './ScoreWaterfall'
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
 * (gauge and waterfall), the business in rupiah, then each check in detail.
 */
export function ResultStep() {
  const { t } = useTranslation()
  const { dataset, profile, goTo, reset } = useWizard()
  const assessment = useAssessment(dataset, profile)

  // Guard: step 3 without data (should not happen through the wizard) sends the user back.
  if (!dataset || !profile) return <StepNav onBack={() => goTo(1)} />
  if (assessment.isPending) return <RunningScreen />

  return (
    <section className="space-y-6">
      <h2 className="text-2xl font-bold">{t('result.title')}</h2>

      {assessment.isError && (
        <ErrorPanel error={assessment.error} service="engine" onRetry={() => assessment.refetch()} />
      )}

      {assessment.data && (
        <>
          <Reveal order={0}>
            <VerdictBanner assessment={assessment.data} businessName={profile.businessName} />
          </Reveal>
          <Reveal order={1}>
            <NextSteps assessment={assessment.data} />
          </Reveal>
          {assessment.data.score !== null && (
            <Reveal order={2} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScoreGauge assessment={assessment.data} />
              <ScoreWaterfall assessment={assessment.data} />
            </Reveal>
          )}
          <Reveal order={3}>
            <BusinessFacts dataset={dataset} />
          </Reveal>
          {assessment.data.rules.length > 0 && (
            <Reveal order={4} className="space-y-3">
              <h3 className="text-xl font-semibold">{t('result.rules')}</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {assessment.data.rules.map((r) => (
                  <RuleCard key={r.rule} rule={r} />
                ))}
              </div>
            </Reveal>
          )}
        </>
      )}

      <StepNav
        onBack={() => goTo(2)}
        extra={
          <Button size="xl" variant="secondary" onClick={reset} className="w-full sm:w-auto">
            <RotateCcw aria-hidden /> {t('result.startOver')}
          </Button>
        }
      />
    </section>
  )
}
