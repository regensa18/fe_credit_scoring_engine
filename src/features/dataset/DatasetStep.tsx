import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ErrorPanel } from '@/features/wizard/ErrorPanel'
import { StepNav } from '@/features/wizard/StepNav'
import { generatorApi } from '@/lib/api/generator'
import type { Preset } from '@/lib/api/types'
import { useWizard } from '@/store/wizard'
import { CustomizePanel } from './CustomizePanel'
import { DatasetPreview } from './DatasetPreview'
import { PresetCard } from './PresetCard'

const GROUPS: Preset['group'][] = ['standard', 'with_shock']

export function DatasetStep() {
  const { t } = useTranslation()
  const { dataset, chooseDataset, goTo } = useWizard()

  const presets = useQuery({ queryKey: ['presets'], queryFn: generatorApi.presets })
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: generatorApi.catalog })
  const generate = useMutation({
    mutationFn: (presetId: string) => generatorApi.createDataset({ preset_id: presetId }),
    onSuccess: chooseDataset,
  })

  const businessLabel = (key: string) => catalog.data?.business_types.find((b) => b.key === key)?.label ?? key

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('dataset.title')}</h2>
        <p className="text-muted-foreground">{t('dataset.subtitle')}</p>
      </div>

      {presets.isPending && <p>{t('common.loading')}</p>}
      {presets.isError && <ErrorPanel error={presets.error} service="generator" onRetry={() => presets.refetch()} />}

      {presets.data &&
        GROUPS.map((group) => (
          <div key={group} className="space-y-3">
            <h3 className="text-lg font-semibold">{t(`dataset.groups.${group}`)}</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {presets.data
                .filter((p) => p.group === group)
                .map((preset) => (
                  <PresetCard
                    key={preset.id}
                    preset={preset}
                    businessLabel={businessLabel(preset.params.business_type)}
                    selected={dataset?.preset_id === preset.id}
                    loading={generate.isPending && generate.variables === preset.id}
                    disabled={generate.isPending}
                    onChoose={() => generate.mutate(preset.id)}
                  />
                ))}
            </div>
          </div>
        ))}

      <CustomizePanel />

      {generate.isError && <ErrorPanel error={generate.error} service="generator" />}
      {dataset && <DatasetPreview dataset={dataset} />}

      <StepNav onNext={() => goTo(2)} nextDisabled={!dataset} />
    </section>
  )
}
