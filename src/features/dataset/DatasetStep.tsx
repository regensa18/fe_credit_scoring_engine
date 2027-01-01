import { useMutation, useQuery } from '@tanstack/react-query'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorPanel } from '@/features/wizard/ErrorPanel'
import { StepNav } from '@/features/wizard/StepNav'
import { generatorApi } from '@/lib/api/generator'
import type { CustomDatasetBody, Preset } from '@/lib/api/types'
import { useWizard } from '@/store/wizard'
import { CustomizePanel } from './customize/CustomizePanel'
import { DEFAULT_FORM } from './customize/buildBody'
import { PresetCard } from './PresetCard'
import { presetText } from './presetText'

const GROUPS: Preset['group'][] = ['standard', 'with_shock', 'data_coverage']
/** Selection id of the "Atur sendiri" card. */
const CUSTOM = 'custom'
const CUSTOM_FORM_ID = 'customize-form'

type GenerateRequest = { presetId: string } | { custom: CustomDatasetBody }

/**
 * Step 1 (FE-004, FE-014): tapping a card only selects it. The one "Lanjut" button generates the
 * data and moves to step 2, where the summary and download now live. Going back and pressing
 * "Lanjut" on the same card reuses the data already generated.
 * With "Atur sendiri" selected (FE-015), "Lanjut" submits its form instead, and always generates anew.
 */
export function DatasetStep() {
  const { t } = useTranslation()
  const { dataset, chooseDataset, goTo, customForm, saveCustomForm } = useWizard()
  const [selectedId, setSelectedId] = useState<string | null>(dataset ? (dataset.preset_id ?? CUSTOM) : null)
  const isCustom = selectedId === CUSTOM

  const presets = useQuery({ queryKey: ['presets'], queryFn: generatorApi.presets })
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: generatorApi.catalog })
  const generate = useMutation({
    mutationFn: (req: GenerateRequest) =>
      'presetId' in req
        ? generatorApi.createDataset({ preset_id: req.presetId })
        : generatorApi.createCustomDataset(req.custom),
    onSuccess: chooseDataset,
  })

  const businessLabel = (key: string) => catalog.data?.business_types.find((b) => b.key === key)?.label ?? key
  const selected = presets.data?.find((p) => p.id === selectedId)

  const proceed = () => {
    if (!selectedId || isCustom) return // the custom form submits itself
    if (dataset?.preset_id === selectedId) goTo(2)
    else generate.mutate({ presetId: selectedId })
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('dataset.title')}</h2>
        <p className="text-muted-foreground">{t('dataset.subtitle')}</p>
      </div>

      {presets.isPending && <p>{t('common.loading')}</p>}
      {presets.isError && (
        <ErrorPanel error={presets.error} service="generator" onRetry={() => presets.refetch()} />
      )}

      {/* An older generator may not have every group. */}
      {presets.data &&
        GROUPS.filter((group) => presets.data.some((p) => p.group === group)).map((group) => (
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
                    selected={selectedId === preset.id}
                    disabled={generate.isPending}
                    onSelect={() => setSelectedId(preset.id)}
                  />
                ))}
            </div>
          </div>
        ))}

      <CustomizePanel
        catalog={catalog.data}
        selected={isCustom}
        disabled={generate.isPending}
        onSelect={() => setSelectedId(CUSTOM)}
        formId={CUSTOM_FORM_ID}
        defaultValues={customForm ?? DEFAULT_FORM}
        onGenerate={(body, values) => {
          saveCustomForm(values)
          generate.mutate({ custom: body })
        }}
      />

      {generate.isError && (
        <ErrorPanel
          error={generate.error}
          service="generator"
          onRetry={() => (isCustom ? generate.mutate(generate.variables!) : proceed())}
        />
      )}

      {/* Sticky on every screen size: on a phone the button would otherwise sit below ten cards. */}
      <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background/95 px-4 pb-4 backdrop-blur supports-backdrop-filter:bg-background/80">
        <p className="pt-3 text-base" aria-live="polite">
          {isCustom ? (
            <strong>{t('customize.title')}</strong>
          ) : selected ? (
            <>
              <span className="text-muted-foreground">{t('dataset.selectedLabel')} </span>
              <strong>
                {t(presetText(selected).name)} ·{' '}
                {businessLabel(selected.params.business_type)}
              </strong>
            </>
          ) : (
            <span className="text-muted-foreground">{t('dataset.pickFirst')}</span>
          )}
        </p>
        <StepNav
          className="border-t-0 pt-3"
          onNext={isCustom ? undefined : proceed}
          nextIsSubmit={isCustom}
          nextForm={CUSTOM_FORM_ID}
          nextDisabled={!selectedId || generate.isPending}
          nextLabel={
            generate.isPending ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden /> {t('dataset.generating')}
              </>
            ) : undefined
          }
          hideNextArrow={generate.isPending}
        />
      </div>
    </section>
  )
}
