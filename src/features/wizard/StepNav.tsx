import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Props {
  onBack?: () => void
  onNext?: () => void
  nextDisabled?: boolean
  nextLabel?: ReactNode
  /** Render the Next button as a form submit button instead of using onNext. */
  nextIsSubmit?: boolean
  /** With nextIsSubmit: the id of a form elsewhere on the page that Next submits. */
  nextForm?: string
  /** Another action between Back and Next (e.g. "Start over"). */
  extra?: ReactNode
  /** Drop the arrow, e.g. while the label is a spinner. */
  hideNextArrow?: boolean
  className?: string
}

/**
 * The large Back / Next buttons at the bottom of every step (FE-006, FE-008). On phones they stack
 * at full width with the main action on top, where the thumb reaches it first (FE-013).
 */
export function StepNav({
  onBack,
  onNext,
  nextDisabled,
  nextLabel,
  nextIsSubmit,
  nextForm,
  extra,
  hideNextArrow,
  className,
}: Props) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        'flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      {onBack ? (
        <Button type="button" variant="outline" size="xl" onClick={onBack} className="w-full sm:w-auto">
          <ArrowLeft aria-hidden /> {t('common.back')}
        </Button>
      ) : (
        <span className="hidden sm:block" />
      )}
      {extra}
      {(onNext || nextIsSubmit) && (
        <Button
          type={nextIsSubmit ? 'submit' : 'button'}
          form={nextIsSubmit ? nextForm : undefined}
          size="xl"
          onClick={onNext}
          disabled={nextDisabled}
          className="w-full sm:w-auto"
        >
          {nextLabel ?? t('common.next')} {!hideNextArrow && <ArrowRight aria-hidden />}
        </Button>
      )}
    </div>
  )
}
