import { useTranslation } from 'react-i18next'
import { DatasetStep } from '@/features/dataset/DatasetStep'
import { MerchantStep } from '@/features/merchant/MerchantStep'
import { ResultStep } from '@/features/assessment/ResultStep'
import { useWizard } from '@/store/wizard'
import { LanguageToggle } from './LanguageToggle'
import { Stepper } from './Stepper'

export function WizardShell() {
  const { t } = useTranslation()
  const step = useWizard((s) => s.step)

  return (
    <div className="min-h-svh bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-2xl font-bold">{t('app.title')}</h1>
            <p className="text-sm text-muted-foreground">{t('app.subtitle')}</p>
          </div>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <Stepper current={step} />
        {step === 1 && <DatasetStep />}
        {step === 2 && <MerchantStep />}
        {step === 3 && <ResultStep />}
      </main>
    </div>
  )
}
