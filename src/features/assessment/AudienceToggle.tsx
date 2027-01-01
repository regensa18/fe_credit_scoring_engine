import { Store, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Audience } from '@/lib/api/types'
import { SwitchGroup } from './SwitchGroup'

/** FE-017: who the explanations are written for. */
export function AudienceToggle({ value, onChange }: { value: Audience; onChange: (a: Audience) => void }) {
  const { t } = useTranslation()
  return (
    <SwitchGroup
      label={t('result.audience.label')}
      value={value}
      onChange={onChange}
      options={[
        { value: 'loan_officer', icon: UserRound, text: t('result.audience.loan_officer') },
        { value: 'merchant', icon: Store, text: t('result.audience.merchant') },
      ]}
    />
  )
}
