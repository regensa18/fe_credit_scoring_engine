import { useTranslation } from 'react-i18next'

/**
 * FE-023: a text written by the engine, in the page's language. Falls back to Bahasa Indonesia when
 * the engine sends no English version (engine before TD-022); `lang` tells screen readers which it is.
 */
export function EngineText({ id, en, className }: { id: string; en?: string | null; className?: string }) {
  const { i18n } = useTranslation()
  const english = i18n.language === 'en' && !!en
  return (
    <p lang={english ? 'en' : 'id'} className={className}>
      {english ? en : id}
    </p>
  )
}
