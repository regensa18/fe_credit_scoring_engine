import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/lib/theme'

/** One button: it shows the mode you switch *to*, as icon + word (FE-008, FE-016). */
export function ThemeToggle() {
  const { t } = useTranslation()
  const theme = useTheme((s) => s.theme)
  const toggle = useTheme((s) => s.toggle)
  const dark = theme === 'dark'
  const Icon = dark ? Sun : Moon

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={t('app.darkMode')}
      className="flex min-h-12 items-center gap-2 rounded-lg border px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <Icon className="size-5" aria-hidden />
      <span className="hidden sm:inline">{dark ? t('app.themeLight') : t('app.themeDark')}</span>
    </button>
  )
}
