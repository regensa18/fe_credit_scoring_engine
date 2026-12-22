import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { ExpectedEligible } from '@/lib/api/types'

/** The generator's ground-truth label, shown as a hint (it is not the engine's verdict). */
export function ExpectedBadge({ value }: { value: ExpectedEligible }) {
  const { t } = useTranslation()
  const key = value === true ? 'true' : value === false ? 'false' : 'ambiguous'
  const variant = key === 'true' ? 'secondary' : key === 'false' ? 'destructive' : 'outline'
  return <Badge variant={variant}>{t(`dataset.expected.${key}`)}</Badge>
}
