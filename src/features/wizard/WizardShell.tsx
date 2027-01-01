import { FlaskConical } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { DatasetStep } from '@/features/dataset/DatasetStep'
import { DecisionStep } from '@/features/decision/DecisionStep'
import { MerchantStep } from '@/features/merchant/MerchantStep'
import { ResultStep } from '@/features/assessment/ResultStep'
import { useWizard } from '@/store/wizard'
import { LanguageToggle } from './LanguageToggle'
import { ThemeToggle } from './ThemeToggle'
import { Stepper } from './Stepper'

export function WizardShell() {
  const { t } = useTranslation()
  const step = useWizard((s) => s.step)
  const direction = useWizard((s) => s.direction)

  // Each step starts at the top; otherwise a phone keeps the previous step's scroll position (FE-013).
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [step])

  return (
    <div className="min-h-svh bg-muted/30 print:bg-white">
      <header className="border-b bg-background print:hidden">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-4">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-xl leading-tight font-bold sm:text-2xl">{t('app.title')}</h1>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              <LanguageToggle />
            </div>
          </div>
          <p className="text-sm text-muted-foreground sm:text-base">{t('app.subtitle')}</p>
          {/* Always visible: this demo must never be mistaken for a real applicant's data (FE-011). */}
          <Badge variant="outline" className="border-amber-500 bg-amber-50 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
            <FlaskConical aria-hidden /> {t('app.sampleData')}
          </Badge>
        </div>
      </header>

      {/* overflow-x-clip: hides the slide-in overshoot without breaking the sticky button bar. */}
      <main className="mx-auto max-w-5xl space-y-6 overflow-x-clip px-4 py-6 sm:space-y-8 sm:py-8 print:max-w-none print:p-0">
        <Stepper current={step} />
        {/* key={step} remounts the step, which replays its slide-in from the side we came from (FE-014). */}
        <div key={step} className={direction === 1 ? 'step-in-forward' : 'step-in-back'}>
          {step === 1 && <DatasetStep />}
          {step === 2 && <MerchantStep />}
          {step === 3 && <ResultStep />}
          {step === 4 && <DecisionStep />}
        </div>
      </main>
    </div>
  )
}
