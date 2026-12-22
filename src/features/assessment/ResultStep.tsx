import { RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ErrorPanel } from '@/features/wizard/ErrorPanel'
import { StepNav } from '@/features/wizard/StepNav'
import { useWizard } from '@/store/wizard'
import { RuleCard } from './RuleCard'
import { RunningScreen } from './RunningScreen'
import { ScoreGauge } from './ScoreGauge'
import { ScoreWaterfall } from './ScoreWaterfall'
import { useAssessment } from './useAssessment'
import { VerdictBanner } from './VerdictBanner'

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

      {assessment.isError && <ErrorPanel error={assessment.error} service="engine" onRetry={() => assessment.refetch()} />}

      {assessment.data && (
        <>
          <VerdictBanner assessment={assessment.data} />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <ScoreGauge assessment={assessment.data} />
            <ScoreWaterfall assessment={assessment.data} />
          </div>
          {assessment.data.rules.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xl font-semibold">{t('result.rules')}</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {assessment.data.rules.map((r) => (
                  <RuleCard key={r.rule} rule={r} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <StepNav onBack={() => goTo(2)} />
        <Button size="xl" variant="secondary" onClick={reset}>
          <RotateCcw aria-hidden /> {t('result.startOver')}
        </Button>
      </div>
    </section>
  )
}
