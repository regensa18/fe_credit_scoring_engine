import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '@/i18n'
import { cn } from '@/lib/utils'

export function LanguageToggle() {
  const { i18n, t } = useTranslation()
  return (
    <div role="group" aria-label={t('app.language')} className="flex rounded-lg border p-1">
      {LANGUAGES.map((lng) => (
        <button
          key={lng}
          type="button"
          onClick={() => void i18n.changeLanguage(lng)}
          aria-pressed={i18n.language === lng}
          className={cn(
            'min-h-10 rounded-md px-4 text-sm font-semibold uppercase',
            i18n.language === lng ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
          )}
        >
          {lng}
        </button>
      ))}
    </div>
  )
}
