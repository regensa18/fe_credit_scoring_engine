import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { Step } from '@/store/wizard'

const STEPS: { step: Step; key: string }[] = [
  { step: 1, key: 'steps.data' },
  { step: 2, key: 'steps.merchant' },
  { step: 3, key: 'steps.result' },
  { step: 4, key: 'steps.decision' },
]

/**
 * Large step indicator (FE-006). Steps are not clickable: navigation is by Back/Next only.
 * On phones each label sits under its circle, and "Langkah 2 dari 4" is spelled out (FE-013).
 */
export function Stepper({ current }: { current: Step }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('steps.progress', { current, total: STEPS.length })} className="space-y-2 print:hidden">
      <p className="text-sm font-medium text-muted-foreground sm:hidden">
        {t('steps.progress', { current, total: STEPS.length })}
      </p>
      <ol className="flex items-start gap-2 sm:items-center sm:gap-4">
        {STEPS.map(({ step, key }, i) => {
          const done = step < current
          const active = step === current
          return (
            <li
              key={step}
              className="flex flex-1 flex-col items-center gap-1 text-center sm:flex-row sm:gap-4 sm:text-left"
              aria-current={active ? 'step' : undefined}
            >
              <span
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold',
                  done && 'border-primary bg-primary text-primary-foreground',
                  active && 'border-primary text-primary',
                  !done && !active && 'border-muted-foreground/40 text-muted-foreground',
                )}
              >
                {done ? <Check className="size-5" aria-hidden /> : step}
              </span>
              <span className={cn('text-sm leading-tight font-medium sm:text-base', active ? 'font-bold' : 'text-muted-foreground')}>
                {t(key)}
              </span>
              {i < STEPS.length - 1 && <span className="hidden h-0.5 flex-1 bg-border sm:block" aria-hidden />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
