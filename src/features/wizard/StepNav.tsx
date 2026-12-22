import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

interface Props {
  onBack?: () => void
  onNext?: () => void
  nextDisabled?: boolean
  nextLabel?: ReactNode
  /** Render the Next button as a form submit button instead of using onNext. */
  nextIsSubmit?: boolean
}

/** The large Back / Next buttons at the bottom of every step (FE-006, FE-008). */
export function StepNav({ onBack, onNext, nextDisabled, nextLabel, nextIsSubmit }: Props) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-between gap-4 border-t pt-6">
      {onBack ? (
        <Button type="button" variant="outline" size="xl" onClick={onBack}>
          <ArrowLeft aria-hidden /> {t('common.back')}
        </Button>
      ) : (
        <span />
      )}
      {(onNext || nextIsSubmit) && (
        <Button type={nextIsSubmit ? 'submit' : 'button'} size="xl" onClick={onNext} disabled={nextDisabled}>
          {nextLabel ?? t('common.next')} <ArrowRight aria-hidden />
        </Button>
      )}
    </div>
  )
}
