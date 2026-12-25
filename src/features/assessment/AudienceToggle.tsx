import { Store, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Audience } from '@/lib/api/types'
import { cn } from '@/lib/utils'

const OPTIONS: { value: Audience; icon: typeof UserRound }[] = [
  { value: 'loan_officer', icon: UserRound },
  { value: 'merchant', icon: Store },
]

/**
 * FE-017: who the explanations are written for. Same look as the language switch; icon + word,
 * buttons at least 48px tall with the group's padding (FE-008).
 */
export function AudienceToggle({ value, onChange }: { value: Audience; onChange: (a: Audience) => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span id="audience-label" className="text-sm font-medium text-muted-foreground">
        {t('result.audience.label')}
      </span>
      <div role="group" aria-labelledby="audience-label" className="flex rounded-lg border p-1">
        {OPTIONS.map(({ value: option, icon: Icon }) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={value === option}
            className={cn(
              'flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold',
              value === option ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {t(`result.audience.${option}`)}
          </button>
        ))}
      </div>
    </div>
  )
}
