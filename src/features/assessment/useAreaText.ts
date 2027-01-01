import { useTranslation } from 'react-i18next'
import type { AreaComparison } from '@/lib/areaContext'
import { salesTrendOf } from '@/lib/results'

/** The words for an area comparison, shared by the result card, the decision form and the trail. */
export function useAreaText() {
  const { t } = useTranslation()
  return {
    name: (c: AreaComparison) => t(`result.area.areas.${c.key}.name`),
    note: (c: AreaComparison) => t(`result.area.areas.${c.key}.note`),
    reading: (c: AreaComparison) => t(`result.area.reading.${c.reading}`),
    question: (c: AreaComparison) => t(`result.area.question.${c.reading}`),
    change: (change: number) =>
      t(`result.area.change.${salesTrendOf(change)}`, { pct: Math.round(Math.abs(change) * 100) }),
  }
}
