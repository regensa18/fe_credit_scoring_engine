import { ChartNoAxesColumn, FileClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SwitchGroup } from './SwitchGroup'

export type Method = 'qris' | 'conventional'

/** FE-028: the same merchant through QRIS sales, or through a credit history. */
export function MethodToggle({ value, onChange }: { value: Method; onChange: (m: Method) => void }) {
  const { t } = useTranslation()
  return (
    <SwitchGroup
      label={t('result.method.label')}
      value={value}
      onChange={onChange}
      options={[
        { value: 'qris', icon: ChartNoAxesColumn, text: t('result.method.qris') },
        { value: 'conventional', icon: FileClock, text: t('result.method.conventional') },
      ]}
    />
  )
}
